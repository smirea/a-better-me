import { type Nutrients } from "../../../shared/food/nutrients";
import type { RowOf } from "../agent/db";
import type { FoodReader } from "./reader";

export type Label = Pick<NonNullable<RowOf<"food_products">["label"]>, "per" | "nutrients">;
/** What a label and a food say about one nutrient, at the label's own amount. */
export type Difference = { nutrient: string; label: number; food: number };

/** How far off a US label's number can be by rounding alone (21 CFR 101.9(c)). Zero is printed for a whole step less. */
const slack = (nutrient: string, amount: number) => step(nutrient, amount) / (amount ? 2 : 1);
function step(nutrient: string, amount: number): number {
  switch (nutrient) {
    case "k":
      return amount <= 50 ? 5 : 10;
    case "f":
    case "606":
    case "693":
    case "645":
    case "646":
      return amount < 5 ? 0.5 : 1;
    case "601":
      return 5;
    case "307":
    case "306":
      return amount <= 140 ? 5 : 10;
    case "p":
    case "c":
    case "291":
    case "269":
    case "539":
    case "sa":
      return 1;
    // Vitamins and minerals are printed as rounded amounts of a daily value rounded itself, and none for under 2%.
    default:
      return amount ? amount * 0.2 : Infinity;
  }
}

/**
 * Where a label disagrees with a food's version by more than rounding explains, on the nutrients both report. Both
 * numbers may be rounded ones, each at its own serving, so each side brings its slack. A string says why the two
 * can't be compared.
 */
export function differences(reader: FoodReader, version: string, label: Label): Difference[] | string {
  const read = reader.read({ version, amount: label.per });
  if (read.error !== undefined) return read.error;
  const { per } = reader.versions.get(version)!;
  const whole = reader.math.whole(version);
  return Object.entries(label.nutrients).flatMap(([nutrient, printed]) => {
    const food = (read.nutrients as Nutrients)[nutrient];
    if (food === undefined) return [];
    const own = whole[nutrient]!;
    const scale = own ? food / own : per.unit === label.per.unit ? label.per.quantity / per.quantity : 1;
    const allowed = slack(nutrient, printed) + slack(nutrient, own) * scale;
    return Math.abs(printed - food) > allowed + 1e-6 ? [{ nutrient, label: printed, food }] : [];
  });
}

export const listed = (found: Difference[] | string) =>
  typeof found === "string"
    ? found
    : found.map(({ nutrient, label, food }) => `${nutrient} ${tidy(label)} on the label, ${tidy(food)} in the food`).join("; ");
const tidy = (value: number) => Math.round(value * 100) / 100;
