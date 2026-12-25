import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { foodMath, FoodError, volume, type Amount, type FoodRow, type FoodSource, type Portion, type ProductRow, type Resolved, type VersionRow } from "./food";

/** What `carry` needs of every food: its current version, and where it went. */
export type CurrentFood = { id: string; versionId?: string | null; mergedInto?: string | null; archived?: boolean };
/** `version` takes the place of `replaces` as the food's current one. */
export type Carried = { version: VersionRow; replaces: string };

/**
 * The new versions that bring every food made of others up to its ingredients' current versions and sizes, innermost first.
 * Always new ones: a phone that is offline may have eaten the old one already. `stuck` are the foods it leaves as they
 * are, because they contain themselves or the new version can't be added up (an amount in a unit its ingredient no
 * longer has). The phone runs the same when a food changes (`Core/Nutrition/Model/FoodCarry`), so both must make the
 * same rows: the id follows from the food, the version replaced, and what is in the new one. `carry-cases.json` is run
 * by both.
 */
export function carry(foods: Iterable<CurrentFood>, source: FoodSource): { carried: Carried[]; stuck: string[] } {
  const all = new Map([...foods].map((food) => [food.id, food]));
  const made = new Map<string, VersionRow>();
  const version = (id: string) => made.get(id) ?? source.version(id);
  const math = foodMath({ ...source, version });
  const settled = new Map<string, string>();
  const stuck = new Set<string>();
  const carried: Carried[] = [];

  /** The version this food is at, once everything it is made of is. */
  function current(id: string, path: string[]): string | undefined {
    const food = all.get(id);
    if (path.includes(id)) {
      for (const one of path.slice(path.indexOf(id))) stuck.add(one);
      return undefined;
    }
    if (food?.mergedInto) return current(food.mergedInto, [...path, id]);
    if (!food?.versionId || settled.has(id)) return settled.get(id);
    const old = version(food.versionId);
    // A phone pointed it at another food's version, so it has none to go to.
    if (old && old.foodId !== id) return undefined;
    const components = old?.components?.map((line) => {
      const was = version(line.version);
      const next = was && current(was.foodId, [...path, id]);
      if (!next) return line;
      const product = line.product ? source.product(line.product) : undefined;
      const word = amountNow(line.amount, was, source.food(version(next)?.foodId ?? was.foodId), product);
      if (word !== line.amount) return { ...line, version: next, amount: word };
      if (next === line.version) return line;
      // Sizes of its own came with it from a food merged into this one, whose units may weigh something else.
      const amount = was.sizes ? sameAmount(line, attempt(() => math.resolve(line)), (amount) => attempt(() => math.resolve({ ...line, version: next, amount })), isPoured(version(next), product)) : line.amount;
      if (!amount) stuck.add(id);
      return amount ? { ...line, version: next, amount } : line;
    });
    let now = food.versionId;
    if (old && components?.some((line, index) => line !== old.components![index]) && !stuck.has(id)) {
      const next = { ...old, components };
      // The id may be taken by contents that were corrected since.
      do next.id = carriedId(old.foodId, next.id, components.map((line) => line.version));
      while (version(next.id) && !isDeepStrictEqual(version(next.id), next));
      made.set(next.id, next);
      const extras = components.filter((line) => line.optional === "extra");
      if (attempt(() => [math.whole(next.id), ...extras.map(math.resolve)])) {
        carried.push({ version: next, replaces: old.id });
        now = next.id;
      } else stuck.add(id);
    }
    settled.set(id, now);
    return now;
  }

  for (const food of all.values()) if (!food.archived && !food.mergedInto) current(food.id, []);
  return { carried, stuck: [...stuck].toSorted() };
}

/** Undefined when it can't be added up. */
function attempt<T>(read: () => T): T | undefined {
  try {
    return read();
  } catch (error) {
    if (error instanceof FoodError) return undefined;
    throw error;
  }
}

/**
 * The amount in the size its word means now: the visible one of the same name, once a scoop became another weight from now
 * on. The very same amount when the word still means what it did: also a deleted size, one of the version's `own`, and a
 * package's container. `FoodBook.amountNow` is the phone's.
 */
export function amountNow(amount: Amount, own: Pick<VersionRow, "sizes"> | undefined, food: Pick<FoodRow, "sizes"> | undefined, product?: Pick<ProductRow, "grams" | "milliliters">): Amount {
  const { unit } = amount;
  if (own?.sizes?.some((size) => size.id === unit) || (unit === "container" && (product?.grams || product?.milliliters))) return amount;
  const hidden = food?.sizes.find((size) => size.id === unit && size.hidden);
  const instead = hidden && food!.sizes.find((size) => !size.hidden && size.name === hidden.name);
  return instead ? { ...amount, unit: instead.id } : amount;
}

const near = (a: number, b: number) => Math.abs(a - b) <= 1e-6 * Math.max(a, b);

/**
 * The amount of a portion once it goes on with a version whose units may weigh something else: as it is where that is
 * what it `was`, else that weight, or its volume when it goes on as something `poured`. Undefined when the version, asked
 * with `read`, can't be measured so. `FoodBook.weight(of:as:)` is the phone's.
 */
export function sameAmount({ amount }: Pick<Portion, "amount">, was: Resolved | undefined, read: (amount: Amount) => Resolved | undefined, poured: boolean): Amount | undefined {
  if (!was) return undefined;
  const keys = (["grams", "milliliters"] as const).filter((key) => was[key] !== undefined);
  const now = read(amount);
  const both = keys.filter((key) => now?.[key] !== undefined);
  if (now && both.every((key) => near(was[key]!, now[key]!)) && (both.length || !keys.length)) return amount;
  return (poured ? keys.toReversed() : keys).map((key) => ({ quantity: was[key]!, unit: key === "grams" ? "g" : "mL" })).find(read);
}

/** Whether its label measures it in mL: its numbers are for a volume, or the package says only that of itself. */
export const isPoured = (version: Pick<VersionRow, "per"> | undefined, product?: Pick<ProductRow, "grams" | "milliliters">): boolean =>
  Boolean((version && volume(version.per.unit)) || (product?.milliliters && !product.grams));

/** A lowercase UUID from the SHA-256 of `carry|<food>|<replaced>|<component versions in order>`. */
export const carriedId = (foodId: string, replaced: string, components: string[]) => derivedId("carry", foodId, replaced, ...components);

/** The lowercase UUID that follows from `parts`, for a row two devices would both make. */
export function derivedId(...parts: string[]): string {
  const hash = createHash("sha256").update(parts.join("|")).digest("hex");
  return [hash.slice(0, 8), hash.slice(8, 12), hash.slice(12, 16), hash.slice(16, 20), hash.slice(20, 32)].join("-");
}
