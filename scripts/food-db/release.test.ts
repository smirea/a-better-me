import { expect, test } from "bun:test";
import { newestFirst, obsoleteReleases, pack } from "./release";
import type { Product } from "../../server/src/food/database";

/** Search groups across name spellings, while every barcode keeps its own row. */
function representatives(...products: Omit<Product, "barcodes" | "source">[]) {
  const ids = products.map((_, i) => String(11110000001 + i).padStart(14, "0"));
  const lines = products.map((product, i) => JSON.stringify({ ...product, barcodes: [ids[i]], source: "usda" }));
  const roots = new Map<string, string>();
  for (const { rows } of pack(lines).prefixes.values()) for (const row of rows) {
    const [code, same] = row.split("\t");
    roots.set(code!, same || code!);
  }
  return ids.map((id) => ids.indexOf(roots.get(id)!));
}

test("sub-brand spellings and real duplicates converge without hiding a different strength, product or country", () => {
  const shake = (brand: string, name: string, quantity: number, p: number, k: number) => {
    const per = { quantity, unit: "mL" as const };
    return { name, brand, per, serving: per, nutrients: { p, k } };
  };
  const vanilla = shake("Fairlife", "Core Power Vanilla Protein Shake", 414, 26, 170);
  expect(representatives(vanilla, { ...vanilla, brand: "Core Power", name: "Vanilla Shake" },
    { ...vanilla, brand: "Fair Life Core Power", name: "Vanilla Milkshake" }, { ...vanilla, market: "CA" },
    { ...vanilla, name: "Core Power Vanilla Strawberry" })).toEqual([0, 0, 0, 3, 4]);
  expect(representatives(shake("Muscle Milk", "Pro 33g Protein Shake", 325, 33, 190),
    shake("Muscle Milk", "Pro Protein Shake", 414, 42, 240))).toEqual([0, 1]);
  const rice = { brand: "Ben's Original", name: "Ready Rice Jasmine", per: { quantity: 143, unit: "g" as const }, nutrients: { k: 235 }, like: "usda-168878" };
  expect(representatives(rice, { ...rice, name: "Ready Rice Basmati" })).toEqual([0, 1]);
});

test("two bars in a serving are the same bar, a mini and a different product form stay separate", () => {
  const bar = (quantity: number, count: number) => ({
    brand: "Maker", name: "Cookies & Cream Protein Bar", per: { quantity: 100, unit: "g" as const }, nutrients: { k: 400 },
    serving: { quantity, unit: "g" as const }, size: { unit: "bar", quantity: count },
  });
  expect(representatives(bar(60, 1), bar(120, 2), bar(23, 1), { ...bar(60, 1), name: "Cookies & Cream Protein Cereal" })).toEqual([0, 0, 2, 3]);
});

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
  const shownAs = (...lines: string[]) => pack(lines).prefixes.get("gu")!.rows.map((line) => line.split("\t")[1]);
  expect(shownAs(dip("00011110000001", 30, 30), dip("00011110000002", 90, 135))).toEqual(["", ""]);
  expect(shownAs(dip("00011110000001", 30, 30), dip("00011110000002", 90, 95))).toEqual(["", "00011110000001"]);
  expect(shownAs(dip("00011110000001", 90, 90, { "307": 840 }), dip("00011110000002", 90, 90, { "307": 96 }))).toEqual(["", ""]);
  expect(shownAs(dip("00011110000001", 90, 90, { "307": 840 }), dip("00011110000002", 90, 90, { "307": 560 }))).toEqual(["", "00011110000001"]);
});

test("a search for a brand shows both of its products that differ, also when each counts the same as another brand's", () => {
  const yogurt = (barcode: string, brand: string, k: number, scans: number) => JSON.stringify({ barcodes: [barcode], name: "Greek Yogurt", brand, per: { quantity: 170, unit: "g" }, nutrients: { k }, serving: { quantity: 170, unit: "g" }, source: "usda", scans });
  const shownAs = (...lines: string[]) => pack(lines).prefixes.get("yo")!.rows.map((line) => line.split("\t")[1]);
  const maker = [yogurt("00011110000002", "Maker", 102, 2), yogurt("00011110000003", "Maker", 129, 1)];
  expect(shownAs(...maker)).toEqual(["", ""]);
  expect(shownAs(yogurt("00011110000001", "Other", 116, 3), ...maker)).toEqual(["", "00011110000001", ""]);
});

test("a release keeps valid per-package servings and refuses incomplete or unit-mismatched ones", () => {
  const base = { barcodes: ["00011110000001", "00011110000002"], name: "Cheddar Crackers", per: { quantity: 30, unit: "g" }, nutrients: { k: 140, p: 3, f: 5, c: 20 }, source: "usda" };
  const valid = {
    ...base,
    packages: { "00011110000002": { serving: { quantity: 57, unit: "g", text: "1 pack" }, size: { quantity: 1, unit: "pack" } } },
  };
  expect(pack([JSON.stringify(valid)]).barcodes.get("0002")).toEqual([JSON.stringify(valid)]);
  const invalid = [
    { ...base, packages: { "00011110000002": {} } },
    { ...base, packages: { "00011110000002": { grams: 57, size: { quantity: 1, unit: "pack" } } } },
    { ...base, packages: { "00011110000002": { serving: { quantity: 240, unit: "mL" } } } },
  ];
  for (const one of invalid) expect(() => pack([JSON.stringify(one)])).toThrow();
});

test("the releases kept are the last ones uploaded, not the last ones by name", () => {
  const at = (minute: number) => new Date(Date.UTC(2026, 11, 25, 12, minute));
  const files = { "2026-12-25-ffdc652b": at(1), "2026-12-25-6bf10aed": at(2), "2026-12-24-99999999": at(0) };
  const there = new Map(Object.entries(files).map(([release, when]) => [`food/${release}/names.tsv.gz`, when]));
  there.set("food/2026-12-25-half/barcodes/0000.ndjson.gz", at(3));
  expect(newestFirst(there)).toEqual(["2026-12-25-6bf10aed", "2026-12-25-ffdc652b", "2026-12-24-99999999"]);
});

test("only deployment retires old candidates, leaving the previous pin and pending uploads", () => {
  const files = new Map<string, Date>(["past", "live", "first", "second", "deployed", "next"].map((id, i) =>
    [`food/${id}/index.json.gz`, new Date(i)]));
  files.set("food/partial/barcodes/0000.ndjson.gz", new Date(0));
  expect(obsoleteReleases(files, "deployed", "live")).toEqual(["first", "past"]);
  expect(obsoleteReleases(files, "first", "live")).toEqual([]);
  expect(obsoleteReleases(files, "missing", "live")).toEqual([]);
  expect(obsoleteReleases(files, "deployed", "missing")).toEqual([]);
});
