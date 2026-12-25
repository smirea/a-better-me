import type { Row, Values } from "sync-engine/core";
import type { z } from "zod";
import type { FoodComponent, Portion } from "../../../shared/food/food";
import { decode, stableJson, type Change, type Db, type RowOf } from "../agent/db";
import type * as M from "../agent/models";
import { where, type Condition } from "../agent/route";
import { ApiError } from "../http";
import { currentRecipes, replacing } from "./edit";
import { attempt, type Impact } from "./impact";
import type { FoodTable } from "./keeper";
import { PLAIN } from "./find";
import { entriesEating, foodReader, versionsOf } from "./reader";
import { repointed } from "./rows";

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
  rows: `SELECT ${COLUMNS} FROM _food_changes WHERE change IN (SELECT value FROM json_each(?))`,
  since: `SELECT ${COLUMNS} FROM _food_changes WHERE "table" = ? AND id = ? AND change > ? ORDER BY change DESC`,
};

type Asked = { foodId?: string; entryId?: string; by?: string; from?: string; to?: string; before?: number; limit: number };
/** The ids of the newest changes asked for. `from` and `to` are instants, `to` exclusive. */
export function changesAsked({ foodId, entryId, by, from, to, before, limit }: Asked): [string, (string | number)[]] {
  const [sql, params] = where([
    ...(foodId ? [["food_id = ?", foodId] satisfies Condition] : []),
    ...(entryId ? [[`"table" = 'food_entries' AND id = ?`, entryId] satisfies Condition] : []),
    ...(by ? [["author = ? COLLATE NOCASE", by] satisfies Condition] : []),
    // Changes are in the order of their time, so this reads none older than asked for.
    ...(from ? [["change > coalesce((SELECT change FROM _food_changes WHERE at < ? ORDER BY change DESC LIMIT 1), 0)", from] satisfies Condition] : []),
    ...(to ? [["at < ?", to] satisfies Condition] : []),
    ["change < ?", before ?? Number.MAX_SAFE_INTEGER],
  ]);
  return [`SELECT DISTINCT change FROM _food_changes WHERE ${sql} ORDER BY change DESC LIMIT ?`, [...params, limit]];
}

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

/** What changed, newest first, `before` paging on from an older answer's last id. */
export function history(db: Db, asked: Asked): z.output<typeof M.FoodHistory>[] {
  const ids = db.exec(...changesAsked(asked));
  const rows = db.exec(HISTORY.rows, [JSON.stringify(ids.map((row) => row.change))]).map(logged);
  const foodOf = foodsOf(db, rows);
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
        name: foodOf(table, id, foodId, after ?? before),
        before: before && decode(table, before),
        after: after && decode(table, after),
      })),
    }));
}

/** Finds the name of the food each row is of or eats. */
function foodsOf(db: Db, rows: Logged[]) {
  const eats = (table: FoodTable): table is "food_entries" | "food_favorites" => table === "food_entries" || table === "food_favorites";
  // A row that only moved doesn't say what it eats, so the entry itself does.
  const portions = new Map(
    (["food_entries", "food_favorites"] as const).flatMap((table) =>
      db.byIds(table, rows.flatMap((row) => (row.table === table ? row.id : []))).map((row) => [`${table} ${row.id}`, row.portion] as const),
    ),
  );
  const versionOf = (table: FoodTable, id: string, row: Row | null) =>
    eats(table) ? ((row?.portion && decode(table, row).portion) || portions.get(`${table} ${id}`))?.version : undefined;
  const versions = new Map(
    db.byIds("food_versions", rows.flatMap((row) => versionOf(row.table, row.id, row.after ?? row.before) ?? [])).map((row) => [row.id, row.foodId]),
  );
  const names = new Map(db.byIds("foods", [...versions.values(), ...rows.flatMap((row) => row.foodId ?? [])]).map((food) => [food.id, food.name]));
  return (table: FoodTable, id: string, foodId: string | null, row: Row | null) =>
    names.get(foodId ?? versions.get(versionOf(table, id, row) ?? "") ?? "") ?? null;
}

/** Whether a later change of a row left it as it was before this one. A food it made is archived for that. */
function putsBack({ table, before }: Logged, later: Logged) {
  if (!before) return table === "foods" ? Boolean(later.after?.archived) : !later.after;
  return Boolean(later.after) && Object.entries(before).every(([key, value]) => key === "updated_at" || (key in later.after! && stableJson(later.after![key]) === stableJson(value)));
}

const isEmpty = (value: unknown) => !value || (Array.isArray(value) && !value.length);

/**
 * `POST /food-changes/{id}/undo`: puts back what one change changed. A food it made is archived, an entry or favorite
 * it made is deleted, and a version, a package, or a plain food of the list it saved stays, since rows may name them.
 */
export function undo(db: Db, change: number, now: string): Impact {
  const rows = db.exec(HISTORY.rows, [JSON.stringify([change])]).map(logged);
  if (!rows.length) throw new ApiError(404, `No change with id ${change}`);
  const live = new Map(rows.map((row) => [row, db.byIds(row.table, [row.id])[0]]));
  const writes = rows.flatMap((row): Change[] => {
    const { table, id, before, after } = row;
    const made = !before;
    if (made && (table === "food_versions" || table === "food_products" || PLAIN.has(id))) return [];
    const [expected, found] = [after && decode(table, after), live.get(row)];
    // The history of a row it made leaves out what was empty, so there every other field still has to be.
    const fields = found && (made ? Object.entries(found) : Object.entries(found).filter(([key]) => key in (expected ?? {})));
    const kept =
      expected && fields
        ? fields.every(([key, value]) => key === "updatedAt" || (key in expected ? JSON.stringify(value) === JSON.stringify(expected[key as keyof typeof expected]) : isEmpty(value)))
        : Boolean(expected) === Boolean(found);
    if (!kept) {
      const since = db.exec(HISTORY.since, [table, id, change]).map(logged);
      // Newest first, and an undo that was undone itself no longer counts.
      const undoing = since.find((one, index) => putsBack(row, one) && !since.slice(0, index).some((later) => putsBack(one, later)));
      if (undoing) throw new ApiError(409, `Change ${change} was undone already, by change ${undoing.change} by ${undoing.author} on ${undoing.at}`, { changedBy: undoing.change });
      const later = since[0];
      const by = later ? `change ${later.change} by ${later.author} on ${later.at}` : "something the history doesn't have";
      throw new ApiError(409, `${table} ${id} was changed since, by ${by}. Undo that first, or edit the food instead`, {
        ...(later && { changedBy: later.change }),
      });
    }
    if (made) {
      if (table !== "foods") return [db.delete(table, id)];
      const { versionId } = found as RowOf<"foods">;
      const goesBack = rows.some((one) => one.table === "food_versions" && one.id === versionId && one.before?.food_id);
      return [db.patch("foods", id, { archived: true, ...(goesBack && { versionId: null }), updatedAt: now })];
    }
    const { id: _, ...values } = before as Values;
    if (values.place_id && !db.get("places", String(values.place_id)))
      throw new ApiError(409, `This would put back the place ${values.place_id}, which was deleted. Make it again first: POST /places with that \`id\``);
    if (!after) return [{ table, id, op: "put", values }];
    return [{ table, id, op: "patch", values: { ...values, ...("updated_at" in values && { updated_at: now }) } }];
  });
  if (!writes.length)
    throw new ApiError(409, "This change only added versions, packages, or plain foods of the list, which are never deleted. Point a package at another food with PUT /food-packages/{barcode}");

  const of = (table: FoodTable) => rows.flatMap((row) => (row.table === table ? row.id : []));
  return attempt(
    db,
    { versions: [...of("food_versions"), ...versionsOf(db, of("foods")).map((row) => row.id)], products: of("food_products"), entries: of("food_entries") },
    () => {
      db.restore(...writes);
      const returned = rows.flatMap((row) => (row.table === "food_products" && row.before?.food_id && row.after ? row.id : []));
      if (returned.length) followPackages(db, returned, change, now);
    },
  ).impact;
}

/**
 * What was logged, saved, or made since `change` from packages that are their former food's again goes back with them:
 * a scoop from this tub was its own food's scoop. What is older was eaten as it says.
 */
function followPackages(db: Db, packages: string[], change: number, now: string) {
  const homes = new Map(db.byIds("food_products", packages).map((row) => [row.id, db.get("foods", row.foodId)!]));
  const reader = foodReader(db);
  const back = <P extends Portion | FoodComponent>(portion: P): P => {
    reader.loadPortions([portion]);
    return repointed(portion, ({ version, product }) => {
      const home = product && homes.get(product);
      return home && home.versionId && version && reader.foodOf(version)?.id !== home.id ? { version: home.versionId } : undefined;
    });
  };
  const since = (table: FoodTable, id: string) => db.exec(HISTORY.since, [table, id, change]).map(logged);
  /** Whether this portion got to its version since then. */
  const isNew = (table: "food_entries" | "food_favorites", id: string) => {
    const first = since(table, id).findLast((row) => row.after && "portion" in row.after);
    const was = first?.before && decode(table, first.before).portion;
    return Boolean(first) && (!was || back(was) === was);
  };
  const eaten = (["food_entries", "food_favorites"] as const).flatMap((table) => {
    const all = table === "food_entries" ? entriesEating(db, new Set(), packages) : db.all("food_favorites");
    return all.flatMap(({ id, portion }) => {
      const next = portion && back(portion);
      return next === portion || !isNew(table, id) ? [] : [db.patch(table, id, { portion: next })];
    });
  });
  const recipes = currentRecipes(db, packages).flatMap(({ food, version }) => {
    const lines = version.contents.components!.map(back);
    const same = lines.every((line, index) => line === version.contents.components![index]);
    return same || !since("food_versions", version.id).some((row) => !row.before) ? [] : replacing(db, food, version, lines, now);
  });
  db.commit(...eaten, ...recipes);
}
