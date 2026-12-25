import { expect, test } from "bun:test";
import { pack } from "./release";

test("a release takes no record the server can't use: a food it doesn't know, a barcode of another record, or numbers no food has", () => {
  const nuts = { barcodes: ["00011110000001"], name: "Walnuts", per: { quantity: 28, unit: "g" }, nutrients: { k: 180, p: 4, f: 18, c: 4 }, source: "usda" };
  const packed = (...records: object[]) => pack(records.map((one) => JSON.stringify(one)));
  expect(packed(nuts).barcodes.get("0001")).toEqual([JSON.stringify(nuts)]);
  const other = { ...nuts, barcodes: ["00011110000002"] };
  const wrong = [{ ...other, plain: "usda-1" }, { ...other, parts: [{ name: "salt", closest: "usda-1", grams: 1, counted: true }] }, nuts, { ...other, nutrients: { ...nuts.nutrients, k: 6 } }, { ...other, about: "nuts" }];
  for (const one of wrong) expect(() => packed(nuts, one)).toThrow();
});
