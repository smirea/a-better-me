import { getTableColumns } from "drizzle-orm";
import type { Row, ServerWrite, Space, SqlDriver, SqlValue, Values } from "sync-engine/core";
import type { z } from "zod";
import {
  SYNCED_TABLES,
  rules,
  type foodContents,
  type foodPer,
  type ingredientSections,
  type SyncedTable,
} from "../../../shared/db/schema";
import type { FoodSize, Portion } from "../../../shared/food/food";
import type { Nutrients } from "../../../shared/food/nutrients";
import { ApiError } from "../http";

/** Columns food versions replaced. Only the one-time conversion on the `migrate-food-versions` branch reads them, and they go once it has run. */
const RETIRED = {
  foods: ["source", "barcode", "nutrition", "store", "replaces", "ingredients"],
  food_entries: ["food", "serving", "alterations", "linkedId"],
  food_favorites: ["food", "serving", "alterations"],
} as const satisfies { [T in SyncedTable]?: readonly (keyof (typeof SYNCED_TABLES)[T]["$inferSelect"])[] };
/** What the food tables' JSON columns hold, which their validators check. */
type Typed = {
  foods: {
    sizes: FoodSize[];
    steps: string[] | null;
    ingredientSections: z.output<typeof ingredientSections> | null;
  };
  food_versions: { contents: z.output<typeof foodContents> };
  food_products: { label: { per: z.output<typeof foodPer>; nutrients: Nutrients; ingredients?: string } | null };
  food_entries: { portion: Portion | null };
  food_favorites: { portion: Portion | null };
};
type Stored<T extends SyncedTable> = (typeof SYNCED_TABLES)[T]["$inferSelect"];
type RetiredOf<T> = T extends keyof typeof RETIRED ? (typeof RETIRED)[T][number] : never;
export type RowOf<T extends SyncedTable> = T extends keyof Typed
  ? Omit<Stored<T>, keyof Typed[T] | RetiredOf<T>> & Typed[T]
  : Stored<T>;

export type Change = { table: SyncedTable; id: string } & (
  | { op: "put" | "patch"; values: Values }
  | { op: "delete" }
);

/** Sorted keys, the encoding iOS writes (`RowJSON`), so a value an agent writes reads back byte for byte the same. */
export function stableJson(value: unknown): string {
  return JSON.stringify(value, (_key, inner) =>
    inner && typeof inner === "object" && !Array.isArray(inner)
      ? Object.fromEntries(
          Object.keys(inner)
            .toSorted()
            .map((key) => [key, inner[key]]),
        )
      : inner,
  );
}

const columnsOf = (table: SyncedTable) => {
  const retired: readonly string[] = RETIRED[table as keyof typeof RETIRED] ?? [];
  return Object.entries(getTableColumns(SYNCED_TABLES[table])).filter(([key]) => !retired.includes(key));
};
/** The names of the columns a row is read by, which leaves out the retired ones. */
export const columnNames = (table: SyncedTable) => columnsOf(table).map(([, column]) => column.name);

/** The columns `row` has, as the API names and types them. */
export function decode<T extends SyncedTable>(table: T, row: Row): RowOf<T> {
  const columns = columnsOf(table).flatMap(([key, column]) => {
    const value = row[column.name];
    if (value === undefined) return [];
    return [[key, value === null ? null : column.mapFromDriverValue(value)]];
  });
  return Object.fromEntries(columns) as RowOf<T>;
}

export function encode<T extends SyncedTable>(table: T, values: Partial<RowOf<T>>): Values {
  const encoded: Values = {};
  for (const [key, column] of columnsOf(table)) {
    const value = (values as Record<string, unknown>)[key];
    if (value === undefined || key === "id") continue;
    encoded[column.name] =
      value === null
        ? null
        : column.columnType === "SQLiteTextJson"
          ? stableJson(value)
          : (column.mapToDriverValue(value) as Values[string]);
  }
  return encoded;
}

/** Why a row, or the columns of one in a write, breaks `rules`. Undefined when it doesn't. */
export function brokenRule<T extends SyncedTable>(table: T, row: Partial<RowOf<T>>): string | undefined {
  const values: Record<string, unknown> = row;
  for (const [key, rule] of Object.entries<z.ZodType>((rules as Partial<Record<SyncedTable, Record<string, z.ZodType>>>)[table] ?? {})) {
    const issue = values[key] == null ? undefined : rule.safeParse(values[key]).error?.issues[0];
    if (issue) return `${[key, ...issue.path].join(".")}: ${issue.message}`;
  }
  const { kind, brand } = values;
  return table === "foods" && kind === "plain" && brand ? `brand: a plain food is any brand's. Leave ${brand} out, or make it a \`product\`` : undefined;
}

/** Reads of the synced tables, decoded. */
export function openTables(driver: SqlDriver) {
  function all<T extends SyncedTable>(table: T, where?: string, params: SqlValue[] = []): RowOf<T>[] {
    return driver
      .exec(`SELECT ${columnNames(table).join(", ")} FROM ${table}${where ? ` WHERE ${where}` : ""}`, params)
      .map((row) => decode(table, row));
  }
  return {
    all,
    get: <T extends SyncedTable>(table: T, id: string): RowOf<T> | undefined => all(table, "id = ?", [id])[0],
    /** The rows with these ids, in no particular order. One bound value, since a Durable Object takes at most 100. */
    byIds: <T extends SyncedTable>(table: T, ids: Iterable<string>): RowOf<T>[] => {
      const list = [...new Set(ids)];
      return list.length ? all(table, "id IN (SELECT value FROM json_each(?))", [JSON.stringify(list)]) : [];
    },
    /** Anything else, such as a `GROUP BY`; add it to `scripts/db-check.ts`. */
    exec: (sql: string, params: SqlValue[] = []) => driver.exec(sql, params),
  };
}
export type Tables = ReturnType<typeof openTables>;

class Preview extends Error {
  constructor(readonly result: unknown) {
    super("preview");
  }
}

/**
 * Reads go straight to the space's tables. Writes go through `space.write`, so they take the same validators,
 * change stamps, and tombstones as a phone's, and every device pulls them on its next sync. `as` runs each write as
 * whoever sent the request (`Keeper.as`), for the history of the food tables, and `change` is its id there.
 */
export function openDb(
  space: Space,
  driver: SqlDriver,
  { as, change }: { as: <T>(write: () => T, restores: boolean) => T; change: () => number | null } = { as: (write) => write(), change: () => null },
) {
  const tables = openTables(driver);
  function apply(changes: Change[], restores: boolean) {
    if (!changes.length) return;
    const { rejected } = as(() => space.write(changes as ServerWrite[], undefined, { atomic: true }), restores);
    if (rejected.length) {
      throw new ApiError(422, rejected.map((r) => `${r.table} ${r.id}: ${r.reason}`).join("; "));
    }
  }
  return {
    ...tables,
    /** What this request's food writes are kept as in the history, or null when it made none. */
    change,
    count: (table: SyncedTable, where?: string, params: SqlValue[] = []) =>
      Number(
        driver.exec(
          `SELECT COUNT(*) AS n FROM ${table}${where ? ` WHERE ${where}` : ""}`,
          params,
        )[0]!.n,
      ),
    find<T extends SyncedTable>(table: T, id: string, label: string): RowOf<T> {
      const row = tables.get(table, id);
      if (!row) throw new ApiError(404, `No ${label} with id ${id}`);
      return row;
    },
    put: <T extends SyncedTable>(table: T, row: RowOf<T>): Change => ({
      table,
      id: (row as { id: string }).id,
      op: "put",
      values: encode(table, row),
    }),
    patch: <T extends SyncedTable>(table: T, id: string, values: Partial<RowOf<T>>): Change => ({
      table,
      id,
      op: "patch",
      values: encode(table, values),
    }),
    delete: (table: SyncedTable, id: string): Change => ({ table, id, op: "delete" }),
    /** Applies the changes in order, all of them or, when the engine refuses one, none. */
    commit: (...changes: Change[]) => apply(changes, false),
    /** The same for what a row held before, which may break a rule since a phone's rows may. */
    restore: (...changes: Change[]) => apply(changes, true),
    /** Runs `fn` in one transaction, which a throw undoes. With `keep` false nothing is kept either way: a preview. */
    transaction<T>(fn: () => T, keep = true): T {
      try {
        return space.change(() => {
          const result = fn();
          if (!keep) throw new Preview(result);
          return result;
        });
      } catch (error) {
        if (error instanceof Preview) return error.result as T;
        throw error;
      }
    },
  };
}

export type Db = ReturnType<typeof openDb>;
