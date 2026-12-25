import { describe, expect, test } from "bun:test";
import cases from "./cases.json";
import { foodMath, FoodError, type FoodChange, type Portion, type VersionRow, type FoodRow } from "./food";

const by = <T extends { id: string }>(rows: T[]) => new Map(rows.map((row) => [row.id, row]));
const versions = by(cases.versions as VersionRow[]);
const foods = by(cases.foods as FoodRow[]);
const products = by(cases.products);
const math = foodMath({ version: (id) => versions.get(id), food: (id) => foods.get(id), product: (id) => products.get(id) });

function near(actual: Record<string, number>, expected: Record<string, number>) {
  expect(Object.keys(actual).toSorted()).toEqual(Object.keys(expected).toSorted());
  for (const [id, value] of Object.entries(expected)) expect(actual[id]!).toBeCloseTo(value, 6);
}
function nearChanges(actual: FoodChange[] | null | undefined, expected: FoodChange[] | null) {
  expect(actual?.map(({ id, amount }) => [id, amount.unit])).toEqual(expected?.map(({ id, amount }) => [id, amount.unit]));
  expected?.forEach((change, index) => expect(actual![index]!.amount.quantity).toBeCloseTo(change.amount.quantity, 6));
}

type ResolveCase = {
  name: string;
  portion: Portion;
  error?: boolean;
  nutrients?: Record<string, number>;
  grams?: number;
  milliliters?: number;
};

describe("what an amount of a food holds", () => {
  for (const { name, portion, error, nutrients, grams, milliliters } of cases.resolve as ResolveCase[])
    test(name, () => {
      if (error) return expect(() => math.resolve(portion)).toThrow(FoodError);
      const result = math.resolve(portion);
      near(result.nutrients, nutrients!);
      if (grams) expect(result.grams).toBeCloseTo(grams, 6);
      if (milliliters) expect(result.milliliters).toBeCloseTo(milliliters, 6);
    });
});

describe("another amount of the same thing", () => {
  for (const { name, portion, amount, changes } of cases.rescaled)
    test(name, () => nearChanges(math.rescaled(portion as Portion, amount).changes, changes));
});

describe("switching a part keeps the amount as typed", () => {
  for (const { name, portion, id, part, changes } of cases.withPart)
    test(name, () => {
      const next = math.withPart(portion as Portion, id, part);
      expect(next.amount).toEqual(portion.amount);
      nearChanges(next.changes, changes);
    });
});
