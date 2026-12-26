import type { z } from "zod";
import type { foodAmount, foodChange, foodComponent, foodContents, foodPart, foodPortion, foodSize } from "../db/schema";
import { add, filled, netCarbs, scaled, sugarAlcohols, total, type Nutrients } from "./nutrients";

/**
 * What an amount of a food holds: the only place nutrition is calculated on the server. `Core/Nutrition/Model/FoodMath`
 * is the same in Swift, and `cases.json` is run by both. The rules are in `docs/decisions/food-data.md`.
 */
export type Amount = z.output<typeof foodAmount>;
export type FoodSize = z.output<typeof foodSize>;
export type FoodPart = z.output<typeof foodPart>;
export type FoodChange = z.output<typeof foodChange>;
export type FoodComponent = z.output<typeof foodComponent>;

export type FoodRow = { id: string; sizes: FoodSize[] };
export type VersionRow = { id: string; foodId: string } & z.output<typeof foodContents>;
export type ProductRow = { id: string; grams?: number | null; milliliters?: number | null };

/** What an entry, a favorite, and a component each say. */
export type Portion = z.output<typeof foodPortion>;

export type FoodSource = {
  version(id: string): VersionRow | undefined;
  food(id: string): FoodRow | undefined;
  product(id: string): ProductRow | undefined;
};

type Size = { grams?: number; milliliters?: number };
export type Resolved = { nutrients: Nutrients } & Size;

/** A reference to a row that isn't there, or an amount in a unit the food can't be measured in. Never a wrong number. */
export class FoodError extends Error {}

const WEIGHTS: Record<string, number> = { g: 1, kg: 1000, oz: 28.349523125, lb: 453.59237 };
/** What US nutrition labels mean by them (21 CFR 101.9(b)(5)(viii)), so "1 cup (240 mL)" is one cup. */
const VOLUMES: Record<string, number> = { mL: 1, "fl oz": 30, tsp: 5, tbsp: 15, cup: 240 };
/** What every food that weighs something can be measured in, volumes only once a spoon or cup of it has a weight. */
export const MEASURES = [...Object.keys(WEIGHTS), ...Object.keys(VOLUMES)];
/** `cup`, `tbsp-ground`: a volume, and what was done to the food in it, which decides what the volume weighs. */
export function volume(unit: string) {
  const [, name, state = ""] = /^(mL|fl oz|tsp|tbsp|cup)$/.exec(unit) ?? /^(tsp|tbsp|cup)-(.+)$/.exec(unit) ?? [];
  return name ? { milliliters: VOLUMES[name]!, state } : undefined;
}
/** A weight or a volume, which says what was on the plate. Any other unit is a count of the food as it is made. */
const isWeighed = (unit: string) => Boolean(WEIGHTS[unit] || volume(unit));

/** A size, a package, or a dish that weighs 0 has no weight. A phone may have written one. */
const positive = (weight: number | null | undefined) => (weight && weight > 0 ? weight : undefined);

/** No amount of anything is less than none of it. An agent can't write that, but a phone may have. */
const isBelowZero = (quantity: number) => !(quantity >= 0);

/** Grams in one milliliter in this state, from any spoon or cup the sizes weigh. */
export function density(sizes: FoodSize[], state: string) {
  for (const size of sizes) {
    const spoon = volume(size.id);
    const grams = positive(size.grams);
    if (spoon && spoon.state === state && grams) return grams / spoon.milliliters;
  }
  return undefined;
}

const KEYS = ["grams", "milliliters"] as const;
const times = (size: Size, factor: number): Size => ({
  grams: size.grams === undefined ? undefined : size.grams * factor,
  milliliters: size.milliliters === undefined ? undefined : size.milliliters * factor,
});
/** Nothing of it holds nothing, and says nothing about the nutrients it would have had. */
const NOTHING: Resolved = { nutrients: {}, grams: 0, milliliters: 0 };
const some = (one: Resolved, factor: number): Resolved =>
  factor ? { nutrients: scaled(one.nutrients, factor), ...times(one, factor) } : NOTHING;
/** Unknown as soon as one of them is. */
const sum = (sizes: Size[], key: keyof Size) =>
  sizes.reduce<number | undefined>((all, one) => (all === undefined || one[key] === undefined ? undefined : all + one[key]), 0);

/** A component the changes touch: what `per` holds of it, and instead of that a share of `per`, or what was eaten. */
type Changed = { was?: Resolved } & ({ share: Resolved; eaten?: undefined } | { eaten: Resolved; share?: undefined });

export function foodMath(source: FoodSource) {
  const wholes = new Map<string, Nutrients>();

  function rows({ version: id, product: package_ }: { version: string; product?: string }) {
    const version = source.version(id);
    if (!version) throw new FoodError(`No food version ${id}`);
    if (!(version.per.quantity > 0)) throw new FoodError(`Food version ${id} has numbers for no amount of it`);
    const food = source.food(version.foodId);
    if (!food) throw new FoodError(`No food ${version.foodId}`);
    const product = package_ ? source.product(package_) : undefined;
    if (package_ && !product) throw new FoodError(`No package ${package_}`);
    return { version, food, product };
  }
  type Rows = ReturnType<typeof rows>;

  /** What an amount weighs and what space it takes, as far as it is known, or undefined when the food has no such unit. */
  function measure({ quantity, unit }: Amount, { version, food, product }: Rows): Size | undefined {
    const sizes = [...(version.sizes ?? []), ...food.sizes];
    const plain = density(sizes, "");
    const both = (known: { grams?: number | null; milliliters?: number | null }): Size => {
      const [grams, milliliters] = [positive(known.grams), positive(known.milliliters)];
      return times(
        {
          grams: grams ?? (milliliters && plain ? milliliters * plain : undefined),
          milliliters: milliliters ?? (grams && plain ? grams / plain : undefined),
        },
        quantity,
      );
    };
    if (WEIGHTS[unit]) return both({ grams: WEIGHTS[unit] });
    const spoon = volume(unit);
    if (spoon) {
      if (!spoon.state) return both({ milliliters: spoon.milliliters });
      const packed = density(sizes, spoon.state);
      return packed ? times({ grams: spoon.milliliters * packed, milliliters: spoon.milliliters }, quantity) : undefined;
    }
    if (unit === "container" && product && (positive(product.grams) || positive(product.milliliters))) return both(product);
    const made = positive(version.grams);
    if (unit === version.per.unit && made) return both({ grams: made / version.per.quantity });
    const size = sizes.find((one) => one.id === unit);
    if (size) return both(size);
    return unit === version.per.unit ? {} : undefined;
  }

  const included = (version: VersionRow) => (version.components ?? []).filter((line) => line.optional !== "extra");
  /** `path` is the versions being added up around this one, which it may not contain. */
  const lineOf = (line: FoodComponent, version: VersionRow, path: string[]) => resolve(line, [...path, version.id]);

  /** What one `per` of a version holds. */
  function whole(version: VersionRow, path: string[]): Nutrients {
    const known = wholes.get(version.id);
    if (known) return known;
    if (Object.values(version.nutrients ?? {}).some(isBelowZero)) throw new FoodError(`Food version ${version.id} holds less than none of a nutrient`);
    const parts = total(included(version).map((line) => lineOf(line, version, path).nutrients));
    const result = version.nutrients ? filled(version.nutrients, parts) : parts;
    wholes.set(version.id, result);
    return result;
  }

  /**
   * How much a gram of component weighs once it is in the food: a stew loses water, so 1,000 g of raw chicken is less
   * than that on the plate. When the food's energy comes from its components they are all there is to it, and shrink or
   * swell to its weight. Otherwise some may be missing, and only what would outweigh the food is known to have shrunk.
   */
  function shrinkage({ version }: Rows, full: Size, path: string[]): number | undefined {
    if (!full.grams) return 1;
    const raw = sum(included(version).map((line) => lineOf(line, version, path)), "grams");
    if (version.nutrients?.k !== undefined) return raw && raw > full.grams ? full.grams / raw : 1;
    return raw ? full.grams / raw : undefined;
  }

  function changed(all: Rows, full: Size, changes: FoodChange[], path: string[]): Changed[] {
    const { version } = all;
    const shrunk = shrinkage(all, full, path);
    const cooked = (part: Resolved): Resolved => ({
      nutrients: part.nutrients,
      ...(shrunk ? times(part, shrunk) : {}),
    });
    return changes.flatMap((change): Changed[] => {
      const line = version.components?.find((component) => component.id === change.id);
      const was = line && line.optional !== "extra" ? cooked(lineOf(line, version, path)) : undefined;
      if ("amount" in change && change.version)
        return [{ was, eaten: resolve({ version: change.version, product: change.product, amount: change.amount }, path) }];
      // A change to a line a fix removed says nothing.
      if (!line) return [];
      if ("part" in change) {
        return [{ was, share: some(was ?? cooked(lineOf(line, version, path)), change.part) }];
      }
      const eaten = { ...line, amount: change.amount, product: change.product ?? line.product };
      return [{ was, eaten: change.amount.quantity ? cooked(lineOf(eaten, version, path)) : NOTHING }];
    });
  }

  /**
   * How many `per`s were eaten. A count (1 container, 2 servings) is a share of the food as it is made. A weight or a
   * volume is what was on the plate, changes and all, so what was measured comes out of it first.
   */
  function count(all: Rows, amount: Amount, full: Size, changes: Changed[]): number {
    const { version, food, product } = all;
    const plate = measure(amount, all);
    if (!plate) throw new FoodError(`${food.id} has no ${amount.unit}`);
    const weighed = isWeighed(amount.unit);
    if (amount.unit === version.per.unit && !(weighed && changes.length)) return amount.quantity / version.per.quantity;
    for (const key of KEYS) {
      if (plate[key] === undefined || !full[key]) continue;
      if (!weighed || !changes.length) return plate[key] / full[key];
      const was = sum(changes.flatMap((one) => one.was ?? []), key);
      const share = sum(changes.flatMap((one) => one.share ?? []), key);
      const eaten = sum(changes.flatMap((one) => one.eaten ?? []), key);
      if (was === undefined || share === undefined || eaten === undefined) continue;
      const one = full[key] - was + share;
      const rest = plate[key] - eaten;
      if (rest < -1e-9 * plate[key]) throw new FoodError(`${food.id}: ${amount.quantity} ${amount.unit} is less than what was added to it`);
      if (one > 1e-9 * full[key]) return Math.max(0, rest) / one;
      if (rest <= 1e-9 * plate[key]) return 0;
      throw new FoodError(`${food.id}: nothing is left to make up ${amount.quantity} ${amount.unit}`);
    }
    throw new FoodError(`${food.id}${product ? ` (${product.id})` : ""} can't be measured in ${amount.unit}`);
  }

  function resolve(portion: Portion, path: string[] = []): Resolved {
    const amounts = [portion.amount.quantity, ...(portion.changes ?? []).map((change) => ("part" in change ? change.part : change.amount.quantity))];
    if (amounts.some(isBelowZero)) throw new FoodError(`Less than none of food version ${portion.version}`);
    const all = rows(portion);
    const { version } = all;
    if (path.includes(version.id)) throw new FoodError(`Food version ${version.id} contains itself`);
    const full = measure(version.per, { ...all, product: undefined })!;
    const changes = changed(all, full, portion.changes ?? [], path);
    const made = count(all, portion.amount, full, changes);
    const plate = measure(portion.amount, all)!;
    const holds = scaled(whole(version, path), made);
    if (!changes.length) return finite({ nutrients: holds, ...known(times(full, made)), ...known(plate) }, version);

    const was = changes.flatMap((one) => (one.was ? [some(one.was, made)] : []));
    const now = changes.map((one) => one.eaten ?? some(one.share, made));
    const held = (all: Resolved[]) => total(all.map((one) => one.nutrients));
    const net = (key: keyof Size) => {
      const [before, after] = [sum(was, key), sum(now, key)];
      if (full[key] === undefined || before === undefined || after === undefined) return undefined;
      const [all, left] = [full[key] * made, full[key] * made - before + after];
      // Below zero, the food's own weight and its parts' contradict each other, so nobody knows what is left.
      return left < -1e-9 * all ? undefined : Math.max(0, left);
    };
    const ids = new Set((portion.changes ?? []).map((change) => change.id));
    const kept = total(included(version).filter((line) => !ids.has(line.id)).map((line) => lineOf(line, version, path).nutrients));
    const parts = add(scaled(kept, made), held(now));
    const result = {
      nutrients: version.nutrients ? shifted(scaled(version.nutrients, made), holds, held(was), held(now), parts) : parts,
      ...known({ grams: net("grams"), milliliters: net("milliliters") }),
      ...(isWeighed(portion.amount.unit) ? known(plate) : {}),
    };
    return finite(result, version);
  }

  /**
   * The same food at another amount. What was measured grows with it: half of a pancake with 10 g more oil has 5 g more.
   * Parts are shares, so they stay.
   */
  function rescaled<P extends Portion>(portion: P, amount: Amount): P {
    if (!portion.changes?.some((change) => "amount" in change)) return { ...portion, amount };
    const all = rows(portion);
    const now = resolve(portion);
    const next = measure(amount, all);
    let factor: number | undefined;
    if (amount.unit === portion.amount.unit) factor = amount.quantity / portion.amount.quantity;
    else if (isWeighed(amount.unit)) {
      const key = KEYS.find((one) => next?.[one] && now[one]);
      factor = key && next![key]! / now[key]!;
    } else {
      const full = measure(all.version.per, { ...all, product: undefined })!;
      const made = count(all, portion.amount, full, changed(all, full, portion.changes, []));
      factor = made && count(all, amount, full, []) / made;
    }
    if (!factor || !Number.isFinite(factor)) throw new FoodError(`${all.food.id} can't go from ${portion.amount.unit} to ${amount.unit}`);
    const changes = portion.changes.map((change) =>
      "amount" in change ? { ...change, amount: { ...change.amount, quantity: change.amount.quantity * factor } } : change,
    );
    return { ...portion, amount, changes };
  }

  /**
   * The portion with a component at `part` of what the food is made with: 0 leaves it out, 0.5 is half, 1 of an extra
   * adds it, in place of what it is eaten `instead` of. The amount stays as it was typed.
   */
  function withPart<P extends Portion>(portion: P, id: string, part: number): P {
    const { version, food } = rows(portion);
    const line = version.components?.find((component) => component.id === id);
    if (!line) throw new FoodError(`${food.id} has no component ${id}`);
    const usual = (one: typeof line) => (one.optional === "extra" ? 0 : 1);
    const now = portion.changes?.find((change) => change.id === id);
    const isEaten = !now ? usual(line) > 0 : "part" in now ? now.part > 0 : now.amount.quantity > 0;
    // One that was eaten beside another already only changes its own share.
    const replaced = part > 0 && !isEaten ? version.components!.filter((one) => one.id !== id && (one.instead ?? one.id) === (line.instead ?? id)) : [];
    const set = [...replaced.map((one) => ({ line: one, part: 0 })), { line, part }];
    const others = (portion.changes ?? []).filter((change) => !set.some((one) => one.line.id === change.id));
    const changes = [...others, ...set.filter((one) => one.part !== usual(one.line)).map((one) => ({ id: one.line.id, part: one.part }))];
    return { ...portion, changes: changes.length ? changes : undefined };
  }

  return {
    resolve: (portion: Portion) => resolve(portion),
    whole: (id: string) => whole(rows({ version: id }).version, []),
    rescaled,
    withPart,
  };
}

/** Numbers near the largest there are, or an amount per almost nothing, add up to more than a number can hold. */
function finite(all: Resolved, version: VersionRow): Resolved {
  const { nutrients, ...size } = all;
  if ([...Object.values(nutrients), ...Object.values(size)].every(Number.isFinite)) return all;
  throw new FoodError(`Food version ${version.id} adds up to more than a number can hold`);
}

/** A version's own numbers cover all of it, so what changed moves them by the difference, never below zero. */
function shifted(own: Nutrients, holds: Nutrients, was: Nutrients, now: Nutrients, parts: Nutrients): Nutrients {
  const read = (amounts: Nutrients, id: string) =>
    (id === "nc" ? netCarbs(amounts) : id === "sa" ? sugarAlcohols(amounts) : amounts[id]) ?? 0;
  const moved = { ...own };
  // As in `add`: once a changed part reports one of these, the food's own is written out too.
  for (const id of ["nc", "sa"]) if (moved[id] === undefined && (was[id] ?? now[id]) !== undefined) moved[id] = read(holds, id);
  for (const id of Object.keys(moved)) moved[id] = Math.max(0, moved[id]! + read(now, id) - read(was, id));
  return filled(moved, parts);
}

const known = (size: Size): Size => Object.fromEntries(Object.entries(size).filter(([, value]) => value !== undefined));
