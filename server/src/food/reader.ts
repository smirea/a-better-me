import { amountNow, isPoured, sameAmount } from "../../../shared/food/carry";
import { foodMath, FoodError, MEASURES, volume, type Amount, type FoodChange, type Portion, type Resolved, type VersionRow } from "../../../shared/food/food";
import { scaled, type Nutrients } from "../../../shared/food/nutrients";
import type { RowOf, Tables } from "../agent/db";
import { lookup } from "./lookup";
import { weight } from "./sizes";

/** What a portion holds, or why it can't be said. */
export type Read = (Resolved & { error?: undefined }) | { error: string };
const known = (read: Read): Resolved | undefined => (read.error === undefined ? read : undefined);

type Source = RowOf<"food_versions">["source"];
const flat = ({ id, foodId, source, contents }: RowOf<"food_versions">): VersionRow & { source?: Source } => ({ id, foodId, source, ...contents });
/** The portion and its changes, each of which may name a version and a package. */
export const refs = (portion: Portion) => [portion, ...(portion.changes ?? [])] as { version?: string; product?: string }[];
/** Whether a package is a `container` to measure in. */
export const weighs = (row: Pick<RowOf<"food_products">, "grams" | "milliliters"> | undefined) => Boolean(row?.grams || row?.milliliters);
/** What was added to a portion, or eaten in place of a part of it, as portions of their own. */
export const added = ({ changes = [] }: Portion): Portion[] =>
  changes.flatMap((change) => ("amount" in change && change.version ? [{ version: change.version, product: change.product, amount: change.amount }] : []));

/**
 * The one way the server adds up what was eaten: it loads every row some portions need in a few queries, however many
 * portions there are, and leaves the calculation to `shared/food/food.ts`.
 */
export function foodReader(tables: Tables) {
  const versions = new Map<string, ReturnType<typeof flat>>();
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
  const keep = (row: RowOf<"food_versions">) => {
    // A row that arrived without its contents says nothing yet.
    if (!row.contents.per) return false;
    versions.set(row.id, flat(row));
    return true;
  };
  /** Every row there is, for what looks at all of them. None is read again. */
  function loadAll() {
    const all = { foods: tables.all("foods"), food_versions: tables.all("food_versions"), food_products: tables.all("food_products") };
    unasked("food", all.foods.map((row) => row.id));
    unasked("version", all.food_versions.map((row) => row.id));
    unasked("product", all.food_products.map((row) => row.id));
    for (const row of all.foods) foods.set(row.id, row);
    for (const row of all.food_versions) keep(row);
    for (const row of all.food_products) products.set(row.id, row);
    return all;
  }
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
        if (!keep(row)) continue;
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
      return size ? `${unit} (${weight(size)})` : unit;
    });
    return all.join(", ");
  }

  /** Every amount in a portion with what it is of: itself, what was added to it, and what was measured of its components. */
  function amounts(portion: Portion): Pick<Portion, "version" | "product" | "amount">[] {
    const lines = versions.get(portion.version)?.components ?? [];
    return [
      portion,
      ...(portion.changes ?? []).flatMap((change) => {
        if (!("amount" in change) || !change.amount.quantity) return [];
        const line = change.version ? undefined : lines.find((one) => one.id === change.id);
        const version = change.version ?? line?.version;
        return version ? [{ version, product: change.product ?? line?.product, amount: change.amount }] : [];
      }),
    ];
  }
  /** Says which amount is wrong and which units would do. Anything else the calculation refuses says it itself. */
  function explain(portion: Portion, error: FoodError): string {
    for (const { version, product, amount } of amounts(portion)) {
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

  /** The food with this id, or the one it became. */
  function home(id: string | undefined, seen: string[] = []): RowOf<"foods"> | undefined {
    if (id) loadFoods([id]);
    const food = foods.get(id ?? "");
    return food?.mergedInto && !seen.includes(food.id) ? (home(food.mergedInto, [...seen, food.id]) ?? food) : food;
  }
  /** The version a food is at, or undefined when it has none: a phone may have pointed it at another food's. */
  function at(food: RowOf<"foods">): string | undefined {
    if (food.versionId) load([food.versionId]);
    const row = versions.get(food.versionId ?? "");
    return row && home(row.foodId)?.id === home(food.id)?.id ? row.id : undefined;
  }

  /** Loads what `now` needs of these portions, in a few reads. */
  function loadNow(portions: (Portion | null)[]) {
    loadPortions(portions);
    const named = portions.flatMap((portion) => (portion ? refs(portion) : []));
    const homes = named.flatMap((ref) => [foodOf(ref.version ?? "")?.id, products.get(ref.product ?? "")?.foodId]);
    loadFoods(homes.flatMap((id) => id ?? []));
    load(homes.flatMap((id) => home(id)?.versionId ?? []));
  }

  /**
   * The portion as a new log of the same thing would be: what a favorite logs, and `lastPortion`. It and what was added
   * to it are at their foods' current versions, from packages of those foods. Where the word for an amount means
   * something else there, it is the weight that was meant. What was added or measured and can't be any more goes alone,
   * and `lost` says why. `FoodBook.again` is the same in Swift, and `again-cases.json` is run by both.
   */
  function now(portion: Portion): { portion: Portion; error?: string; lost?: string } {
    loadNow([portion]);
    const food = home(foodOf(portion.version)?.id);
    const version = food && at(food);
    if (!version) return { portion, error: food ? `${food.name} has no current version` : `No food version ${portion.version}` };
    const { unit } = portion.amount;
    const packageOf = (id: string | undefined, food: string | undefined) => (id && home(products.get(id)?.foodId)?.id === home(food)?.id ? id : undefined);
    const product = packageOf(portion.product, food.id);
    const [old, { components: lines = [] }] = [versions.get(portion.version)!, versions.get(version)!];
    let lost: string | undefined;
    const changes = (portion.changes ?? []).flatMap((change): FoodChange[] => {
      const line = lines.find((one) => one.id === change.id);
      if ("part" in change) return line && change.part !== (line.optional === "extra" ? 0 : 1) ? [change] : [];
      if (!change.version && !line) return [];
      // What it is made with was measured as its line was then, and not as it is now.
      const then = change.version ? { version: change.version, product: undefined } : (old.components?.find((one) => one.id === change.id) ?? line!);
      const was = { version: then.version, product: change.product ?? then.product, amount: change.amount };
      const { portion: eaten, error } = now(was);
      // One whose food has no version now is what was eaten.
      const broken = eaten === was ? read(was).error : error;
      if (broken !== undefined) {
        lost ??= broken;
        return [];
      }
      if (change.version) return [{ id: change.id, version: eaten.version, product: eaten.product, amount: eaten.amount }];
      const package_ = packageOf(change.product && eaten.product, foodOf(line!.version)?.id);
      const same = { version: line!.version, product: package_ ?? line!.product };
      const amount = sameAmount(eaten, known(read(eaten)), (one) => known(read({ ...same, amount: one })), isPoured(versions.get(same.version), products.get(same.product ?? "")));
      if (!amount) lost ??= `${food.name} is made with something else as its "${change.id}" now, which can't be measured by weight`;
      return amount ? [{ id: change.id, product: package_, amount }] : [];
    });
    const next: Portion = { ...portion, version, product, changes: changes.length ? changes : undefined };
    const as = (amount: Amount) => known(read({ ...next, amount }));

    const package_ = products.get(product ?? "");
    const isOther = (unit === "container" && product !== portion.product) || old.foodId !== food.id || old.sizes?.some((size) => size.id === unit);
    const word = amountNow(portion.amount, old, food, package_);
    const isGone = word === portion.amount && !(unit === "container" && weighs(package_)) && food.sizes.some((size) => size.id === unit && size.hidden);
    if (!isOther && !isGone && as(word)) return { portion: { ...next, amount: word }, lost };
    const was = read(portion);
    if (was.error !== undefined) return { portion: next, error: was.error };
    const amount = sameAmount({ amount: word }, was, (one) => (isGone && one.unit === unit ? undefined : as(one)), isPoured(versions.get(version), package_));
    if (amount) return { portion: { ...next, amount }, lost };
    return { portion: next, error: read({ ...next, amount: word }).error ?? `${food.name} is another weight by the ${unit} now, and can't be measured by weight` };
  }

  /** Whether a number or an amount in a version, or in what it is made of, is a guess. The weight of a size says so itself. */
  function isGuessed(version: string, path: string[] = []): boolean {
    const row = versions.get(version);
    if (!row || path.includes(version)) return false;
    return (
      row.source === "estimate" ||
      Boolean(row.estimated?.length) ||
      (row.components ?? []).some((line) => line.estimated || isGuessed(line.version, [...path, version]))
    );
  }

  /** Why a food can't be logged, or undefined when it can, with every extra it offers. */
  function problem(food: RowOf<"foods">): string | undefined {
    const version = at(food);
    if (!version) return "it has no current version";
    const all = numbers(version);
    if ("error" in all) return all.error;
    return versions.get(version)?.components?.map((line) => read(line).error).find((error) => error !== undefined);
  }

  /** A version's numbers per 100 g, 100 mL, or one of any other unit, which is how two foods compare. */
  function numbers(version: string): { per: VersionRow["per"]; nutrients: Nutrients } | { error: string } {
    load([version]);
    const per = versions.get(version)?.per;
    if (!per) return { error: `No food version ${version}` };
    // A phone may have written numbers for ounces, which 100 of would be nonsense.
    const amount = { quantity: per.unit === "g" || per.unit === "mL" ? 100 : 1, unit: per.unit };
    try {
      return { per: amount, nutrients: scaled(math.whole(version), amount.quantity / per.quantity) };
    } catch (error) {
      if (error instanceof FoodError) return { error: error.message };
      throw error;
    }
  }

  return { math, source, versions, foods, products, load, loadAll, loadFoods, loadPortions, foodOf, home, at, amounts, units, shown, read, now, loadNow, isGuessed, problem, numbers };
}
export type FoodReader = ReturnType<typeof foodReader>;

/** The words of these are what their indexes match. */
export const EATS = "json_extract(portion, '$.version') IN (SELECT value FROM json_each(?))";
export const SCANNED = "json_extract(portion, '$.product') IN (SELECT value FROM json_each(?))";
export const VERSIONS_OF = "food_id IN (SELECT value FROM json_each(?))";
export const versionsOf = (tables: Tables, foodIds: Iterable<string>) =>
  tables.exec(`SELECT id, food_id AS foodId FROM food_versions WHERE ${VERSIONS_OF}`, [JSON.stringify([...foodIds])]) as { id: string; foodId: string }[];

/** These foods with everything `carry` needs to bring them up to date. Without any, every food made of others. */
export function kitchen(tables: Tables, foodIds?: Iterable<string>, reader = foodReader(tables)) {
  const foods = new Map<string, RowOf<"foods">>();
  let next = [...(foodIds ?? Object.values(lookup(tables, "made")).map((row) => row.foodId))];
  // What a food is made of, what that is at now, and what it turned out to be, until nothing is new.
  while (next.length) {
    reader.loadFoods(next);
    const found = next.flatMap((id) => reader.foods.get(id) ?? []);
    for (const food of found) foods.set(food.id, food);
    reader.load(found.flatMap((food) => food.versionId ?? []));
    const inside = found.flatMap((food) => reader.versions.get(food.versionId ?? "")?.components ?? []);
    next = [...new Set([...found.map((food) => food.mergedInto), ...inside.map((line) => reader.versions.get(line.version)?.foodId)])].filter(
      (id): id is string => Boolean(id) && !foods.has(id!),
    );
  }
  // `carry` asks whether an id it makes is taken.
  const version = (id: string) => (reader.load([id]), reader.versions.get(id));
  return { foods, source: { ...reader.source, version } };
}

/** The foods whose current version holds one of these versions or packages itself. */
export function recipesWith(tables: Tables, holds: Iterable<string>): { foodId: string; versionId: string }[] {
  const [foods, any] = [lookup(tables, "foods"), new Set(holds)];
  return Object.entries(lookup(tables, "made")).flatMap(([versionId, made]) => {
    const food = foods[made.foodId];
    return food?.versionId === versionId && !food.mergedInto && made.holds.some((id) => any.has(id)) ? [{ foodId: made.foodId, versionId }] : [];
  });
}

/** These foods and every one whose current version is made with any version of them or one of these packages, however deep. */
export function madeWith(tables: Tables, foodIds: Iterable<string>, packages: Iterable<string> = []): Set<string> {
  const all = new Set(foodIds);
  for (let next = [...all], holds = [...packages]; next.length || holds.length; holds = []) {
    const recipes = recipesWith(tables, [...holds, ...versionsOf(tables, next).map((row) => row.id)]);
    next = recipes.flatMap(({ foodId }) => (all.has(foodId) ? [] : [foodId]));
    for (const id of next) all.add(id);
  }
  return all;
}

/** These versions and every version made with one of them or one of these packages, however deep. */
export function holding(tables: Tables, versionIds: Iterable<string>, packages: string[] = []): Set<string> {
  const all = new Set(versionIds);
  if (!all.size && !packages.length) return all;
  const made = Object.entries(lookup(tables, "made"));
  for (let size = -1; size !== all.size; ) {
    size = all.size;
    for (const [id, { holds }] of made) if (holds.some((one) => all.has(one) || packages.includes(one))) all.add(id);
  }
  return all;
}

/** Every entry that eats one of these versions or from one of these packages, itself or as a change to it. */
export function entriesEating(tables: Tables, versionIds: ReadonlySet<string>, packages: string[] = []): RowOf<"food_entries">[] {
  if (!versionIds.size && !packages.length) return [];
  const direct = tables.all("food_entries", EATS, [JSON.stringify([...versionIds])]);
  const scanned = packages.length ? tables.all("food_entries", SCANNED, [JSON.stringify(packages)]) : [];
  const known = new Map([...direct, ...scanned].map((row) => [row.id, row]));
  const added = Object.entries(lookup(tables, "added")).flatMap(([id, names]) =>
    !known.has(id) && names.some((one) => versionIds.has(one) || packages.includes(one)) ? [id] : [],
  );
  return [...known.values(), ...tables.byIds("food_entries", added)];
}
