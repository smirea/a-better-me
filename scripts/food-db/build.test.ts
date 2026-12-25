import { expect, test } from "bun:test";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildProducts, CURATION_HEADER, loadCuration, parseCuration, type InternalProduct } from "./build";

function pkg(barcode: string, overrides: Partial<InternalProduct> = {}): InternalProduct {
  return {
    barcodes: [barcode],
    name: "Oat Granola",
    brand: "Acme",
    perUnit: "g",
    nutrients100: { k: 400, p: 10, f: 12, c: 64 },
    macrosRescaled: false,
    serving: { quantity: 40, unit: "g" },
    packages: {},
    ingredients: "Oats, honey",
    source: "usda",
    scans: 1,
    hasImage: true,
    date: "2026-01-01",
    ...overrides,
  };
}

type Row = Partial<Record<"drop" | "numbers" | "same" | "name" | "short" | "brand" | "plain" | "parts" | "seenName" | "seenMacros", string>>;
const curate = (...rows: [string, Row][]) =>
  parseCuration([
    CURATION_HEADER,
    ...rows.map(([bc, r]) =>
      [bc, r.drop ?? "", r.numbers ?? "", r.same ?? "", r.name ?? "", r.short ?? "", r.brand ?? "", r.plain ?? "", r.parts ?? "", r.seenName ?? "", r.seenMacros ?? ""].join("\t"),
    ),
  ].join("\n"));

test("a decision about one package never empties the others of the product", () => {
  const bad = pkg("00011110000001", { scans: 10, date: "2026-06-01", nutrients100: { k: 500, p: 2, f: 50, c: 10 } });
  const good = pkg("00011110000002", { scans: 2, date: "2026-01-01", nutrients100: { k: 400, p: 10, f: 12, c: 64 } });
  const foreign = pkg("00011110000003", { name: "Almond Butter", scans: 8 });
  const local = pkg("00011110000004", { name: "Almond Butter", scans: 2 });

  const { finalRecords } = buildProducts([bad, good, foreign, local], curate(
    ["00011110000001", { numbers: "wrong", seenMacros: "500/2/50/10/?/?" }],
    ["00011110000002", { same: "!00011110000001" }],
    ["00011110000003", { drop: "foreign" }],
    ["00011110000004", { same: "00011110000003" }],
  ));

  const granola = finalRecords.find((r) => r.barcodes.includes("00011110000002"));
  expect(granola?.barcodes).toEqual(["00011110000001", "00011110000002"]);
  expect(granola?.nutrients).toEqual({ k: 160, p: 4, f: 4.8, c: 25.6 });

  const almond = finalRecords.find((r) => r.barcodes.includes("00011110000004"));
  expect(almond?.barcodes).toEqual(["00011110000004"]);
  expect(almond?.nutrients).toEqual({ k: 160, p: 4, f: 4.8, c: 25.6 });
});

test("a whole package's numbers typed as per 100 g are rescaled", () => {
  const bar = pkg("00011110000010", {
    name: "Oat Bar",
    serving: { quantity: 50, unit: "g", text: "1 bar" },
    nutrients100: { k: 200, p: 10, f: 8, c: 22, "269": 6, "307": 150 },
  });
  const pouch = pkg("00011110000011", {
    name: "Lentil Soup",
    serving: { quantity: 200, unit: "g", text: "1 pouch" },
    nutrients100: { k: 300, p: 16, f: 10, c: 36, "269": 8, "307": 400 },
  });

  const { finalRecords } = buildProducts([bar, pouch], curate(
    ["00011110000010", { numbers: "serving", seenMacros: "200/10/8/22/6/150" }],
    ["00011110000011", { numbers: "serving", seenMacros: "300/16/10/36/8/400" }],
  ));

  const outBar = finalRecords.find((r) => r.barcodes[0] === "00011110000010");
  expect(outBar?.per).toEqual({ quantity: 50, unit: "g" });
  expect(outBar?.nutrients).toEqual({ k: 200, p: 10, f: 8, c: 22, "269": 6, "307": 150 });

  const outPouch = finalRecords.find((r) => r.barcodes[0] === "00011110000011");
  expect(outPouch?.per).toEqual({ quantity: 200, unit: "g" });
  expect(outPouch?.nutrients).toEqual({ k: 300, p: 16, f: 10, c: 36, "269": 8, "307": 400 });
});

test("a stale decision isn't applied", () => {
  const refreshed = pkg("00011110000020", {
    name: "Honey Granola",
    serving: { quantity: 40, unit: "g" },
    nutrients100: { k: 400, p: 10, f: 12, c: 64, "269": 12, "307": 150 },
  });
  const specific = pkg("00011110000021", {
    name: "Chocolate Peanut Butter Protein Bar",
    serving: { quantity: 50, unit: "g" },
    nutrients100: { k: 400, p: 30, f: 14, c: 38 },
  });

  const { finalRecords } = buildProducts([refreshed, specific], curate(
    ["00011110000020", { numbers: "wrong", seenMacros: "900/0/100/0/?/?" }],
    ["00011110000021", { name: "Protein Bar", seenName: "Protein Bar 12 Ct" }],
  ));

  expect(finalRecords.find((r) => r.barcodes[0] === "00011110000020")?.nutrients).toEqual({
    k: 160, p: 4, f: 4.8, c: 25.6, "269": 4.8, "307": 60,
  });
  expect(finalRecords.find((r) => r.barcodes[0] === "00011110000021")?.name).toBe("Chocolate Peanut Butter Protein Bar");
});

test("a missing curation file stops the build", () => {
  expect(() => loadCuration(join(tmpdir(), `missing-curation-${crypto.randomUUID()}.tsv`))).toThrow();
});
