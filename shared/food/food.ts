import type { z } from "zod";
import type { foodAmount, foodChange, foodComponent, foodSize } from "../db/schema";
import { add, filled, netCarbs, scaled, sugarAlcohols, total, type Nutrients } from "./nutrients";

/**
 * What an amount of a food holds: the only place nutrition is calculated on the server. `Core/Nutrition/Model/FoodMath`
 * is the same in Swift, and `cases.json` is run by both. The rules are in `docs/decisions/food-data.md`.
 */
export type Amount = z.output<typeof foodAmount>;
export type FoodSize = z.output<typeof foodSize>;
export type FoodComponent = z.output<typeof foodComponent>;
export type FoodChange = z.output<typeof foodChange>;

export type FoodRow = { id: string; sizes: FoodSize[] };
export type VersionRow = {
  id: string;
  foodId: string;
  per: Amount;
  nutrients?: Nutrients | null;
  components?: FoodComponent[] | null;
  grams?: number | null;
};
export type ProductRow = { id: string; grams?: number | null; milliliters?: number | null };

/** What an entry, a favorite, and a component each say: this much of this version, from this package, with these changes. */
export type Portion = { version: string; product?: string | null; amount: Amount; changes?: FoodChange[] | null };

export type FoodSource = {
  version(id: string): VersionRow | undefined;
  food(id: string): FoodRow | undefined;
  product(id: string): ProductRow | undefined;
};

export type Resolved = { nutrients: Nutrients; grams?: number; milliliters?: number };

/** A reference to a row that isn't there, or an amount in a unit the food can't be measured in. Never a wrong number. */
export class FoodError extends Error {}

type Size = { grams?: number; milliliters?: number };

const WEIGHTS: Record<string, number> = { g: 1, kg: 1000, oz: 28.349523125, lb: 453.59237 };
const VOLUMES: Record<string, number> = {
  mL: 1,
  "fl oz": 29.5735295625,
  tsp: 4.92892159375,
  tbsp: 14.78676478125,
  cup: 236.5882365,
};
/** `cup`, `tbsp-ground`: a volume, and what was done to the food in it, which decides what the volume weighs. */
function volume(unit: string) {
  const [, name, state] = /^(mL|fl oz|tsp|tbsp|cup)(?:-(.+))?$/.exec(unit) ?? [];
  return name ? { milliliters: VOLUMES[name]!, state: state ?? "" } : undefined;
}

/** Grams in one milliliter in this state, from any spoon or cup the food's sizes weigh. */
function density(food: FoodRow, state: string) {
  for (const size of food.sizes) {
    const spoon = volume(size.id);
    if (spoon && spoon.state === state && size.grams) return size.grams / spoon.milliliters;
  }
  return undefined;
}

export function foodMath(source: FoodSource) {
  const totals = new Map<string, Nutrients>();
  const open = new Set<string>();

  function rows(portion: { version: string; product?: string | null }) {
    const version = source.version(portion.version);
    if (!version) throw new FoodError(`No food version ${portion.version}`);
    const food = source.food(version.foodId);
    if (!food) throw new FoodError(`No food ${version.foodId}`);
    return { version, food, product: portion.product ? source.product(portion.product) : undefined };
  }
  type Rows = ReturnType<typeof rows>;

  /** What one `unit` weighs and holds, as far as it is known, or undefined when the food has no such unit. */
  function unitSize(unit: string, { version, food, product }: Rows): Size | undefined {
    const plain = density(food, "");
    const both = ({ grams, milliliters }: { grams?: number | null; milliliters?: number | null }): Size => ({
      grams: grams ?? (milliliters && plain ? milliliters * plain : undefined),
      milliliters: milliliters ?? (grams && plain ? grams / plain : undefined),
    });
    if (unit === "container" && (product?.grams || product?.milliliters)) return both(product);
    if (unit === version.per.unit && version.grams) return both({ grams: version.grams / version.per.quantity });
    const listed = food.sizes.find((size) => size.id === unit);
    if (listed) return both(listed);
    if (WEIGHTS[unit]) return both({ grams: WEIGHTS[unit] });
    const spoon = volume(unit);
    if (!spoon) return unit === version.per.unit ? {} : undefined;
    if (!spoon.state) return both({ milliliters: spoon.milliliters });
    const packed = density(food, spoon.state);
    return packed ? { grams: spoon.milliliters * packed } : undefined;
  }

  const size = (amount: Amount, all: Rows): Size => {
    const one = unitSize(amount.unit, all);
    return { grams: one?.grams && one.grams * amount.quantity, milliliters: one?.milliliters && one.milliliters * amount.quantity };
  };

  /** What one `per` of a version holds. */
  function whole(id: string): Nutrients {
    const known = totals.get(id);
    if (known) return known;
    if (open.has(id)) throw new FoodError(`Food version ${id} contains itself`);
    open.add(id);
    try {
      const version = source.version(id);
      if (!version) throw new FoodError(`No food version ${id}`);
      const parts = total(included(version).map((line) => resolve(line).nutrients));
      const result = version.nutrients ? filled(version.nutrients, parts) : parts;
      totals.set(id, result);
      return result;
    } finally {
      open.delete(id);
    }
  }

  const included = (version: VersionRow) => (version.components ?? []).filter((line) => line.optional !== "extra");

  /** The changed components as eaten. A change to a line the version no longer has says nothing; one that brings its own
   * food always counts. */
  function eaten({ version }: Rows, changes: FoodChange[]): Resolved[] {
    return changes.flatMap((change) => {
      if (change.version) return [resolve({ ...change, version: change.version })];
      const line = version.components?.find((component) => component.id === change.id);
      return line ? [resolve({ ...line, amount: change.amount })] : [];
    });
  }
  /** The components the changes stand in for, as one `per` holds them. */
  function replaced({ version }: Rows, changes: FoodChange[]): Resolved[] {
    const ids = new Set(changes.map((change) => change.id));
    return included(version)
      .filter((line) => ids.has(line.id))
      .map(resolve);
  }
  const sum = (sizes: Size[], key: keyof Size) => sizes.reduce((all, one) => all + (one[key] ?? 0), 0);

  /**
   * How many `per`s were eaten. A count (1 container, 2 servings) is a share of the food as it is made. A weight or a
   * volume is what was on the plate, changes and all, so what changed comes out of it first.
   */
  function count(all: Rows, amount: Amount, changes: FoodChange[]): number {
    const { per } = all.version;
    if (amount.unit === per.unit && !(changes.length && isWeighed(amount.unit))) return amount.quantity / per.quantity;
    const plate = size(amount, all);
    const full = size(per, all);
    const key = plate.grams && full.grams ? "grams" : "milliliters";
    if (!plate[key] || !full[key]) {
      if (!amount.quantity) return 0;
      throw new FoodError(`${all.food.id} can't be measured in ${amount.unit}`);
    }
    if (!changes.length || !isWeighed(amount.unit)) return plate[key] / full[key];
    const rest = full[key] - sum(replaced(all, changes), key);
    const left = plate[key] - sum(eaten(all, changes), key);
    return rest > 1e-9 * full[key] && left > 0 ? left / rest : 0;
  }

  /** What `times` `per`s hold and weigh with these changes. */
  function compose(all: Rows, times: number, changes: FoodChange[]): Resolved {
    const { version } = all;
    const full = size(version.per, all);
    if (!changes.length)
      return {
        nutrients: scaled(whole(version.id), times),
        grams: full.grams && full.grams * times,
        milliliters: full.milliliters && full.milliliters * times,
      };
    const now = eaten(all, changes);
    const was = replaced(all, changes);
    const net = (key: keyof Size) => full[key] && Math.max(0, times * (full[key] - sum(was, key)) + sum(now, key));
    const sizes = { grams: net("grams"), milliliters: net("milliliters") };

    const ids = new Set(changes.map((change) => change.id));
    const kept = total(included(version).filter((line) => !ids.has(line.id)).map((line) => resolve(line).nutrients));
    const parts = add(scaled(kept, times), total(now.map((line) => line.nutrients)));
    if (!version.nutrients) return { nutrients: parts, ...sizes };
    // The version's own numbers cover all of it, so what changed moves them by the difference.
    const before = scaled(add(kept, total(was.map((line) => line.nutrients))), times);
    const own = Object.entries(scaled(version.nutrients, times)).map(([id, value]) => {
      const of = (amounts: Nutrients) => (id === "nc" ? netCarbs(amounts) : id === "sa" ? sugarAlcohols(amounts) : amounts[id]) ?? 0;
      return [id, Math.max(0, value + of(parts) - of(before))];
    });
    return { nutrients: filled(Object.fromEntries(own), parts), ...sizes };
  }

  function resolve(portion: Portion): Resolved {
    const all = rows(portion);
    const changes = portion.changes ?? [];
    const result = compose(all, count(all, portion.amount, changes), changes);
    const typed = size(portion.amount, all);
    return changes.length && !isWeighed(portion.amount.unit) ? result : { ...result, ...defined(typed) };
  }

  const grown = (changes: FoodChange[], factor: number): FoodChange[] =>
    changes.map((change) => ({
      ...change,
      amount: { ...change.amount, quantity: change.amount.quantity * factor },
      ...(change.changes && { changes: grown(change.changes, factor) }),
    }));

  /** The same food at another amount, its changes growing with it: half of a salad with half the dressing keeps half. */
  function rescaled<P extends Portion>(portion: P, amount: Amount): P {
    const changes = portion.changes ?? [];
    if (!changes.length) return { ...portion, amount };
    const all = rows(portion);
    const now = resolve(portion);
    const next = size(amount, all);
    const key = now.grams && next.grams ? "grams" : "milliliters";
    const times = count(all, portion.amount, changes);
    let factor: number;
    if (amount.unit === portion.amount.unit) factor = amount.quantity / portion.amount.quantity;
    else if (isWeighed(amount.unit) && next[key] && now[key]) factor = next[key] / now[key];
    else if (!isWeighed(amount.unit) && times) factor = count(all, amount, []) / times;
    else throw new FoodError(`${all.food.id} can't go from ${portion.amount.unit} to ${amount.unit}`);
    return { ...portion, amount, changes: grown(changes, factor) };
  }

  /**
   * The portion with a component at `part` of what the food is made with: 0 leaves it out, 0.5 is half, 1 is as made,
   * and 1 of an extra adds it. The amount stays as it was typed.
   */
  function withPart<P extends Portion>(portion: P, id: string, part: number): P {
    const all = rows(portion);
    const line = all.version.components?.find((component) => component.id === id);
    if (!line) throw new FoodError(`${all.food.id} has no component ${id}`);
    const changes = portion.changes ?? [];
    const times = count(all, portion.amount, changes);
    const others = changes.filter((change) => change.id !== id);
    const asMade = part === (line.optional === "extra" ? 0 : 1);
    const next = asMade ? others : [...others, { id, amount: { ...line.amount, quantity: line.amount.quantity * part * times } }];
    if (!next.length) return { ...portion, changes: undefined };
    if (!isWeighed(portion.amount.unit)) return { ...portion, changes: next };
    const typed = size(portion.amount, all);
    const made = compose(all, times, next);
    const key = typed.grams && made.grams ? "grams" : "milliliters";
    return { ...portion, changes: grown(next, made[key] ? typed[key]! / made[key] : 1) };
  }

  return { resolve, whole, rescaled, withPart, count: (portion: Portion) => count(rows(portion), portion.amount, portion.changes ?? []) };
}

const isWeighed = (unit: string) => Boolean(WEIGHTS[unit] || volume(unit));
const defined = (size: Size): Size => Object.fromEntries(Object.entries(size).filter(([, value]) => value !== undefined));
