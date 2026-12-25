import type { R2Bucket } from "@cloudflare/workers-types";
import type { Space, SqlDriver, Values } from "sync-engine/core";
import { SYNCED_TABLES } from "../../shared/db/schema";

export const BACKUP_CRON = "0 9 * * *";
const BACKUP_PREFIX = "sqlite/";
const BACKUPS_KEPT = 30;

/** `sqlite/2026-10-23.json`, so a lexicographic listing is oldest first and a rerun the same day overwrites. */
const backupKey = (at: Date) => `${BACKUP_PREFIX}${at.toISOString().slice(0, 10)}.json`;

type Tables = Record<string, Values[]>;
/**
 * The one server-only table a backup has: the food history can't be made again, and without it an undo is lost and its
 * change ids are given out twice.
 */
const HISTORY = "_food_changes";

export const dump = (space: Pick<Space, "dump">, driver: SqlDriver): Tables => ({
  ...space.dump(),
  [HISTORY]: driver.exec(`SELECT * FROM ${HISTORY}`) as Values[],
});

/** Puts a dump into an empty space as rows any device pulls, and answers how many of each table. */
export function restore({ [HISTORY]: history = [], ...tables }: Tables, space: Pick<Space, "change">, driver: SqlDriver): string[] {
  const counts = space.change((server) =>
    Object.entries(tables).map(([table, rows]) => {
      if (!(table in SYNCED_TABLES)) return `${table} left out: the schema dropped it`;
      for (const { id, ...values } of rows) server.put(table, String(id), values);
      return `${table} ${rows.length}`;
    }),
  );
  for (const row of history) {
    const columns = Object.keys(row);
    driver.exec(`INSERT INTO ${HISTORY} (${columns.map((name) => `"${name}"`).join(", ")}) VALUES (${columns.map(() => "?").join(", ")})`, Object.values(row));
  }
  return [...counts, `${HISTORY} ${history.length}`];
}

/**
 * Writes the space's tables as one JSON document, then deletes all but the newest `BACKUPS_KEPT`. Pruning by count
 * rather than age means a run of failed days never deletes the last good backups.
 */
export async function backup(
  tables: Record<string, unknown[]>,
  bucket: R2Bucket,
  at: Date,
): Promise<string> {
  const key = backupKey(at);
  await bucket.put(key, JSON.stringify({ at: at.toISOString(), tables }), {
    httpMetadata: { contentType: "application/json" },
  });
  const keys: string[] = [];
  let cursor: string | undefined;
  do {
    const page = await bucket.list({ prefix: BACKUP_PREFIX, cursor });
    keys.push(...page.objects.map((object) => object.key));
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);
  const stale = keys.sort().slice(0, -BACKUPS_KEPT);
  if (stale.length) await bucket.delete(stale);
  return key;
}
