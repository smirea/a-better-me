import { foodMath, FoodError, MEASURES, volume, type Portion, type Resolved, type VersionRow } from "../../../shared/food/food";
import { scaled, type Nutrients } from "../../../shared/food/nutrients";
import type { RowOf, Tables } from "../agent/db";

/** What a portion holds, or why it can't be said. */
export type Read = (Resolved & { error?: undefined }) | { error: string };

const flat = ({ id, foodId, contents }: RowOf<"food_versions">): VersionRow => ({ id, foodId, ...contents });
const refs = (portion: Portion) => [portion, ...(portion.changes ?? [])] as { version?: string; product?: string }[];

/**
 * The one way the server adds up what was eaten: it loads every row some portions need in a few queries, however many
 * portions there are, and leaves the calculation to `shared/food/food.ts`.
 */
export function foodReader(tables: Tables) {
  const versions = new Map<string, VersionRow>();
  const foods = new Map<string, RowOf<"foods">>();
  const products = new Map<string, RowOf<"food_products">>();
  const asked = new Set<string>();
  const source = {
    version: (id: string) => versions.get(id),
    food: (id: string) => foods.get(id),
    product: (id: string) => products.get(id),
  };
  const math = foodMath(source);

  /** Only the ids not asked for before, so a missing row is looked for once. */
  const unasked = (kind: string, ids: Iterable<string>) =>
    [...new Set(ids)].filter((id) => {
      const key = `${kind} ${id}`;
      return !asked.has(key) && asked.add(key);
    });
  const loadFoods = (ids: Iterable<string>) => {
    for (const row of tables.byIds("foods", unasked("food", ids))) foods.set(row.id, row);
  };

  /** These versions and all they are made of, with their foods and the packages. */
  function load(versionIds: Iterable<string>, packages: Iterable<string> = []) {
    const wanted = new Set(packages);
    const homes = new Set<string>();
    for (let next = unasked("version", versionIds); next.length; ) {
      const inside: string[] = [];
      for (const row of tables.byIds("food_versions", next)) {
        // A row that arrived without its contents says nothing yet.
        if (!row.contents.per) continue;
        versions.set(row.id, flat(row));
        homes.add(row.foodId);
        for (const line of row.contents.components ?? []) {
          inside.push(line.version);
          if (line.product) wanted.add(line.product);
        }
      }
      next = unasked("version", inside);
    }
    loadFoods(homes);
    for (const row of tables.byIds("food_products", unasked("product", wanted))) products.set(row.id, row);
  }

  function loadPortions(portions: Iterable<Portion | null>) {
    const all = [...portions].flatMap((portion) => (portion ? refs(portion) : []));
    load(
      all.flatMap((ref) => ref.version ?? []),
      all.flatMap((ref) => ref.product ?? []),
    );
  }

  const foodOf = (version: string) => foods.get(versions.get(version)?.foodId ?? "");

  /** Every unit an amount of this version can be in, as the food offers them. */
  function units(version: string, product?: string): string[] {
    const { sizes = [], per } = versions.get(version) ?? {};
    const own = [...sizes, ...(foodOf(version)?.sizes ?? [])].filter((size) => !size.hidden).map((size) => size.id);
    // A packed cup says what a packed tablespoon weighs, too.
    const states = own.flatMap((id) => {
      const state = volume(id)?.state;
      return state ? ["tsp", "tbsp", "cup"].map((spoon) => `${spoon}-${state}`) : [];
    });
    const all = [...own, "container", ...(per?.unit === "serving" ? ["serving"] : []), ...MEASURES, ...states];
    return [...new Set(all)].filter((unit) => resolves({ version, product, amount: { quantity: 1, unit } }));
  }
  function resolves(portion: Portion) {
    try {
      math.resolve(portion);
      return true;
    } catch {
      return false;
    }
  }

  /** The units a version takes, with what its sizes weigh, for a person or an agent to pick from. */
  function shown(version: string, product?: string) {
    const sizes = [...(versions.get(version)?.sizes ?? []), ...(foodOf(version)?.sizes ?? [])];
    const all = units(version, product).map((unit) => {
      const size = sizes.find((one) => one.id === unit && !MEASURES.includes(unit));
      return size ? `${unit} (${size.grams ? `${size.grams} g` : `${size.milliliters} mL`})` : unit;
    });
    return all.join(", ");
  }

  /** Says which amount is wrong and which units would do. Anything else the calculation refuses says it itself. */
  function explain(portion: Portion, error: FoodError): string {
    const lines = versions.get(portion.version)?.components ?? [];
    const amounts = [
      portion,
      ...(portion.changes ?? []).flatMap((change) => {
        if (!("amount" in change) || !change.amount.quantity) return [];
        const line = change.version ? undefined : lines.find((one) => one.id === change.id);
        const version = change.version ?? line?.version;
        return version ? [{ version, product: change.product ?? line?.product, amount: change.amount }] : [];
      }),
    ];
    for (const { version, product, amount } of amounts) {
      if (!foodOf(version) || resolves({ version, product, amount: { quantity: 1, unit: amount.unit } })) continue;
      if (!units(version, product).length) continue;
      return `${foodOf(version)!.name} can't be measured in "${amount.unit}". It takes ${shown(version, product)}`;
    }
    return [...foods.values()].reduce((text, food) => text.replaceAll(food.id, food.name), error.message);
  }

  /** Loads what the portion needs when it isn't yet. */
  function read(portion: Portion | null): Read {
    if (!portion) return { error: "It has no portion" };
    loadPortions([portion]);
    try {
      return math.resolve(portion);
    } catch (error) {
      if (error instanceof FoodError) return { error: explain(portion, error) };
      throw error;
    }
  }

  /** The portion at its food's current version, which is what a favorite logs. */
  function current(portion: Portion): Portion {
    loadPortions([portion]);
    const version = foodOf(portion.version)?.versionId;
    return version ? { ...portion, version } : portion;
  }

  /** Why a version can't be logged, or undefined when it can, with every extra it offers. */
  function problem(version: string): string | undefined {
    const all = numbers(version);
    if ("error" in all) return all.error;
    return versions.get(version)?.components?.map((line) => read(line).error).find((error) => error !== undefined);
  }

  /** A version's numbers per 100 g, 100 mL, or serving, which is how two foods compare. */
  function numbers(version: string): { per: VersionRow["per"]; nutrients: Nutrients } | { error: string } {
    load([version]);
    const per = versions.get(version)?.per;
    if (!per) return { error: `No food version ${version}` };
    const amount = { quantity: per.unit === "serving" ? 1 : 100, unit: per.unit };
    try {
      return { per: amount, nutrients: scaled(math.whole(version), amount.quantity / per.quantity) };
    } catch (error) {
      if (error instanceof FoodError) return { error: error.message };
      throw error;
    }
  }

  return { math, source, versions, foods, products, load, loadPortions, foodOf, units, shown, read, current, problem, numbers };
}
export type FoodReader = ReturnType<typeof foodReader>;

/** The versions that are made of others. The words of this and the next query are what their indexes match. */
export const MADE = "json_extract(contents, '$.components') IS NOT NULL";
export const EATS = "json_extract(portion, '$.version') IN (SELECT value FROM json_each(?))";
export const CHANGED = "json_extract(portion, '$.changes') IS NOT NULL";
export const SCANNED = "json_extract(portion, '$.product') IN (SELECT value FROM json_each(?))";

/** Every food made of others with everything `carry` needs to bring it up to date. */
export function kitchen(tables: Tables) {
  const reader = foodReader(tables);
  const loadFoods = (ids: string[]) => {
    for (const row of tables.byIds("foods", ids)) reader.foods.set(row.id, row);
  };
  reader.load(tables.all("food_versions", MADE).map((row) => row.id));
  // What a food is at now, or turned out to be, may be a row nothing is made of yet.
  for (let known = -1; known !== reader.foods.size + reader.versions.size; ) {
    known = reader.foods.size + reader.versions.size;
    reader.load([...reader.foods.values()].flatMap((food) => food.versionId ?? []));
    loadFoods([...reader.foods.values()].flatMap((food) => (food.mergedInto && !reader.foods.has(food.mergedInto) ? food.mergedInto : [])));
  }
  return reader;
}

/** These versions and every version made with one of them or one of these packages, however deep. */
export function holding(tables: Tables, versionIds: Iterable<string>, products: string[] = []): Set<string> {
  const all = new Set(versionIds);
  const made = tables.all("food_versions", MADE);
  for (let size = -1; size !== all.size; ) {
    size = all.size;
    for (const { id, contents } of made)
      if (contents.components?.some((line) => all.has(line.version) || (line.product && products.includes(line.product)))) all.add(id);
  }
  return all;
}

/** Every entry that eats one of these versions or from one of these packages, itself or as a change to it. */
export function entriesEating(tables: Tables, versionIds: ReadonlySet<string>, products: string[] = []): RowOf<"food_entries">[] {
  const direct = tables.all("food_entries", EATS, [JSON.stringify([...versionIds])]);
  const scanned = products.length ? tables.all("food_entries", SCANNED, [JSON.stringify(products)]) : [];
  const changed = tables
    .all("food_entries", CHANGED)
    .filter(({ portion }) =>
      portion?.changes?.some(
        (change) =>
          "amount" in change &&
          ((change.version && versionIds.has(change.version)) || (change.product && products.includes(change.product))),
      ),
    );
  return [...new Map([...direct, ...scanned, ...changed].map((row) => [row.id, row])).values()];
}
