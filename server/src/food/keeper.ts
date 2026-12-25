import type { Row, ServerWriter, SpaceHooks, SqlDriver, Values, Write } from "sync-engine/core";
import { carry } from "../../../shared/food/carry";
import { columnNames, decode, encode, openTables, type RowOf } from "../agent/db";
import { kitchen } from "./reader";
import { ownSizes } from "./sizes";

/**
 * Keeps the food data whole, inside the transaction of every write that touches it, a phone's or an agent's: new
 * versions reach the recipes made with the old ones, what arrives for a merged food goes to the food it became, and
 * every change is written down with the rows before and after. `docs/decisions/food-data.md` has the rules.
 */

export const FOOD_TABLES = ["foods", "food_versions", "food_products", "food_entries", "food_favorites"] as const;
export type FoodTable = (typeof FOOD_TABLES)[number];
const isFood = (table: string): table is FoodTable => (FOOD_TABLES as readonly string[]).includes(table);
/** Rows others point at, which are archived or pointed away from instead. */
const KEPT: Record<string, string> = {
  foods: "Foods are archived, never deleted",
  food_versions: "Food versions are never deleted: past entries name them",
  food_products: "Packages are never deleted: past entries name them. Point it at another food instead",
};

/** Who changes the data, and why when they said so. `change` is what their writes are kept as, once there are any. */
export type Author = { by: string; reason?: string; change?: number };

type Touched = { table: FoodTable; id: string; before: Row | null; after: Row | null };
export type Keeper = ReturnType<typeof foodKeeper>;

/** What this change wrote down about a row already. `scripts/db-check.ts` checks it. */
export const FIRST = 'SELECT before, after FROM _food_changes WHERE change = ? AND "table" = ? AND id = ?';
/** `last`, the row at one end of the change or null for none, with the columns only the other write touched. */
const joined = (last: string | null, other: string | null) =>
  last && JSON.stringify({ ...(other && JSON.parse(other)), ...JSON.parse(last) });

/** `driver` is asked for on first use, since a Durable Object has none until its space is made. */
export function foodKeeper(driver: () => SqlDriver, clock: () => Date = () => new Date()) {
  let author: Author | undefined;
  /** Each food write's row as it was, in the order they were admitted. */
  let admitted: Touched[] = [];

  const rowOf = (table: FoodTable, id: string): Row | null =>
    driver().exec(`SELECT ${columnNames(table).join(", ")} FROM ${table} WHERE id = ?`, [id])[0] ?? null;

  const hooks: SpaceHooks<void> = {
    admit(write) {
      if (!isFood(write.table)) return write;
      if (write.op === "delete" && KEPT[write.table]) return KEPT[write.table]!;
      const before = rowOf(write.table, write.id);
      admitted.push({ table: write.table, id: write.id, before, after: null });
      // A phone that never saw the merge makes the food again under its fixed id. It stays merged.
      if (write.op === "put" && write.table === "foods" && before?.merged_into) {
        const { merged_into, archived, version_id } = before;
        return { ...write, values: { ...write.values, merged_into, archived, version_id } as Values };
      }
      return write;
    },
    landed(writes, _context, server) {
      const landed = writes.filter((write) => isFood(write.table));
      // Every admitted write lands, so the last ones are this request's. Any before them were rolled back.
      const before = landed.length ? admitted.slice(-landed.length) : [];
      admitted = [];
      if (landed.length) settle(landed, before, server);
    },
  };

  function settle(landed: Write[], before: Touched[], server: ServerWriter) {
    const now = clock().toISOString();
    const rows = new Map<string, Touched>();
    const touch = (table: FoodTable, id: string, was: () => Row | null, op: Write["op"], values: Values) => {
      const key = `${table} ${id}`;
      const row = rows.get(key) ?? { table, id, before: was(), after: null };
      if (!rows.has(key)) row.after = row.before;
      row.after = op === "delete" ? null : { ...(op === "patch" ? row.after : { id }), ...values };
      rows.set(key, row);
    };
    landed.forEach((write, index) =>
      touch(write.table as FoodTable, write.id, () => before[index]!.before, write.op, write.op === "delete" ? {} : write.values),
    );
    /** A row of the keeper's own, which belongs to the same change. */
    const write = <T extends FoodTable>(op: "put" | "patch", table: T, id: string, values: Partial<RowOf<T>>) => {
      const encoded = encode(table, values);
      touch(table, id, () => rowOf(table, id), op, encoded);
      server[op](table, id, encoded);
    };

    const tables = openTables(driver());
    moveStragglers();
    if (recipesMayBeBehind()) carryVersions();
    writeDown();

    function moveStragglers() {
      /** The food this one became, or itself. */
      const home = (id: string, seen: string[] = []): RowOf<"foods"> | undefined => {
        const food = tables.get("foods", id);
        return food?.mergedInto && !seen.includes(id) ? (home(food.mergedInto, [...seen, id]) ?? food) : food;
      };
      for (const { table, id, after } of rows.values()) {
        if (!after || (table !== "food_versions" && table !== "food_products")) continue;
        const from = home(String(after.food_id));
        if (!from || from.id === after.food_id) continue;
        if (table === "food_products") write("patch", table, id, { foodId: from.id });
        else {
          const { contents } = decode(table, after);
          const own = ownSizes(contents, tables.get("foods", String(after.food_id))!.sizes, from.sizes);
          write("patch", table, id, { foodId: from.id, ...(own !== contents && { contents: own }) });
        }
      }
    }

    /** Whether anything a recipe is made of may have moved. Logging, sizes, names, and a new quick add can't. */
    function recipesMayBeBehind() {
      return [...rows.values()].some(({ table, before, after }) => {
        if (!after) return false;
        if (table === "foods")
          return (
            after.kind !== "quick_add" &&
            ["version_id", "merged_into", "archived"].some((name) => (before?.[name] ?? null) !== (after[name] ?? null))
          );
        if (table !== "food_versions") return false;
        return (before && before.food_id !== after.food_id) || Boolean(decode(table, after).contents.components);
      });
    }

    function carryVersions() {
      const { foods, source } = kitchen(tables);
      for (const { version, replaces } of carry(foods.values(), source).carried) {
        // A phone wrote a pointer to another food's version. That food isn't the one to move.
        if (foods.get(version.foodId)?.versionId !== replaces) continue;
        // It is there when a phone carried the same change, or this one was undone. It may have been corrected since.
        if (!tables.get("food_versions", version.id)) {
          const { id, foodId, ...contents } = version;
          const old = tables.get("food_versions", replaces)!;
          write("put", "food_versions", id, { ...old, id, foodId, contents, createdAt: now, updatedAt: now });
        }
        write("patch", "foods", version.foodId, { versionId: version.id, updatedAt: now });
      }
    }

    function writeDown() {
      const changed = [...rows.values()].flatMap((row) => {
        const names = columnNames(row.table).filter(
          (name) => (row.before?.[name] ?? null) !== (row.after?.[name] ?? null),
        );
        if (!names.length) return [];
        const some = (from: Row | null, all: boolean) =>
          from && JSON.stringify(Object.fromEntries(names.filter((name) => all || name !== "id").map((name) => [name, from[name] ?? null])));
        // `updated_at` alone is a save that changed nothing.
        if (row.before && row.after && names.every((name) => name === "updated_at")) return [];
        return [{ ...row, before: some(row.before, !row.after), after: some(row.after, !row.before) }];
      });
      if (!changed.length) return;
      const who = author ?? { by: "app" };
      // A request that writes twice is still one change, so its second write adds to what the first one wrote down.
      const again = who.change !== undefined;
      who.change ??= Number(driver().exec("SELECT max(change) AS change FROM _food_changes")[0]?.change ?? 0) + 1;
      for (const { table, id, before, after } of changed) {
        const first = again ? driver().exec(FIRST, [who.change, table, id])[0] : undefined;
        driver().exec(
          'INSERT OR REPLACE INTO _food_changes (change, "table", id, food_id, at, author, reason, before, after) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [
            who.change, table, id, foodIdOf(table, id), now, who.by, who.reason ?? null,
            first ? joined(first.before as string | null, before) : before,
            first ? joined(after, first.after as string | null) : after,
          ],
        );
      }
    }

    /** The food whose history this row belongs to. An entry's or a favorite's is its own. */
    function foodIdOf(table: FoodTable, id: string) {
      if (table === "foods") return id;
      const row = rows.get(`${table} ${id}`)!;
      return ((row.after ?? row.before)?.food_id as string | undefined) ?? null;
    }
  }

  return {
    hooks,
    /** Runs `fn`, whose writes are written down as this author's. */
    as<T>(who: Author, fn: () => T): T {
      author = who;
      try {
        return fn();
      } finally {
        author = undefined;
      }
    },
  };
}
