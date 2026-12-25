import type { Row } from "sync-engine/core";
import type { Nutrients } from "../../../shared/food/nutrients";
import { decode, stableJson, type RowOf, type Tables } from "../agent/db";
import type { Unresolved } from "../agent/models";
import type { z } from "zod";
import type { FoodTable } from "./keeper";

/** The words are what the index matches. */
export const ADDS = "json_extract(portion, '$.changes') IS NOT NULL";
type FoodKind = RowOf<"foods">["kind"];

type Parts = {
  /** Every food but the quick adds. What is empty is left out, since the whole list is one row, which can be 2 MB. */
  foods: Record<string, { kind: FoodKind; name: string; shortName?: string; brand?: string; archived?: boolean; mergedInto?: string; placeId?: string; versionId?: string }>;
  packages: Record<string, { foodId: string; name: string }>;
  /** The versions made of others, with the versions and packages they hold. */
  made: Record<string, { foodId: string; holds: string[] }>;
  /** The versions and packages the changes of an entry name. */
  added: Record<string, string[]>;
};

/**
 * Raise it when a part of `PARTS` or `Days` holds something else than before, or what decides that changes: the
 * migration that empties the table is named after it, so a deploy never reads parts an older one made.
 */
export const LOOKUP_FORMAT = 1;
/**
 * What finding a food, or what it is in, takes of every row, each part of it in one row: the space pays for each row it
 * reads, and a search would read them all. The keeper follows every write in its transaction. It can be thrown away at
 * any time (`DELETE FROM _food_lookup`), which a script that writes past the keeper has to do: a part that isn't there is
 * made again when it is next asked for.
 */
const PARTS = {
  foods: part("foods", "foods", "kind != 'quick_add'", ({ kind, name, shortName, brand, archived, mergedInto, placeId, versionId }) =>
    kind === "quick_add"
      ? undefined
      : {
          kind,
          name,
          shortName: shortName || undefined,
          brand: brand || undefined,
          archived: archived || undefined,
          mergedInto: mergedInto || undefined,
          placeId: placeId || undefined,
          versionId: versionId || undefined,
        },
  ),
  packages: part("packages", "food_products", "1", ({ foodId, name, brand, store }) => ({ foodId, name: [name, brand, store].filter(Boolean).join(" ") })),
  made: part("made", "food_versions", "json_extract(contents, '$.components') IS NOT NULL", ({ foodId, contents }) =>
    contents?.components && { foodId, holds: contents.components.flatMap((line) => [line.version, ...(line.product ? [line.product] : [])]) },
  ),
  added: part("added", "food_entries", ADDS, ({ portion }) => {
    const names = (portion?.changes ?? []).flatMap((change) => ("amount" in change ? [change.version ?? [], change.product ?? []].flat() : []));
    return names.length ? names : undefined;
  }),
};
function part<P extends keyof Parts, T extends FoodTable>(_: P, table: T, where: string, of: (row: RowOf<T>) => Parts[P][string] | undefined) {
  return { table, where, of: of as (row: never) => Parts[P][string] | undefined };
}
/** What the entries of a day hold together. */
export type DaySum = { entryCount: number; totals: Nutrients; unresolved: z.output<typeof Unresolved> };
/** Each logged day with its energy and protein, or null once something it holds has changed. */
type Days = Record<string, DaySum | null>;
/** What finding a food takes of it. */
export type FoodNames = { id: string } & Parts["foods"][string];

function stored<T>(tables: Tables, name: string): T | undefined {
  const row = tables.exec("SELECT value FROM _food_lookup WHERE part = ?", [name])[0];
  return row && (JSON.parse(String(row.value)) as T);
}
const store = (tables: Tables, name: string, value: object) =>
  void tables.exec("INSERT OR REPLACE INTO _food_lookup (part, value) VALUES (?, ?)", [name, JSON.stringify(value)]);

export function lookup<P extends keyof Parts>(tables: Tables, name: P): Parts[P] {
  const known = stored<Parts[P]>(tables, name);
  if (known) return known;
  const { table, where, of } = PARTS[name];
  const all = Object.fromEntries(tables.all(table, where).flatMap((row) => {
    const value = of(row as never);
    return value ? [[(row as { id: string }).id, value]] : [];
  })) as Parts[P];
  store(tables, name, all);
  return all;
}

/** Follows rows that changed. */
export function followRows(tables: Tables, rows: Iterable<{ table: FoodTable; id: string; after: Row | null }>) {
  const all = [...rows];
  for (const [name, { table, of }] of Object.entries(PARTS)) {
    const changed = all.filter((row) => row.table === table);
    const known = changed.length ? stored<Record<string, unknown>>(tables, name) : undefined;
    if (!known) continue;
    let behind = false;
    for (const { id, after } of changed) {
      const now = after && of(decode(table, after) as never);
      if (stableJson(known[id] ?? null) === stableJson(now ?? null)) continue;
      behind = true;
      if (now) known[id] = now;
      else delete known[id];
    }
    if (behind) store(tables, name, known);
  }
}

/** The days added up before. Undefined when none were, so nothing has to keep them up to date. */
export const keptDays = (tables: Tables) => stored<Days>(tables, "days");
export const keepDays = (tables: Tables, days: Days) => store(tables, "days", days);
export function forgetDays(tables: Tables, days: Iterable<string>) {
  const known = keptDays(tables);
  const gone = [...new Set(days)].filter((day) => known?.[day] !== null);
  if (known && gone.length) keepDays(tables, { ...known, ...Object.fromEntries(gone.map((day) => [day, null])) });
}

export const foodNames = (tables: Tables): FoodNames[] => Object.entries(lookup(tables, "foods")).map(([id, food]) => ({ id, ...food }));

/** The id of what this food was merged into, or its own. */
export function homeOf(foods: Parts["foods"], id: string, seen: string[] = []): string {
  const next = foods[id]?.mergedInto;
  return next && !seen.includes(id) ? homeOf(foods, next, [...seen, id]) : id;
}
