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

test("a search shows both of two that differ in a serving of either", () => {
  const dip = (barcode: string, quantity: number, k: number, more = {}) => JSON.stringify({ barcodes: [barcode], name: "Guacamole", brand: "Acme", per: { quantity, unit: "g" }, nutrients: { k, ...more }, serving: { quantity, unit: "g" }, source: "usda" });
  /** The product each is shown as, when not itself. */
  const shownAs = (...lines: string[]) => pack(lines).unscanned.split("\n").filter(Boolean).map((line) => line.split("\t")[1]);
  expect(shownAs(dip("00011110000001", 30, 30), dip("00011110000002", 90, 135))).toEqual(["", ""]);
  expect(shownAs(dip("00011110000001", 30, 30), dip("00011110000002", 90, 95))).toEqual(["", "00011110000001"]);
  expect(shownAs(dip("00011110000001", 90, 90, { "307": 840 }), dip("00011110000002", 90, 90, { "307": 96 }))).toEqual(["", ""]);
  expect(shownAs(dip("00011110000001", 90, 90, { "307": 840 }), dip("00011110000002", 90, 90, { "307": 560 }))).toEqual(["", "00011110000001"]);
});
