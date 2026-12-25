import { density, type FoodSize, type Resolved } from "../../../shared/food/food";
import type { Nutrients } from "../../../shared/food/nutrients";
import type { RowOf } from "../agent/db";
import type { FoodReader } from "./reader";
import { stems } from "./words";

/** What a label prints for an amount, with or without what the row keeps beside it. */
export type Label = Pick<NonNullable<RowOf<"food_products">["label"]>, "per" | "nutrients">;
/** What a label and a food say about one nutrient, at the label's own amount. */
export type Difference = { nutrient: string; label: number; food: number };

/**
 * The numbers every label leads with: energy, protein, fat, saturated fat, carbs, fiber, sugar, and sodium. They decide
 * whether a package is a food. Vitamins, minerals, and the rest don't: they are mistyped most, and two samples of one food
 * differ in them.
 */
const LEADING = ["k", "p", "f", "606", "c", "291", "269", "307"];

/**
 * How far off a US label's number can be by rounding alone (21 CFR 101.9(c)). Zero is printed for a whole step less, and
 * 50 kcal or 140 mg of sodium may be rounded down to there in the wider steps above it.
 */
const slack = (nutrient: string, amount: number) => step(nutrient, amount) / (amount ? 2 : 1);
function step(nutrient: string, amount: number): number {
  switch (nutrient) {
    case "k":
      return amount < 50 ? 5 : 10;
    case "f":
    case "606":
      return amount < 5 ? 0.5 : 1;
    case "307":
      return amount < 140 ? 5 : 10;
    default:
      return 1;
  }
}

/** A serving's weight is rounded too (21 CFR 101.9(b)(7)(ii)), so 590 mg of sodium in "1.5 g" of salt is in 1.45 to 1.55 g. */
const weightSlack = ({ quantity, unit }: Label["per"]) =>
  unit === "serving" ? 0 : (quantity < 2 ? 0.05 : quantity < 5 ? 0.25 : 0.5) / quantity;

/** How many of a version's own amount a label's is, in anything the food can be measured in. */
export function pers(reader: FoodReader, version: string, amount: Label["per"]): number {
  const { per } = reader.versions.get(version)!;
  const [read, full] = [reader.read({ version, amount }), reader.read({ version, amount: per })] as Resolved[];
  return (
    read!.grams && full!.grams ? read!.grams / full!.grams
    : read!.milliliters && full!.milliliters ? read!.milliliters / full!.milliliters
    : amount.quantity / per.quantity
  );
}

/**
 * Where a label disagrees with a food's version by more than rounding explains, on the leading numbers both report. Both
 * numbers may be rounded ones, each at its own serving, so each side brings its slack. A string says why the two
 * can't be compared. `FoodBook.agrees` on the phone is the same rule, and `shared/food/label-cases.json` is run by both.
 */
export function differences(reader: FoodReader, version: string, label: Label): Difference[] | string {
  const read = reader.read({ version, amount: label.per });
  if (read.error !== undefined) return read.error;
  const whole = reader.math.whole(version);
  const scale = pers(reader, version, label.per);
  return LEADING.flatMap((nutrient) => {
    const [printed, food] = [label.nutrients[nutrient], (read.nutrients as Nutrients)[nutrient]];
    if (printed === undefined || food === undefined) return [];
    const own = whole[nutrient]!;
    const allowed = slack(nutrient, printed) + slack(nutrient, own) * scale + food * weightSlack(label.per);
    const off = Math.abs(printed - food);
    // What a label prints as zero, such as 4 mg of sodium, tells no two foods apart, also where the food's own number is
    // for much more and so was hardly rounded.
    return off < slack(nutrient, 0) || off <= allowed + 1e-6 ? [] : [{ nutrient, label: printed, food }];
  });
}

/**
 * How far apart two amounts that count the same can be: by this much, or by a share of the larger. Labels round to a gram, get
 * carbs by subtracting the rest, and one strawberry is sweeter than another, so what matters less may differ by more.
 */
const SAME_COUNT: Record<string, [amount: number, share: number]> = {
  k: [15, 0.1], p: [2.5, 0.1], f: [2.5, 0.1], c: [3, 0.1], "269": [5, 0.25], "291": [4, 0.25], "606": [2, 0.25], "307": [150, 0.3],
};

/** Whether so much of two foods, in one unit, counts the same. What either has no number for says nothing. */
export function countsTheSame(one: Label, other: Label, amount: number): boolean {
  return (
    one.per.unit === other.per.unit &&
    Object.entries(SAME_COUNT).every(([id, [least, share]]) => {
      const [a, b] = [one, other].map(({ per, nutrients }) => (nutrients[id] === undefined ? undefined : (nutrients[id] * amount) / per.quantity));
      return a === undefined || b === undefined || Math.abs(a - b) <= Math.max(least, share * Math.max(a, b)) + 1e-6;
    })
  );
}
/**
 * The amount a package and a plain food are compared at, in what the label is measured in: the label's serving. A label for
 * 100 g or mL doesn't say what that is, and a pinch tells too little, so then it is the food's usual size. In 3 g, mint
 * chocolate is fresh mint, so a label for 100 is never compared in less than 5.
 */
export function comparedAt({ quantity, unit }: Label["per"], sizes: FoodSize[]): number {
  if (unit === "serving") return quantity;
  const weights = sizes.flatMap(({ grams }) => grams ?? []);
  const [first = 100] = weights;
  const scale = unit === "mL" ? (density(sizes, "") ?? 1) : 1;
  if (quantity === 100) return (first < 15 ? Math.max(5, ...weights.filter((grams) => grams <= 100)) : first) / scale;
  return quantity < 15 && quantity * scale < first / 2 ? first / scale : quantity;
}

/**
 * Whether a package with this label can be this food. A plain food is many packages, so one is it as long as a serving counts
 * the same, which is also how our own database says what a package is. Any other food is what its label says, but for rounding.
 */
export function fits(reader: FoodReader, food: Pick<RowOf<"foods">, "kind" | "sizes">, version: string, label: Label): boolean {
  if (!differences(reader, version, label).length) return true;
  const { per } = label;
  const read = food.kind === "plain" ? reader.read({ version, amount: per }) : undefined;
  return read?.error === undefined && read !== undefined && countsTheSame(label, { per, nutrients: read.nutrients }, comparedAt(per, food.sizes));
}

export const MACROS = ["k", "p", "f", "c"];
const near = (a = 0, b = 0, least = 0) => Math.abs(a - b) <= Math.max(least, 0.05 * Math.max(a, b));
/** Within 5% or half a gram (5 kcal) on energy, protein, fat, and carbs. */
export const alike = (a: Nutrients, b: Nutrients) => MACROS.every((id) => near(a[id], b[id], id === "k" ? 5 : 0.5));

/**
 * Why two foods aren't one by their current numbers, or undefined: energy or a macro is off by more than both 5% and what
 * label rounding explains, or nothing says how they compare. One without numbers of its own says nothing either way.
 */
export function apart(reader: FoodReader, one: RowOf<"foods">, other: RowOf<"foods">): string | undefined {
  const [a, b] = [reader.at(one), reader.at(other)];
  if (!a || !b) return undefined;
  const [x, y] = [reader.numbers(a), reader.numbers(b)];
  if ("error" in x || "error" in y || (x.per.unit === y.per.unit && alike(x.nutrients, y.nutrients))) return undefined;
  const against = (version: string, from: string) => {
    const whole = reader.math.whole(from);
    return differences(reader, version, { per: reader.versions.get(from)!.per, nutrients: Object.fromEntries(MACROS.flatMap((id) => (whole[id] === undefined ? [] : [[id, whole[id]]]))) });
  };
  const found = against(b, a);
  // A dish by the serving may say what one weighs, where the other knows no serving.
  const turned = typeof found === "string" ? against(a, b) : [];
  if (typeof turned === "string") return `${found}, and ${turned}`;
  const all = typeof found === "string" ? turned.map((one) => ({ ...one, label: one.food, food: one.label })) : found;
  const said = all.filter((one) => !near(one.label, one.food)).map((each) => `${each.nutrient} is ${tidy(each.label)} in ${one.name} and ${tidy(each.food)} in ${other.name}`);
  return said.length ? said.join(", ") : undefined;
}

/**
 * Whether a label shows that it is of this food: they agree, and another food's label wouldn't. That takes calories and a
 * macro both have, and an amount rounding can't explain. In 1 g of anything, sugar or stevia, calories round to nothing;
 * in 10 g a zero does say that there is little.
 */
export function proves(reader: FoodReader, version: string, label: Label): boolean {
  if (differences(reader, version, label).length) return false;
  const food = reader.math.whole(version);
  const both = Object.entries(label.nutrients).filter(([id]) => food[id] !== undefined);
  const has = (ids: string[]) => both.some(([id]) => ids.includes(id));
  const clear = both.some(([id, amount]) => ["k", "p", "f", "c", "307"].includes(id) && amount >= 4 * slack(id, amount));
  return has(["k"]) && has(["p", "f", "c"]) && (clear || (label.per.unit !== "serving" && label.per.quantity >= 10));
}

/** Words in a product's name that make it no other food. */
const SAME = new Set(["organic", "pure", "large"]);
/** Whether a product goes by one of these names, its brand aside: "Simply Organic Garlic Powder", but not "Sugar Substitute". */
export function isCalled(product: string, brands: (string | null)[], names: string[]): boolean {
  const own = brands.reduce<string>((text, brand) => (brand ? ` ${text} `.replace(` ${stems(brand).join(" ")} `, " ").trim() : text), stems(product).join(" "));
  const plainly = (name: string) => stems(name).filter((word) => !SAME.has(word)).join(" ");
  const said = [product, own].map(plainly);
  return names.some((name) => said.includes(plainly(name)));
}

/** Whether a food says word for word what a label does, so a package of it has none of its own to keep. */
export function printsSame(reader: FoodReader, version: Pick<RowOf<"food_versions">, "id" | "ingredients">, label: NonNullable<RowOf<"food_products">["label"]>) {
  const read = reader.read({ version: version.id, amount: label.per });
  return (
    read.error === undefined &&
    (!label.ingredients || label.ingredients === version.ingredients) &&
    Object.entries(label.nutrients).every(([id, value]) => Math.abs((read.nutrients[id] ?? 0) - value) <= 1e-6 * Math.max(1, value))
  );
}

/** What a gram or a milliliter can hold: a milliliter of syrup weighs 1.4 g, and one of pure alcohol has 5.5 kcal. */
const DENSEST: Record<string, { macros: number; alcohol: number }> = { g: { macros: 1.05, alcohol: 7 }, mL: { macros: 1.5, alcohol: 5.6 } };

/**
 * Why a label's own numbers can't all be right, as in an entry typed wrong, or undefined. Only what no food can be counts,
 * since a food refused here can't be scanned at all. Real labels look wrong in many ways: they rarely print alcohol, and
 * Open Food Facts mixes up its units; carbs without calories (erythritol, allulose, fiber) often have no line of their
 * own; outside the US fiber isn't among the carbs; and little is rounded to zero.
 */
export function contradiction({ per, nutrients }: Label): string | undefined {
  const { k, p = 0, f = 0, c = 0 } = nutrients;
  const amount = `${tidy(per.quantity)} ${per.unit}`;
  const most = DENSEST[per.unit];
  const over = (part: string, whole: string) =>
    nutrients[part]! > nutrients[whole]! + slack(part, nutrients[part]!) + slack(whole, nutrients[whole]!);
  if (over("606", "f")) return "it has more saturated fat than fat";
  if (over("269", "c")) return "it has more sugar than carbs";
  if (most && p + f + c > per.quantity * most.macros + 1.5) return `protein, fat, and carbs weigh more than the ${amount} they are in`;
  if (k === undefined) return undefined;
  if (most && k > per.quantity * 9.5 + 5) return `${tidy(k)} kcal is more than ${amount} of pure fat has`;
  const least = 4 * p + 9 * f + 4 * (nutrients["269"] ?? 0);
  // What isn't protein, fat, or carbs could all be alcohol.
  const high =
    most && [nutrients.p, nutrients.f, nutrients.c].every((one) => one !== undefined)
      ? 4 * p + 9 * f + 4 * c + 4 * (nutrients["291"] ?? 0) + most.alcohol * Math.max(0, per.quantity - p - f - c)
      : Infinity;
  if (k < least * 0.8 - 14 || k > high * 1.05 + 20)
    return `${tidy(k)} kcal doesn't fit ${tidy(p)} g protein, ${tidy(f)} g fat, and ${tidy(c)} g carbs`;
  return undefined;
}

/** The largest share of a part, up to all of it, that a label counting it has room for. */
export const share = (whole: Label["nutrients"], part: Nutrients) =>
  Math.min(1, ...["k", "p", "f", "c", "307"].flatMap((id) => (part[id] && whole[id] !== undefined ? [(whole[id] + slack(id, whole[id])) / part[id]] : [])));

export const listed = (found: Difference[] | string) =>
  typeof found === "string"
    ? found
    : found.map(({ nutrient, label, food }) => `${nutrient} ${tidy(label)} on the label, ${tidy(food)} in the food`).join("; ");
const tidy = (value: number) => Math.round(value * 100) / 100;
