import type { Row, Values } from "sync-engine/core";
import type { z } from "zod";
import { decode, type Change, type Db } from "../agent/db";
import type * as M from "../agent/models";
import { ApiError } from "../http";
import { attempt, type Impact } from "./impact";
import type { FoodTable } from "./keeper";

type Logged = {
  change: number;
  table: FoodTable;
  id: string;
  foodId: string | null;
  at: string;
  author: string;
  reason: string | null;
  before: Row | null;
  after: Row | null;
};

const COLUMNS = 'change, "table", id, food_id, at, author, reason, before, after';
/** The queries over the history, which `scripts/db-check.ts` checks. */
export const HISTORY = {
  latest: "SELECT DISTINCT change FROM _food_changes WHERE change < ? ORDER BY change DESC LIMIT ?",
  ofFood: "SELECT DISTINCT change FROM _food_changes WHERE food_id = ? AND change < ? ORDER BY change DESC LIMIT ?",
  ofEntry: `SELECT change FROM _food_changes WHERE "table" = 'food_entries' AND id = ? AND change < ? ORDER BY change DESC LIMIT ?`,
  rows: `SELECT ${COLUMNS} FROM _food_changes WHERE change IN (SELECT value FROM json_each(?))`,
  since: `SELECT ${COLUMNS} FROM _food_changes WHERE "table" = ? AND id = ? AND change > ? ORDER BY change DESC`,
};

const parse = (value: unknown): Row | null => (value === null ? null : (JSON.parse(String(value)) as Row));
const logged = (row: Row): Logged => ({
  change: Number(row.change),
  table: row.table as FoodTable,
  id: String(row.id),
  foodId: row.food_id as string | null,
  at: String(row.at),
  author: String(row.author),
  reason: row.reason as string | null,
  before: parse(row.before),
  after: parse(row.after),
});

/** The newest changes of everything, one food, or one entry, `before` paging on from an older answer's last id. */
export function history(
  db: Db,
  query: { foodId?: string; entryId?: string; limit: number; before?: number },
): z.output<typeof M.FoodHistory>[] {
  const before = query.before ?? Number.MAX_SAFE_INTEGER;
  const ids = query.entryId
    ? db.select(HISTORY.ofEntry, [query.entryId, before, query.limit])
    : query.foodId
      ? db.select(HISTORY.ofFood, [query.foodId, before, query.limit])
      : db.select(HISTORY.latest, [before, query.limit]);
  const rows = db.select(HISTORY.rows, [JSON.stringify(ids.map((row) => row.change))]).map(logged);
  const names = new Map(db.byIds("foods", rows.flatMap((row) => row.foodId ?? [])).map((food) => [food.id, food.name]));
  return [...Map.groupBy(rows, (row) => row.change).values()]
    .toSorted((a, b) => b[0]!.change - a[0]!.change)
    .map((all) => ({
      id: all[0]!.change,
      at: all[0]!.at,
      by: all[0]!.author,
      reason: all[0]!.reason,
      rows: all.map(({ table, id, foodId, before, after }) => ({
        table,
        id,
        name: (foodId && names.get(foodId)) ?? null,
        before: before && decode(table, before),
        after: after && decode(table, after),
      })),
    }));
}

/**
 * `POST /food-changes/{id}/undo`: puts back what one change changed. A food it made is archived, an entry or favorite
 * it made is deleted, and a version or package it made stays, since rows may name them.
 */
export function undo<T>(db: Db, change: number, dryRun: boolean, now: string, answer: (impact: Impact) => T): T {
  const rows = db.select(HISTORY.rows, [JSON.stringify([change])]).map(logged);
  if (!rows.length) throw new ApiError(404, `No change with id ${change}`);
  const live = new Map(rows.map((row) => [row, db.byIds(row.table, [row.id])[0]]));
  const writes = rows.flatMap((row): Change[] => {
    const { table, id, before, after } = row;
    const made = !before;
    if (made && (table === "food_versions" || table === "food_products")) return [];
    const [expected, found] = [after && decode(table, after), live.get(row)];
    const kept =
      expected && found
        ? Object.entries(expected).every(
            ([key, value]) => key === "updatedAt" || JSON.stringify(value) === JSON.stringify(found[key as keyof typeof found]),
          )
        : Boolean(expected) === Boolean(found);
    if (!kept) {
      const later = db.select(HISTORY.since, [table, id, change]).map(logged)[0];
      const by = later ? `change ${later.change} by ${later.author} on ${later.at}` : "something the history doesn't have";
      throw new ApiError(409, `${table} ${id} was changed since, by ${by}. Undo that first, or edit the food instead`, {
        ...(later && { changedBy: later.change }),
      });
    }
    if (made) return table === "foods" ? [db.patch("foods", id, { archived: true, updatedAt: now })] : [db.delete(table, id)];
    const { id: _, ...values } = before as Values;
    if (!after) return [{ table, id, op: "put", values }];
    return [{ table, id, op: "patch", values: { ...values, ...("updated_at" in values && { updated_at: now }) } }];
  });
  if (!writes.length)
    throw new ApiError(409, "This change only added versions or packages, which are never deleted. Point a package at another food with PUT /food-packages/{barcode}");

  const versionsOf = (foodIds: string[]) =>
    db.all("food_versions", "food_id IN (SELECT value FROM json_each(?))", [JSON.stringify(foodIds)]).map((row) => row.id);
  const touched = {
    versions: [...rows.flatMap((row) => (row.table === "food_versions" ? row.id : [])), ...versionsOf(rows.flatMap((row) => (row.table === "foods" ? row.id : [])))],
    products: rows.flatMap((row) => (row.table === "food_products" ? row.id : [])),
  };
  return attempt(db, touched, dryRun, () => db.commit(...writes), () => undefined, answer);
}
