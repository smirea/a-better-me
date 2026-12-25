import { existsSync } from "node:fs";
import { bunSqlite } from "sync-engine/bun-sqlite";
import { createSpace, type Values } from "sync-engine/core";
import { schema, SYNCED_TABLES } from "../shared/db/schema";
import { restore } from "../server/src/backup";
import { DATA_FILE as file } from "../server/src/data-file";
import { ABM_SERVER_MIGRATION } from "../server/src/db-migration";

/**
 * Loads a daily backup (`server/src/backup.ts`, `{ at, tables }`) into this checkout's local database, the file
 * `server/src/index.ts` serves, so a simulator syncs the owner's real data. Rows go through the space's own writer, so
 * each one is logged and a device pulls it like any other change. The database must not exist yet: merging a backup
 * into rows a device already synced would leave that device holding both.
 *
 *   bunx wrangler r2 object get a-better-me-backups/sqlite/<YYYY-MM-DD>.json --remote --file .data/prod-backup.json
 *   bun scripts/restore-backup.ts .data/prod-backup.json
 *
 * Keep the backup under the git-ignored `.data/`: it is the owner's private data, token hashes included.
 */

const [path] = process.argv.slice(2);
if (!path) throw new Error("Usage: bun scripts/restore-backup.ts <backup.json>");
if (existsSync(file)) throw new Error(`${file} exists; stop the server and trash it first`);

const backup = (await Bun.file(path).json()) as {
  at: string;
  tables: Record<string, Values[]>;
};
// What a dropped table held was moved into others by a one-time step that has run and is gone, so its rows would be lost
// and the rest would come back incomplete.
const dropped = Object.keys(backup.tables).filter((table) => !table.startsWith("_") && !(table in SYNCED_TABLES));
if (dropped.length)
  throw new Error(
    `The schema has dropped ${dropped.join(", ")} since this backup. Restore it with the code of its day: git switch --detach $(git rev-list -1 --first-parent --before=${backup.at} origin/master)`,
  );

const driver = bunSqlite(file);
const space = createSpace(driver, schema, { serverMigration: ABM_SERVER_MIGRATION });
space.migrate();
const counts = restore(backup.tables, space, driver);
console.log(
  `Restored the backup from ${backup.at} into ${file}, head ${space.head()}:\n${counts.join("\n")}`,
);
