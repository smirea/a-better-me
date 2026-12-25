import { describe, expect, test } from "bun:test";
import file from "../../../shared/food/again-cases.json";
import type { FoodSize, Portion } from "../../../shared/food/food";
import type { Tables } from "../agent/db";
import { foodReader } from "./reader";
import { editedSizes } from "./sizes";

type Rows = Record<string, { id: string }[]>;
const rows: Rows = { foods: file.foods, food_versions: file.versions.map((row) => ({ ...row, contents: row })), food_products: file.products };
const tables = { byIds: (table: string, ids: Iterable<string>) => [...ids].flatMap((id) => rows[table]!.find((row) => row.id === id) ?? []) } as unknown as Tables;

describe("what a portion means now", () => {
  for (const one of file.now as { name: string; portion: Portion; now: Portion | null }[])
    test(one.name, () => {
      const { portion, error } = foodReader(tables).now(one.portion);
      expect(error === undefined ? portion : null).toEqual(one.now);
    });
});

describe("a food's sizes once they are edited", () => {
  for (const one of file.sizes as { name: string; from: FoodSize[]; asked: FoodSize[]; fromNowOn: boolean; sizes: FoodSize[] }[])
    test(one.name, () => expect(editedSizes(one.from, one.asked, one.fromNowOn)).toEqual(one.sizes));
});
