import type { SyncedTable } from "../../../shared/db/schema";
import type { Row, ServerWriter, SpaceHooks, SqlDriver, Values, Write } from "sync-engine/core";
import { carry } from "../../../shared/food/carry";
import { brokenRule, columnNames, decode, encode, openTables, type RowOf } from "../agent/db";
import type { Report } from "../api";
import { followRows, forgetDays, keptDays } from "./lookup";
import { entriesEating, holding, kitchen, madeWith, versionsOf } from "./reader";
import { globalPlace } from "./menus";
import { ownSizes } from "./sizes";

/**
 * Keeps the food data whole, inside the transaction of every write that touches it, a phone's or an agent's: new
 * versions reach the recipes made with the old ones, what arrives for a merged food goes to the food it became, and
 * every change is written down with the rows before and after. `docs/decisions/food-data.md` has the rules.
 *
 * It also checks what is written to any table: an agent's row that breaks a rule is refused, unless an undo puts it back,
 * and a phone's is kept and reported (`docs/decisions/sync.md`).
 */

const FOOD_TABLES = ["foods", "food_versions", "food_products", "food_entries", "food_favorites"] as const;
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
/** The row as it was, on the write itself: the engine copies a write with all it carries from `admit` to `landed`. */
const BEFORE = Symbol("before");
/** Which rule the write breaks. */
const BROKEN = Symbol("broken");
type Admitted = Write & { [BEFORE]?: Row | null; [BROKEN]?: string };
export type Keeper = ReturnType<typeof foodKeeper>;

/** What this change wrote down about a row already. `scripts/db-check.ts` checks it. */
export const FIRST = 'SELECT before, after FROM _food_changes WHERE change = ? AND "table" = ? AND id = ?';
/** `last`, the row at one end of the change or null for none, with the columns only the other write touched. */
const joined = (last: string | null, other: string | null) =>
  last && JSON.stringify({ ...(other && JSON.parse(other)), ...JSON.parse(last) });

const differs = ({ before, after }: Touched, ...names: string[]) => names.some((name) => (before?.[name] ?? null) !== (after?.[name] ?? null));

/** `driver` is asked for on first use, since a Durable Object has none until its space is made. */
export function foodKeeper(driver: () => SqlDriver, report: Report, clock: () => Date = () => new Date()) {
  let author: Author | undefined;
  let restoring = false;

  const rowOf = (table: FoodTable, id: string): Row | null =>
    driver().exec(`SELECT ${columnNames(table).join(", ")} FROM ${table} WHERE id = ?`, [id])[0] ?? null;

  const hooks: SpaceHooks<void> = {
    admit(write) {
      if (write.op === "delete" && KEPT[write.table]) return KEPT[write.table]!;
      const table = write.table as SyncedTable;
      const broken = write.op === "delete" ? undefined : brokenRule(table, { ...decode(table, write.values), id: write.id });
      if (broken && author && !restoring) return broken;
      const checked: Admitted = broken && !author ? { ...write, [BROKEN]: broken } : write;
      // A chain is the same place wherever it is saved first, so a phone that lacks it makes it again. Of what it sends,
      // only what isn't as every chain starts was typed there, and the rest stays as it is here.
      const chain = write.op === "put" && write.table === "places" && !author ? globalPlace(write.id, "") : undefined;
      if (chain && write.op === "put") {
        const stored = driver().exec(`SELECT ${columnNames("places").join(", ")} FROM places WHERE id = ?`, [write.id])[0];
        if (stored && Date.parse(String(write.values.created_at)) !== Date.parse(String(stored.created_at))) {
          const { id: _, ...values } = stored;
          const start: Values = encode("places", chain);
          const typed = Object.entries(write.values).filter(([name, value]) => name in start && !name.endsWith("_at") && value !== start[name]);
          return { ...checked, op: write.op, values: { ...values, ...(typed.length && { ...Object.fromEntries(typed), updated_at: write.values.updated_at }) } as Values };
        }
      }
      if (!isFood(write.table)) return checked;
      const before = rowOf(write.table, write.id);
      const admitted: Admitted = { ...checked, [BEFORE]: before };
      // A food has the same ids wherever it is found, so a phone that lacks it makes it again. What is known since then
      // stays, and goes back to that phone. Its own edit of a row keeps when the row was made.
      if (write.op === "put" && KEPT[write.table] && before && !author && Date.parse(String(write.values.created_at)) !== Date.parse(String(before.created_at))) {
        const { id: _, ...stored } = before;
        // Making a food that was deleted brings it back, but not one that only comes along as a part of another.
        return { ...admitted, op: write.op, values: { ...stored, ...(stored.archived && !write.values.archived && !stored.merged_into && { archived: 0 }) } as Values };
      }
      // A phone that never saw the merge edits the food. It stays merged, and its sizes are what the versions that still
      // arrive for it were made with. Only an agent's undo brings it back.
      if (write.table === "foods" && write.op !== "delete" && before?.merged_into && !author) {
        const { merged_into, archived, version_id, sizes } = before;
        return { ...admitted, op: write.op, values: { ...write.values, merged_into, archived, version_id, sizes } as Values };
      }
      // Only a merge or a split gives a version sizes of its own, so what a phone sends for one there already is what it
      // had before that reached it.
      if (write.table === "food_versions" && write.op !== "delete" && before && write.values.contents && !author) {
        const { sizes } = JSON.parse(String(before.contents));
        const contents = JSON.stringify({ ...JSON.parse(String(write.values.contents)), sizes });
        return { ...admitted, op: write.op, values: { ...write.values, contents } as Values };
      }
      return admitted;
    },
    landed(writes: Admitted[], _context, server) {
      // One message a table, since a phone's first sync can bring thousands of rows from Apple Health.
      for (const [table, broken] of Map.groupBy(writes.filter((write) => write[BROKEN]), (write) => write.table))
        report.captureMessage(`Kept rows of ${table} that break a rule`, {
          level: "warning",
          extra: { count: broken.length, rows: broken.slice(0, 20).map((write) => ({ id: write.id, broken: write[BROKEN] })) },
          fingerprint: ["broken-rule", table],
        });
      const landed = writes.filter((write) => isFood(write.table));
      if (landed.length) settle(landed, server);
    },
  };

  function settle(landed: Admitted[], server: ServerWriter) {
    const now = clock().toISOString();
    const rows = new Map<string, Touched>();
    const touch = (table: FoodTable, id: string, was: () => Row | null, op: Write["op"], values: Values) => {
      const key = `${table} ${id}`;
      const row = rows.get(key) ?? { table, id, before: was(), after: null };
      if (!rows.has(key)) row.after = row.before;
      row.after = op === "delete" ? null : { ...(op === "patch" ? row.after : { id }), ...values };
      rows.set(key, row);
    };
    const was = (write: Admitted) => {
      if (write[BEFORE] === undefined) throw new Error("The engine dropped what a write was admitted with");
      return write[BEFORE];
    };
    for (const write of landed) touch(write.table as FoodTable, write.id, () => was(write), write.op, write.op === "delete" ? {} : write.values);
    /** A row of the keeper's own, which belongs to the same change. */
    const write = <T extends FoodTable>(op: "put" | "patch", table: T, id: string, values: Partial<RowOf<T>>) => {
      const encoded = encode(table, values);
      touch(table, id, () => rowOf(table, id), op, encoded);
      server[op](table, id, encoded);
    };

    const tables = openTables(driver());
    moveStragglers();
    followRows(tables, rows.values());
    const moved = movedFoods();
    if (moved.foods.size) {
      carryVersions(madeWith(tables, moved.foods, moved.packages));
      followRows(tables, rows.values());
    }
    if (keptDays(tables)) forgetDays(tables, daysTouched());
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

    /** The foods that are at another version now, or may be measured otherwise. A log, a name, or a quick add moves none. */
    function movedFoods() {
      const [foods, packages] = [new Set<string>(), new Set<string>()];
      for (const row of rows.values()) {
        const { table, id, after } = row;
        if (!after) continue;
        const of = String(after.food_id);
        if (table === "foods" && after.kind !== "quick_add" && differs(row, "version_id", "merged_into", "archived", "sizes")) {
          foods.add(id);
          if (after.merged_into) foods.add(String(after.merged_into));
        }
        if (table === "food_versions" && differs(row, "food_id", "contents") && tables.get("foods", of)?.kind !== "quick_add") foods.add(of);
        if (table === "food_products" && differs(row, "grams", "milliliters")) {
          foods.add(of);
          packages.add(id);
        }
      }
      return { foods, packages };
    }

    /** The days whose entries were changed, or may hold something else now. */
    function daysTouched(): string[] {
      const [days, versions, packages, resized]: string[][] = [[], [], [], []];
      for (const row of rows.values()) {
        const { table, id, before, after } = row;
        if (table === "food_entries" && differs(row, "day", "portion")) days!.push(...[before, after].flatMap((one) => (one ? String(one.day) : [])));
        if (table === "food_versions" && differs(row, "food_id", "contents")) versions!.push(id);
        if (table === "food_products" && (!before || differs(row, "grams", "milliliters"))) packages!.push(id);
        if (table === "foods" && (!before || differs(row, "sizes"))) resized!.push(id);
      }
      if (resized!.length) versions!.push(...versionsOf(tables, resized!).map((row) => row.id));
      return [...days!, ...entriesEating(tables, holding(tables, versions!, packages!), packages!).map((row) => row.day)];
    }

    function carryVersions(foodIds: Set<string>) {
      const { foods, source } = kitchen(tables, foodIds);
      for (const { version, replaces } of carry(foods.values(), source).carried) {
        // A phone wrote a pointer to another food's version. That food isn't the one to move.
        if (foods.get(version.foodId)?.versionId !== replaces) continue;
        // It is there when a phone carried the same change, or this one was undone.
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
    /** Runs `fn`, whose writes are written down as this author's. `restores` when they put back what was there. */
    as<T>(who: Author, fn: () => T, restores = false): T {
      [author, restoring] = [who, restores];
      try {
        return fn();
      } finally {
        [author, restoring] = [undefined, false];
      }
    },
  };
}
