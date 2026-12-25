import { describe, expect, test } from "bun:test";
import cases from "./cases.json";
import { foodMath, FoodError, type FoodChange, type FoodRow, type Portion, type VersionRow } from "./food";

const by = <T extends { id: string }>(rows: T[]) => new Map(rows.map((row) => [row.id, row]));
const versions = by(cases.versions as VersionRow[]);
const foods = by(cases.foods as FoodRow[]);
const products = by(cases.products);
const math = foodMath({ version: (id) => versions.get(id), food: (id) => foods.get(id), product: (id) => products.get(id) });

/** Equal, with every number within 1e-6. */
function near(actual: unknown, expected: unknown) {
  if (typeof expected === "number") return expect(actual as number).toBeCloseTo(expected, 6);
  if (!expected || typeof expected !== "object") return expect(actual ?? null).toEqual(expected ?? null);
  expect(Object.keys(actual as object).toSorted()).toEqual(Object.keys(expected).toSorted());
  for (const [key, value] of Object.entries(expected)) near((actual as Record<string, unknown>)[key], value);
}

type Case = { name: string; portion: Portion; error?: boolean };
/** One test for each case, or that it refuses. */
function run<C extends Case>(all: unknown, act: (one: C) => unknown, check: (actual: never, one: C) => void) {
  for (const one of all as C[])
    test(one.name, () => {
      if (one.error) expect(() => act(one)).toThrow(FoodError);
      else check(act(one) as never, one);
    });
}

describe("what an amount of a food holds", () =>
  run<Case & { nutrients: Record<string, number>; grams?: number; milliliters?: number }>(
    cases.resolve,
    ({ portion }) => math.resolve(portion),
    (actual: ReturnType<typeof math.resolve>, { nutrients, grams, milliliters }) => {
      near(actual.nutrients, nutrients);
      near(actual.grams, grams);
      near(actual.milliliters, milliliters);
    },
  ));

describe("another amount of the same thing", () =>
  run<Case & { amount: Portion["amount"]; changes: FoodChange[] | null }>(
    cases.rescaled,
    ({ portion, amount }) => math.rescaled(portion, amount),
    (actual: Portion, { amount, changes }) => {
      expect(actual.amount).toEqual(amount);
      near(actual.changes, changes);
    },
  ));

describe("switching a part keeps the amount as typed", () =>
  run<Case & { id: string; part: number; changes: FoodChange[] | null }>(
    cases.withPart,
    ({ portion, id, part }) => math.withPart(portion, id, part),
    (actual: Portion, { portion, changes }) => {
      expect(actual.amount).toEqual(portion.amount);
      near(actual.changes, changes);
    },
  ));
