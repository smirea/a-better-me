import { expect, test } from "bun:test";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Product } from "../../server/src/food/database";
import { packageId, PLAIN } from "../../server/src/food/find";
import { isCleanIngredients, isWeighed, normalizeServingQty, resolveUnit } from "./clean";
import { additionalPackages, buildProductLines, completedUPCs, currentNutrition, CURATION_HEADER, emptyForms, loadCuration, menuId, obsoleteCopy, parseCuration, pickPackage, type InternalProduct } from "./build";

function buildProducts(...args: Parameters<typeof buildProductLines>) {
  const { finalRecords, ...stats } = buildProductLines(...args);
  return { ...stats, finalRecords: finalRecords.map(({ json }) => JSON.parse(json) as Product) };
}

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

test("an omitted check digit adds the printed UPC without losing the old code or its package", () => {
  const short = packageId("07203695964"), full = packageId("072036959645");
  const label = { gtin_raw: "07203695964", brand_owner: "Harris-Teeter Inc.", modified_date: "2022-12-08", discontinued_date: "" };
  const owner = { ...label, gtin_raw: "072036420732" };
  const usda = new Map([[short, [label]], [packageId(owner.gtin_raw), [owner]]]);
  const copy = { market: "US" as const, scans: 0, has_image: 0, label_at: "2020-04-23", created_at: "2020-04-23", creator: "org-database-usda" };
  const aliases = completedUPCs(usda, new Map([[short, copy]]), []);
  expect([...aliases]).toEqual([[short, full]]);
  const product = pkg(short, { packages: { [short]: { grams: 340 } } });
  const sibling = packageId("072036959652");
  const [result] = buildProducts([product, pkg(sibling)], [], undefined, aliases).finalRecords;
  expect(result?.barcodes).toEqual([short, full, sibling]);
  expect(result?.packages?.[full]?.grams).toBe(340);
  expect(result?.packages?.[full]).toEqual(result?.packages?.[short]);

  expect(completedUPCs(usda, new Map([[full, copy]]), []).size).toBe(0);
  expect(completedUPCs(usda, new Map([[short, { ...copy, scans: 1 }]]), []).size).toBe(0);
  expect(completedUPCs(usda, new Map(), [{ barcode: full, drop: "notfood" }]).size).toBe(0);
  usda.set(full, [{ ...label, gtin_raw: "072036959645", discontinued_date: "2023-01-01" }]);
  expect(completedUPCs(usda, new Map(), []).size).toBe(0);
});

test("short UPCs with a valid check digit, stale data or ambiguous owner prefixes stay untouched", () => {
  const row = (gtin_raw: string, modified_date = "2024-01-01") =>
    [packageId(gtin_raw), [{ gtin_raw, brand_owner: "Store", modified_date, discontinued_date: "" }]] as const;
  const other = row("072036420732"), short = row("07203695964");
  for (const rows of [[short], [other, row("07203695965")], [short, other, row("007203123451")], [other, row("07203695964", "2020-01-01")]]) {
    expect(completedUPCs(new Map(rows), new Map(), []).size).toBe(0);
  }
});

type Row = Partial<Record<"drop" | "numbers" | "same" | "name" | "short" | "brand" | "plain" | "parts" | "seenName" | "seenMacros" | "portion", string>>;
const curate = (...rows: [string, Row][]) =>
  parseCuration([
    CURATION_HEADER,
    ...rows.map(([bc, r]) =>
      [bc, r.drop ?? "", r.numbers ?? "", r.same ?? "", r.name ?? "", r.short ?? "", r.brand ?? "", r.plain ?? "", r.parts ?? "", r.seenName ?? "", r.seenMacros ?? "", r.portion ?? ""].join("\t"),
    ),
  ].join("\n"));

test("a reviewed brand retains the spelling on the package, including company suffixes", () => {
  const barcode = "00041347006850";
  const { finalRecords } = buildProducts([pkg(barcode, { brand: "Pasta" })], curate([barcode, { brand: "Pasta USA" }]));
  expect(finalRecords[0]?.brand).toBe("Pasta USA");
});

test("a sourced package fills a gap without recreating an imported or rejected barcode", () => {
  const barcode = "00099482549831", sourceUrl = "https://example.org/package";
  const nutrients = { k: 30, f: 0, c: 3, p: 3, "307": 320 };
  const portion = JSON.stringify({ quantity: 113, unit: "g", text: "1 can drained", total: 113, nutrients, sourceUrl });
  const label = { name: "Organic Sliced Mushrooms", brand: "365 by Whole Foods Market", portion, plain: "none" };
  const decisions = curate([barcode, label], ["00099482549832", { ...label, portion: "" }],
    ["00099482549833", { ...label, name: "" }], ["00099482549834", label]);
  const added = additionalPackages(decisions, (bc) => bc.endsWith("34"));
  expect(added.map((p) => p.barcodes)).toEqual([[barcode]]);
  const { finalRecords } = buildProducts(added, decisions);
  expect(finalRecords).toMatchObject([{
    barcodes: [barcode], name: label.name, brand: label.brand, source: "label", sourceUrl, nutrients,
    serving: { quantity: 113, unit: "g", text: "1 can drained" }, packages: { [barcode]: { grams: 113 } },
  }]);
});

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

test("a decision about another product that had the barcode isn't applied", () => {
  const seen = { seenName: "Diet Cola", seenMacros: "0/0/0/0/0/12" };
  const { finalRecords } = buildProducts([pkg("00011110000030"), pkg("00011110000031", { brand: "Other" })], curate(
    ["00011110000030", { drop: "notfood", ...seen }],
    // It had no numbers then, so its name is all there is to go by.
    ["00011110000031", { same: "!00011110000030", seenName: "Diet Cola" }],
  ));
  expect(finalRecords.map((r) => r.barcodes)).toEqual([["00011110000030"], ["00011110000031"]]);
});

test("a package keeps its own decisions when the one it was the same as became another product", () => {
  const bar = pkg("00011110000032", { name: "Granola Bar", nutrients100: { k: 200, p: 5, f: 6, c: 32 }, serving: { quantity: 50, unit: "g" } });
  const { finalRecords } = buildProducts([bar, pkg("00011110000033", { name: "Wheat Crackers" })], curate(
    ["00011110000032", { numbers: "serving", same: "!00011110000033", seenName: "Granola Bar", seenMacros: "200/5/6/32/?/?" }],
    ["00011110000033", { brand: "Acme", seenName: "Oat Granola Bar", seenMacros: "900/0/100/0/?/?" }],
  ));
  expect(finalRecords.find((r) => r.name === "Granola Bar")).toMatchObject({ barcodes: ["00011110000032"], per: { quantity: 50 }, nutrients: { k: 200 } });
});

test("a package that is the same as one that is the same as a third is that one, in any order of the rows", () => {
  const rows: [string, Row][] = [["00011110000040", { same: "!00011110000041" }], ["00011110000041", { same: "!00011110000042" }]];
  for (const order of [rows, rows.toReversed()]) {
    const packages = ["Oat Granola", "Granola", "Crunchy Granola"].map((name, at) => pkg(`0001111000004${at}`, { name, brand: `Acme ${at}` }));
    const { finalRecords } = buildProducts(packages, curate(...order));
    expect(finalRecords.map((r) => r.barcodes)).toEqual([["00011110000040", "00011110000041", "00011110000042"]]);
  }
});

test("a container is as much as the package it is on says, not one it was joined with", () => {
  const yogurt = (barcode: string, grams: number, more: Partial<InternalProduct>) =>
    pkg(barcode, { name: "Plain Yogurt", nutrients100: { k: 60, p: 10, f: 0, c: 4 }, serving: { quantity: grams, unit: "g", text: "1 container" }, containers: { [barcode]: { grams } }, ...more });
  const cup = yogurt("00011110000050", 150, { scans: 9 }), small = yogurt("00011110000051", 100, {});
  const tub = pkg("00011110000052", { name: "Plain Yogurt", nutrients100: cup.nutrients100, serving: { quantity: 170, unit: "g", text: "3/4 cup" }, packages: { "00011110000052": { grams: 907 } } });

  const [joined] = buildProducts([cup, small, tub], curate()).finalRecords;
  expect(joined?.size).toBeUndefined();
  expect(joined?.packages).toEqual({
    "00011110000050": { grams: 150, serving: { quantity: 150, unit: "g", text: "1 container" }, size: { quantity: 1, unit: "container" } },
    "00011110000051": { grams: 100, serving: { quantity: 100, unit: "g", text: "1 container" }, size: { quantity: 1, unit: "container" } },
    "00011110000052": { grams: 907, serving: { quantity: 170, unit: "g", text: "3/4 cup" }, size: { quantity: 0.75, unit: "cup" } },
  });
  expect(buildProducts([cup], curate()).finalRecords[0]?.size).toEqual({ quantity: 1, unit: "container" });
});

test("a multi-barcode product keeps each package's own serving size and count when different", () => {
  const crackers = { name: "Cheddar Crackers", nutrients100: { k: 467, p: 10, f: 17, c: 67 } };
  const bag = pkg("00011110000201", { ...crackers, scans: 10, serving: { quantity: 30, unit: "g", text: "55 Pieces (30g)" }, packages: { "00011110000201": { grams: 187.1 } } });
  const pack = pkg("00011110000202", { ...crackers, scans: 2, serving: { quantity: 57, unit: "g", text: "1 Pack (57g)" }, packages: { "00011110000202": { grams: 56.7 } } });
  const singleOz = pkg("00011110000203", { ...crackers, serving: { quantity: 28, unit: "g", text: "1 oz" } });
  const sparse = pkg("00011110000204", { ...crackers, serving: { quantity: 30, unit: "g", text: "30g" } });
  const wrongUnit = pkg("00011110000205", { ...crackers, perUnit: "mL", serving: { quantity: 30, unit: "mL", text: "1 cup" } });

  const [joined] = buildProducts([bag, pack, singleOz, sparse, wrongUnit], curate()).finalRecords;
  expect(joined?.serving).toEqual({ quantity: 30, unit: "g", text: "55 Pieces (30g)" });
  expect(joined?.size).toEqual({ quantity: 55, unit: "piece" });
  expect(joined?.packages).toEqual({
    "00011110000201": { grams: 187.1 },
    "00011110000202": { grams: 56.7, serving: { quantity: 57, unit: "g", text: "1 Pack (57g)" }, size: { quantity: 1, unit: "pack" } },
    "00011110000203": { serving: { quantity: 28, unit: "g", text: "1 oz" } },
  });

  // Same weight with a different countable unit still overrides the product's count.
  const granola = { name: "Ancient Grain Granola", nutrients100: { k: 433, p: 10, f: 17, c: 60 } };
  const pouch = pkg("00011110000210", { ...granola, scans: 5, serving: { quantity: 30, unit: "g", text: "1/3 cup" } });
  const bar = pkg("00011110000211", { ...granola, serving: { quantity: 30, unit: "g", text: "1 bar" } });
  const [sameWeight] = buildProducts([pouch, bar], curate()).finalRecords;
  expect(sameWeight?.size).toEqual({ quantity: 0.333333, unit: "cup" });
  expect(sameWeight?.packages).toEqual({
    "00011110000211": { serving: { quantity: 30, unit: "g", text: "1 bar" }, size: { quantity: 1, unit: "bar" } },
  });

  // A multipack whose own serving is one container keeps its pack weight beside `size: 1 container`.
  const fourPack = pkg("00011110000220", {
    name: "Plain Yogurt", nutrients100: { k: 60, p: 10, f: 0, c: 4 }, scans: 4,
    serving: { quantity: 150, unit: "g", text: "1 container" }, packages: { "00011110000220": { grams: 600 } },
  });
  const tub = pkg("00011110000221", {
    name: "Plain Yogurt", nutrients100: { k: 60, p: 10, f: 0, c: 4 },
    serving: { quantity: 170, unit: "g", text: "3/4 cup" }, packages: { "00011110000221": { grams: 907 } },
  });
  const [yogurt] = buildProducts([fourPack, tub], curate()).finalRecords;
  expect(yogurt?.size).toBeUndefined();
  expect(yogurt?.packages).toEqual({
    "00011110000220": { grams: 600, serving: { quantity: 150, unit: "g", text: "1 container" }, size: { quantity: 1, unit: "container" } },
    "00011110000221": { grams: 907, serving: { quantity: 170, unit: "g", text: "3/4 cup" }, size: { quantity: 0.75, unit: "cup" } },
  });
});

test("a package is its plain food by the numbers only, in its own serving too", () => {
  const called = (plain: string) => [...PLAIN.values()].find((food) => food.name === plain)!.id;
  const is = (plain: string, more: Partial<InternalProduct>) => {
    const { finalRecords } = buildProducts([pkg("00011110000060", { name: plain, brand: null, source: "open_food_facts", plainCand: called(plain), ...more })], curate());
    return finalRecords[0]!.plain === called(plain);
  };
  expect(is("Pecans", { nutrients100: { k: 691, p: 9, f: 72, c: 14 } })).toBe(true);
  expect(is("Coconut water", { nutrients100: { k: 18, p: 0, f: 0, c: 4 }, perUnit: "mL", serving: { quantity: 240, unit: "mL" } })).toBe(true);
  // Milk chocolate has no cup or spoon, so nothing says what 100 mL of it weigh.
  expect(is("Milk chocolate", { nutrients100: { k: 535, p: 8, f: 30, c: 59 }, perUnit: "mL", serving: { quantity: 30, unit: "mL" } })).toBe(false);
  // Three grams of mint chocolate are hardly more than three of mint, but nobody eats three.
  expect(is("Mint, fresh", { barcodes: ["07310511210007"], nutrients100: { k: 537, p: 4, f: 33, c: 62 }, serving: { quantity: 24, unit: "g" } })).toBe(false);
  const bun = "Hamburger bun", nutrients100 = PLAIN.get(called(bun))!.nutrients;
  expect(is(bun, { nutrients100, serving: { quantity: 62, unit: "g", text: "1 bun" } })).toBe(false);
  expect(is(bun, { nutrients100, serving: { quantity: 90, unit: "g", text: "2 buns" } })).toBe(true);
  // The USDA branded record only has macros. Its 28 g serving still counts as plain almonds.
  expect(is("Almonds", { nutrients100: { p: 21.43, f: 50, c: 21.43 }, serving: { quantity: 28, unit: "g", text: "1/4 cup" } })).toBe(true);
});

test("a serving in mL is a weight when the package says so", () => {
  const weighed = (text: string, quantity: number, name: string) => isWeighed(text, quantity, name, "", "");
  expect([weighed("1/2 cup (127 g)", 127, "Peaches in Juice"), weighed("1/4 cup", 28, "Pecans"), weighed("6 pieces", 30, "Smoked Oysters"), weighed("1 can", 85, "Sardines in Olive Oil")]).toEqual([true, true, true, true]);
  expect([weighed("1 cup", 240, "Milk"), weighed("1 can (355 g)", 355, "Cola"), weighed("1 tbsp", 15, "Olive Oil")]).toEqual([false, false, false]);
});

test("nothing but zeros is a label where such names count nothing, and an empty form elsewhere", () => {
  const zeros = { k: 0, p: 0, f: 0, c: 0 };
  const known = [["Lime Seltzer", 0], ["Diet Cola", 0], ["Red Wine Vinegar", 2], ["Sea Salt", 0], ["Olive Oil", 884], ["Potato Chips", 540], ["Walnut Pieces", 650], ["Red Wine", 85]] as const;
  const others = known.flatMap(([name, k], kind) => Array.from({ length: 30 }, (_, at) => pkg(`0002${kind}${String(at).padStart(9, "0")}`, { name, brand: `Maker ${at}`, nutrients100: { ...zeros, k } })));
  // As in a build, where each is one of those it is judged by.
  const says = (name: string, quantity: number) => {
    const one = pkg("00011110000070", { name, nutrients100: zeros, serving: { quantity, unit: "g" } });
    return !emptyForms([...others, one])(one);
  };
  expect(["Cherry Seltzer", "White Wine Vinegar", "Kosher Salt"].map((name) => says(name, 15))).toEqual([true, true, true]);
  expect([says("Virgin Olive Oil", 14), says("Salt and Vinegar Potato Chips", 28), says("Walnut Halves", 100)]).toEqual([false, false, false]);
});

test("old barcode links only survive when the old labels agree with the current formula, in any order", () => {
  const rows: [string, Row][] = [["00011110000141", { same: "00011110000142" }], ["00011110000142", { same: "00011110000143" }]];
  for (const some of [rows, rows.toReversed()]) {
    const previous = rows.map(([id]) => pkg(id, {
      nameOnly: true, nutrients100: {}, serving: null,
      previous: { ...pkg(id), nutrients100: { k: 399, p: 10, f: 12, c: 64, "307": 470 },
        serving: { quantity: 50, unit: "g", text: "1 bar" }, packages: { [id]: { grams: 300 } } },
    }));
    const { finalRecords } = buildProducts([...previous, pkg("00011110000143")], curate(...some));
    expect(finalRecords).toHaveLength(1);
    expect(finalRecords[0]!.barcodes).toEqual(["00011110000141", "00011110000142", "00011110000143"]);
    expect(finalRecords[0]!.nutrients).toEqual({ k: 160, p: 4, f: 4.8, c: 25.6 });
    expect(finalRecords[0]!.packages?.["00011110000141"]).toMatchObject({ grams: 300, serving: { quantity: 50 } });
    expect(finalRecords[0]!.packages?.["00011110000141"]?.panel).toBeUndefined();
  }
});

test("a stale low-calorie soda cannot inherit a regular formula even through a curated link", () => {
  const old = "00078000020809", regular = "00078000000010";
  const can = { perUnit: "mL" as const, serving: { quantity: 473, unit: "mL" as const } };
  for (const same of [regular, "^" + regular, "!" + regular]) {
    const ten = pkg(old, { ...can, name: "Dr Pepper TEN", nutrients100: { k: 3, p: 0, f: 0, c: 0.7 } });
    const soda = pkg(regular, { ...can, name: "Dr Pepper", nutrients100: { k: 42, p: 0, f: 0, c: 11 } });
    for (const previous of [ten, undefined]) {
      const noLabel = pkg(old, { name: ten.name, nameOnly: true, previous, nutrients100: {}, serving: null });
      const { finalRecords } = buildProducts([noLabel, soda], curate([old, { same }]));
      expect(finalRecords.find((p) => p.barcodes.includes(old))?.nutrients).toBeUndefined();
      expect(finalRecords.find((p) => p.barcodes.includes(regular))?.barcodes).toEqual([regular]);
    }
  }
});

test("what one source leaves empty is taken from the other, each by its own serving", () => {
  const zeros = { k: 0, p: 0, f: 0, c: 0 };
  const many = (name: string, k: number, quantity: number) =>
    Array.from({ length: 30 }, (_, at) => pkg(`0003${quantity === 14 ? 1 : 2}${String(at).padStart(9, "0")}`, { name, brand: `Maker ${at}`, nutrients100: { ...zeros, k, f: k / 9 }, serving: { quantity, unit: "g" } }));
  const by = (nutrients100: InternalProduct["nutrients100"], quantity: number, text?: string): InternalProduct["other"] =>
    ({ nutrients100, perUnit: "g", macrosRescaled: false, serving: { quantity, unit: "g", ...(text && { text }) }, packages: {}, source: "open_food_facts" });
  const both = (barcode: string, k: number, first: number, other: number) =>
    pkg(barcode, { name: "Olive Oil", nutrients100: { ...zeros, k, f: k / 9 }, serving: { quantity: first, unit: "g" }, other: by(zeros, other) });
  const build = (one: InternalProduct, numbers = "") =>
    buildProducts([...many("Olive Oil", 884, 14), ...many("Olive Oil Spray", 0, 0.25), { ...one }], curate([one.barcodes[0]!, { numbers, seenMacros: "884/0/98/0/?/?" }])).finalRecords.find((r) => r.barcodes.includes(one.barcodes[0]!));
  expect(build(both("00011110000090", 884, 14, 0.25), "wrong")).toMatchObject({ serving: { quantity: 0.25 }, nutrients: { k: 0 } });
  expect(build(both("00011110000091", 884, 0.25, 14), "wrong")?.nutrients).toBeUndefined();
  const empty = { ...both("00011110000092", 0, 14, 14), other: by({ ...zeros, k: 884, f: 98 }, 14) };
  expect(build(empty)).toMatchObject({ nutrients: { k: 124 } });
  // Two empty forms of one package are no two that say it counts nothing.
  const twice = { ...both("00011110000093", 0, 14, 14), name: "Roasted Walnut Oil", other: by(zeros, 14) };
  expect(build(twice)?.nutrients).toBeUndefined();
  // Nor is a container what the source says that was wrong.
  const four = { ...empty, serving: { quantity: 600, unit: "g" as const, text: "1 container" }, other: by({ ...zeros, k: 884, f: 98 }, 150, "1 container") };
  expect(build(four)).toMatchObject({ serving: { quantity: 150 }, size: { unit: "container", quantity: 1 } });
  expect(build({ ...four, other: by({ ...zeros, k: 884, f: 98 }, 150) })?.packages).toBeUndefined();
  const [off, usda] = [{ quantity: "454 g", product_quantity: 454, serving_size: "" }, { package_weight: "907 g", household_serving: "" }];
  const weight = (source: InternalProduct["source"], serving: number, text = off.quantity) => pickPackage(source, { ...off, quantity: text }, usda, "g", serving)?.grams;
  expect([weight("open_food_facts", 150), weight("usda", 150), weight("open_food_facts", 28, "30 g")]).toEqual([454, 907, 907]);
  // Open Food Facts' bare product_quantity is derived from the same text. It is not an independent measurement.
  expect(pickPackage("open_food_facts", { ...off, quantity: "454 mL" }, null, "g", 30)).toEqual({ milliliters: 454 });
  expect(pickPackage("usda", null, { package_weight: "10.75 OZ./305 g", household_serving: "1/2 cup" }, "mL", 120)).toEqual({ grams: 305 });
  expect(pickPackage("open_food_facts", { ...off, quantity: "2 oz/454 g" }, null, "g", 30)).toBeUndefined();
  const can = { package_weight: "5 g/oz", household_serving: "1 can, drained" };
  expect(pickPackage("usda", null, can, "g", 113)).toBeUndefined();
  expect(pickPackage("usda", { quantity: "142 g", serving_size: "" }, can, "g", 113)).toEqual({ grams: 142 });
  expect(pickPackage("usda", null, { ...can, package_weight: "12 fl oz" }, "mL", 355)?.milliliters).toBeCloseTo(354.9, 1);
});

test("a package without numbers joins no two that differ, and one of them only when it is nearly all that's seen", () => {
  const yogurt = (barcode: string, k: number | undefined, scans: number) =>
    pkg(barcode, { name: "Greek Yogurt", scans, nutrients100: k ? { k, p: 10, f: (k - 56) / 9, c: 4 } : {}, serving: { quantity: 170, unit: "g" } });
  const [light, whole, unknown] = [yogurt("00011110000100", 60, 1), yogurt("00011110000101", 120, 1), yogurt("00011110000102", undefined, 50)];
  const groups = (...some: InternalProduct[]) => linked([], ...some);
  const linked = (rows: [string, Row][], ...some: InternalProduct[]) => buildProducts(some.map((one) => ({ ...one })), curate(...rows)).finalRecords.map((r) => r.barcodes).toSorted();
  expect(groups(light, whole, unknown)).toEqual([light, whole, unknown].map((one) => one.barcodes));
  // Nor what they have in common.
  for (const nutrients100 of [{ "307": 45 }, { p: 10 }] as InternalProduct["nutrients100"][]) expect(groups(light, whole, { ...unknown, nutrients100 })).toEqual([light, whole, unknown].map((one) => one.barcodes));
  expect(groups(light, unknown)).toEqual([[...light.barcodes, ...unknown.barcodes]]);
  expect(groups(light, { ...whole, scans: 30 }, unknown)).toEqual([light.barcodes, [...whole.barcodes, ...unknown.barcodes]]);
  // A reader who links both to it says no more, unless they are to be one whatever they say.
  const to = (same: string): [string, Row][] => [light, whole].map((one) => [one.barcodes[0]!, { same }]);
  expect(linked(to("00011110000102"), light, whole, { ...unknown, nutrients100: { p: 10 } })).toHaveLength(2);
  expect(linked(to("!00011110000102"), light, whole, { ...unknown, nutrients100: { p: 10 } })).toHaveLength(1);
});

test("every package of a product counts the same as the numbers it has, not as another package of it", () => {
  const yogurt = (barcode: string, serving: number, scans: number, date: string) =>
    pkg(barcode, { name: "Greek Yogurt", scans, date, nutrients100: { k: serving / 1.7, p: 10, f: (serving / 1.7 - 56) / 9, c: 4 }, serving: { quantity: 170, unit: "g" } });
  const low = yogurt("00011110000110", 102, 1, "2026-03-01"), middle = yogurt("00011110000111", 116, 50, "2026-02-01"), high = yogurt("00011110000112", 129, 1, "2026-01-01");
  const one = [[...low.barcodes, ...middle.barcodes], high.barcodes];
  const build = (...rows: [string, Row][]) => buildProducts([low, middle, high].map((one) => ({ ...one })), curate(...rows)).finalRecords.map((r) => r.barcodes).toSorted();
  expect(build()).toEqual(one);
  expect(build([low.barcodes[0]!, { same: middle.barcodes[0] }], [high.barcodes[0]!, { same: middle.barcodes[0] }])).toEqual(one);
  // The one that changed leaves, and not what was linked to it.
  const chain = [yogurt("00011110000113", 175, 1, "2026-01-01"), yogurt("00011110000114", 175, 1, "2026-01-01"), yogurt("00011110000115", 225, 1, "2026-01-01")];
  const [first, second, last] = chain.map((one) => one.barcodes[0]!) as [string, string, string];
  expect(buildProducts(chain, curate([first, { same: second }], [second, { same: last }])).curationCounts.sameContradictions).toBe(1);
  // A tub's serving can differ where a spoon of it doesn't, and salt is what tells two juices apart.
  const apart = (...some: InternalProduct[]) => buildProducts(some, curate()).finalRecords.length;
  const dip = (barcode: string, k: number, quantity: number) => pkg(barcode, { name: "Guacamole", nutrients100: { k }, serving: { quantity, unit: "g" } });
  expect([apart(dip("00011110000116", 100, 30), dip("00011110000117", 150, 90)), apart(dip("00011110000116", 100, 30), dip("00011110000117", 105, 90))]).toEqual([2, 1]);
  // A label's zero is what it says, so it isn't filled in from another once they were compared.
  const zero = [dip("00011110000135", 100, 30), dip("00011110000136", 100, 90), dip("00011110000137", 100, 30)].map((one, at) => ({ ...one, scans: 3 - at, nutrients100: { k: 100, "307": at < 2 ? 0 : 350 } }));
  expect(buildProducts(zero, curate()).finalRecords.find(({ barcodes }) => barcodes.includes("00011110000136"))?.nutrients).toMatchObject({ "307": 0 });
  const tea = (barcode: string, k: number, quantity: number) => pkg(barcode, { name: "Iced Tea", perUnit: "mL", nutrients100: { k, p: 0, f: 0, c: k / 4 }, serving: { quantity, unit: "mL" } });
  expect(apart(tea("00011110000130", 8, 240), tea("00011110000131", 12, 500))).toBe(2);
  // One that doesn't say its sodium doesn't make one of two that differ in it, and is neither.
  const soup = (barcode: string, sodium: Record<string, number>) => pkg(barcode, { name: "Vegetable Soup", nutrients100: { k: 40, p: 1, f: 1, c: 7, ...sodium }, serving: { quantity: 240, unit: "g" } });
  const [salty, plain, silent] = [soup("00011110000132", { "307": 350 }), soup("00011110000133", { "307": 40 }), { ...soup("00011110000134", {}), date: "2026-09-01", scans: 9 }] as [InternalProduct, InternalProduct, InternalProduct];
  expect([apart({ ...salty }, { ...plain }, { ...silent }), apart({ ...salty }, { ...silent })]).toEqual([3, 1]);
  const linkedTo = curate([salty.barcodes[0]!, { same: silent.barcodes[0] }], [plain.barcodes[0]!, { same: silent.barcodes[0] }]);
  expect(buildProducts([salty, plain, silent], linkedTo).curationCounts.sameContradictions).toBe(1);
  const juice = (barcode: string, plainCand: string) => pkg(barcode, { name: "Tomato Juice", plainCand, nutrients100: PLAIN.get(plainCand)!.nutrients, serving: { quantity: 243, unit: "g" } });
  expect(buildProducts([juice("00011110000118", "usda-170458"), juice("00011110000119", "usda-170545")], curate()).finalRecords.map(({ plain }) => plain).toSorted()).toEqual(["usda-170458", "usda-170545"]);
  // Nor is it a plain food that only some of them are: that one has 598 kcal, and counts the same as 640, but not as 690.
  const butter = (at: number, k: number) => pkg(`0001111000012${at}`, { name: "Peanut Butter", date: `2026-02-0${9 - at}`, plainCand: "usda-172470", nutrients100: { k, p: 22, f: 51, c: 22 }, serving: { quantity: 32, unit: "g" } });
  const plainOf = (...kcal: number[]) => buildProducts(kcal.map((k, at) => butter(at, k)), curate()).finalRecords.map(({ barcodes, plain, like }) => ({ packages: barcodes.length, plain, like }));
  expect(plainOf(640, 620)).toEqual([{ packages: 2, plain: "usda-172470", like: undefined }]);
  expect(plainOf(640, 620, 690)).toEqual([{ packages: 2, plain: "usda-172470", like: undefined }, { packages: 1, plain: undefined, like: "usda-172470" }]);
  const bigger = { ...butter(1, 690), scans: 5, serving: { quantity: 64, unit: "g" as const }, ingredients: "Peanuts, sugar" };
  const smaller = { ...butter(0, 640), ingredients: "Peanuts" };
  const split = buildProducts([bigger, smaller], []).finalRecords;
  expect(split.find((food) => food.plain)).toMatchObject({
    serving: { quantity: 32 }, per: { quantity: 32 }, nutrients: { k: 205 }, ingredients: "Peanuts",
  });
  // What was joined with one whatever it says goes where that one goes.
  const alias = curate([butter(2, 690).barcodes[0]!, { same: `!${butter(1, 690).barcodes[0]}` }]);
  expect(buildProducts([butter(0, 640), butter(1, 690), butter(2, 690)], alias).finalRecords.map(({ barcodes, plain }) => [barcodes.length, plain])).toEqual([[2, undefined], [1, "usda-172470"]]);
});

test("a barcode that is another product now isn't what it was, also when nothing but its name is known", () => {
  const { finalRecords } = buildProducts([pkg("00011110000080"), pkg("00011110000081", { name: "Walnut Halves", brand: "Other", nutrients100: {}, ingredients: undefined })], curate(
    ["00011110000081", { same: "!00011110000080", seenName: "Granola Bar", seenMacros: "400/10/12/64/?/?" }],
  ));
  expect(finalRecords.map((r) => r.barcodes)).toEqual([["00011110000080"], ["00011110000081"]]);
  expect(finalRecords[1]!.name).toBe("Walnut Halves");
  expect(finalRecords[1]!.nutrients).toBeUndefined();
});

test("a missing curation file stops the build", () => {
  expect(() => loadCuration(join(tmpdir(), `missing-curation-${crypto.randomUUID()}.tsv`))).toThrow();
});

test("an ingredients list is kept under its English heading, and a French one is not", () => {
  expect(isCleanIngredients("INGREDIENTS: OATS, HONEY, SALT.")).toBe("OATS, HONEY, SALT.");
  expect(isCleanIngredients("Ingrédients : avoine, miel, sel.")).toBeUndefined();
});

test("a restaurant order ID from the menu import is not a package barcode", () => {
  const order = { creator: "openfoodfacts-contributors", created_at: "2025-02-21T19:47:25.000Z", brand: "McDonald's", name: "McDonald's, Coca Cola, Medium" };
  expect(menuId(order)).toBe(true);
  expect(menuId({ ...order, creator: "customer" })).toBe(false);
  expect(menuId({ ...order, created_at: "2025-02-22T00:00:00.000Z" })).toBe(false);
  expect(menuId({ ...order, name: "McChicken Sauce" })).toBe(false);
});

test("a reused barcode cannot take the old USDA copy's identity or package size", () => {
  const bread = { name: "Multigrain sandwich flats", generic_name: "", creator: "org-database-usda", scans: 0, has_image: 0, created_at: "2020-04-23", label_at: "2020-04-23" };
  const cheese = "YELLOW AMERICAN PASTEURIZED PROCESS CHEESE";
  expect(obsoleteCopy(bread, cheese, "2022-12-08")).toBe(true);
  expect(obsoleteCopy(bread, cheese, "2019-08-22")).toBe(false);
  expect(obsoleteCopy(bread, "MULTIGRAIN FLATS", "2022-12-08")).toBe(false);
  expect(obsoleteCopy({ ...bread, has_image: 1 }, cheese, "2022-12-08")).toBe(false);
  expect(obsoleteCopy({ ...bread, label_at: "2025-01-01" }, cheese, "2022-12-08")).toBe(false);
});

test("a recent metadata edit cannot give an old US panel, or a copy of it, fresh numbers", () => {
  const old = { source: "usda" as const, date: "2020-04-01", name: "Oat Granola", perUnit: "g" as const, servingQty: 40, nutrients: { k: 400, p: 10, f: 12, c: 64, "307": 90 }, ingredients: "" };
  const copy = { ...old, source: "off" as const, date: "2025-01-01", isStaleUsdaCopy: true };
  expect(currentNutrition(copy, [old], false).nutrients).toEqual({});
  expect(currentNutrition(null, [old], true).nutrients.k).toBe(400);
  const current = { ...copy, nutrients: { k: 390, p: 10, f: 12, c: 62 }, isStaleUsdaCopy: false };
  expect(currentNutrition(current, [old], false).nutrients).toEqual(current.nutrients);
  expect(currentNutrition({ ...current, date: "2020-01-01" }, [{ ...old, date: "2026-01-01" }], false).primarySource).toBe("usda");
});

test("a barcode without a current label cannot inherit numbers from a similarly named product", () => {
  const old = pkg("00011110000007", { scans: 0, hasImage: false, nameOnly: true, nutrients100: {}, ingredients: undefined });
  const { finalRecords } = buildProducts([old, pkg("00011110000008")], []);
  expect(finalRecords).toHaveLength(2);
  expect(finalRecords.find((p) => p.barcodes[0] === old.barcodes[0])?.nutrients).toBeUndefined();
});

function archived(previous: InternalProduct, name = previous.name) {
  return pkg(previous.barcodes[0]!, {
    name, brand: previous.brand, scans: 0, hasImage: false, nameOnly: true, nutrients100: {}, ingredients: undefined, serving: null, previous,
  });
}

test("an old label can confirm a current product without contributing any nutrition", () => {
  const id = "00011110000007", current = "00011110000008";
  const old = (numbers: InternalProduct["nutrients100"], name = "Oat Granola") =>
    archived(pkg(id, { nutrients100: numbers }), name);
  const previous = { k: 399, p: 10, f: 12, c: 64, "307": 300 };
  const find = (p: InternalProduct, ...others: InternalProduct[]) =>
    buildProducts([p, ...others], []).finalRecords.find((food) => food.barcodes.includes(id))!;
  const matched = find(old(previous), pkg(current));
  expect(matched.barcodes).toEqual([id, current]);
  expect(matched.nutrients).toEqual({ k: 160, p: 4, f: 4.8, c: 25.6 });
  expect(matched.packages?.[id]?.panel).toBeUndefined();
  for (const prior of [old({ k: 400 }), old({ ...previous, f: 1 }), old(previous, "Organic Oat Granola")]) {
    expect(find(prior, pkg(current)).nutrients).toBeUndefined();
  }
  expect(find(old(previous), pkg(current, { nutrients100: { k: 400 } })).nutrients).toBeUndefined();
  expect(find(old(previous)).nutrients).toBeUndefined();
  const formula = (code: string, k: number) => pkg(code, { nutrients100: { ...previous, k } });
  expect(find(old(previous), formula(current, 370), formula("00011110000010", 430)).nutrients).toBeUndefined();
  const wrong = buildProducts([old(previous), pkg(current)], curate([id, { numbers: "wrong", seenMacros: "399/10/12/64/?/300" }]));
  expect(wrong.finalRecords.find((p) => p.barcodes.includes(id))?.nutrients).toBeUndefined();
});

test("a matching old package keeps its own serving and cannot choose the current spelling or serving", () => {
  const previous = (id: string) => archived(pkg(id, { brand: "ACME", serving: { quantity: 30, unit: "g", text: "1 pouch" } }));
  const old = "00011110000007", current = pkg("00011110000009", { serving: { quantity: 45, unit: "g" } });
  const { finalRecords } = buildProducts([previous(old), previous("00011110000008"), current], []);
  expect(finalRecords).toHaveLength(1);
  expect(finalRecords[0]).toMatchObject({ brand: "Acme", serving: { quantity: 45 }, per: { quantity: 45 }, nutrients: { k: 180 } });
  expect(finalRecords[0]?.packages?.[old]?.serving?.quantity).toBe(30);
});

test("a reviewed old package cannot choose the food for a current one with the same name", () => {
  const old = "00011110000008", current = "00011110000009", name = "Cut Green Beans";
  const canned = PLAIN.get("usda-169142")!;
  const match = (nutrients100: InternalProduct["nutrients100"]) => {
    const previous = pkg(old, { name, nutrients100, ingredients: "Green beans, water, salt" });
    const { finalRecords } = buildProducts([
      archived(previous),
      pkg(current, { name, nutrients100: {}, ingredients: "Frozen green beans" }),
    ], curate([old, { plain: canned.id, seenName: name }]));
    expect(finalRecords.find((f) => f.barcodes.includes(current))?.plain).toBeUndefined();
    return finalRecords.find((f) => f.barcodes.includes(old))!;
  };
  const hit = match(canned.nutrients);
  expect(hit.plain).toBe(canned.id);
  expect(hit.nutrients).toBeUndefined();
  expect(match({ ...canned.nutrients, k: 400 }).plain).toBeUndefined();
});

test("nearby numbers cannot override a reviewed distinction between whole and part-skim mozzarella", () => {
  const id = "00085239011065", name = "Mozzarella Cheese", serving = { quantity: 28, unit: "g" as const };
  const previous = pkg(id, { name, serving, nutrients100: { k: 286, p: 25, f: 21.43, c: 7.14, "269": 3.57, "307": 679 } });
  const current = pkg("00085239116791", { name, serving, nutrients100: { k: 321, p: 21.43, f: 25, c: 3.57, "269": 0, "307": 607 } });
  const { finalRecords } = buildProducts([
    archived(previous),
    current,
  ], curate([id, { plain: "usda-171244" }], [current.barcodes[0]!, { plain: "usda-170845" }]));
  expect(finalRecords.find((f) => f.barcodes.includes(id))?.plain).toBe("usda-171244");
  expect(finalRecords.find((f) => f.barcodes.includes(current.barcodes[0]!))?.plain).toBe("usda-170845");
});

test("an unambiguous old label can confirm a plain food but cannot supply a number", () => {
  const id = "00011110000009", oats = PLAIN.get("usda-173904")!;
  const previous = pkg(id, { nutrients100: { ...oats.nutrients }, ingredients: "Rolled oats" });
  const find = (old: InternalProduct) => buildProducts([archived(old, oats.name)], []).finalRecords[0]!;
  const hit = find(previous);
  expect(hit.plain).toBe(oats.id);
  expect(hit.nutrients).toBeUndefined();
  expect(hit.ingredients).toBeUndefined();
  expect(find({ ...previous, ingredients: "Oats, honey" }).plain).toBeUndefined();
  expect(find({ ...previous, nutrients100: { k: 380 } }).plain).toBeUndefined();
  expect(find({ ...previous, nutrients100: { ...oats.nutrients, c: 1 } }).plain).toBeUndefined();
});

test("Canadian and Mexican formulas keep their labels apart from the US package, even for close values", () => {
  const us = pkg("00011110000011");
  const ca = pkg("00011110000012", { market: "CA", nutrients100: { ...us.nutrients100, k: 410 } });
  const mx = pkg("00011110000013", { market: "MX", nutrients100: { ...us.nutrients100, k: 395 } });
  const links = curate([mx.barcodes[0]!, { same: us.barcodes[0] }], [ca.barcodes[0]!, { same: "!" + us.barcodes[0]! }]);
  const { finalRecords } = buildProducts([us, mx, ca], links);
  expect(finalRecords.map((p) => [p.market, p.nutrients?.k])).toEqual([[undefined, 160], ["CA", 164], ["MX", 158]]);
});

test("a detail that exceeds the total stays unknown without losing the rest of a useful label", () => {
  const sample = pkg("00011110000021");
  sample.nutrients100["269"] = 8;
  sample.nutrients100["539"] = 20;
  const [food] = buildProducts([sample], []).finalRecords;
  expect(food?.nutrients?.k).toBe(160);
  expect(food?.nutrients?.["269"]).toBe(3.2);
  expect(food?.nutrients?.["539"]).toBeUndefined();
});

test("a bowl with milk cannot be weighed as dry cereal", () => {
  const portion = "3/4 cup with 1/2 cup skim milk";
  expect(normalizeServingQty(150, portion, "Blueberry Cheerios Cereal", 407)).toBeNull();
  expect(normalizeServingQty(150, portion, "Prepared Cereal", 110)).toBe(150);
  expect(normalizeServingQty(27, "3/4 cup (27 g)", "Blueberry Cheerios Cereal", 407)).toBe(27);
});

test("the volume unit in an Open Food Facts panel survives a missing household measure", () => {
  const unit = resolveUnit({ source: "off", rawUnit: "mL", serv: 30, servText: "", name: "Maple", brand: "", cats: "", nutrients: { k: 180 } });
  expect(unit).toBe("mL");
});

test("a rejected label cannot lend a serving, container or extra nutrients to its replacement", () => {
  const barcode = "00011110000351";
  const good = () => pkg(barcode, { serving: { quantity: 28, unit: "g", text: "1 bar" } });
  for (const decision of [{ same: "!" + barcode }, { numbers: "wrong", same: "^" + barcode }]) {
    const bad = pkg("00011110000352", {
      serving: { quantity: 340, unit: "g", text: "1 container" },
      nutrients100: { k: 50, p: 1, f: 1, c: 9, "307": 231 },
      packages: { "00011110000352": { grams: 680 } },
    });
    const { finalRecords } = buildProducts([good(), bad], curate(["00011110000352", decision]));
    expect(finalRecords).toHaveLength(1);
    expect(finalRecords[0]?.serving?.quantity).toBe(28);
    expect(finalRecords[0]?.packages?.["00011110000352"]).toEqual({ grams: 680 });
    expect(finalRecords[0]?.nutrients?.["307"]).toBeUndefined();
  }
});

test("a bare per-100 reference amount does not override another package's printed serving", () => {
  const [granola] = buildProducts([
    pkg("00011110000361", { scans: 100, serving: { quantity: 100, unit: "g", text: "1 serving (100 g)" } }),
    pkg("00011110000362", { scans: 5, serving: { quantity: 40, unit: "g", text: "1/3 cup" } }),
    pkg("00011110000363", { serving: { quantity: 100, unit: "g", text: "1 pouch (100 g)" } }),
  ], curate()).finalRecords;
  expect(granola?.serving?.quantity).toBe(40);
  expect(granola?.packages).toEqual({
    "00011110000363": { serving: { quantity: 100, unit: "g", text: "1 pouch (100 g)" }, size: { quantity: 1, unit: "pouch" } },
  });
});

test("a copy of a rejected panel is not an independent replacement", () => {
  const id = "00683639921610";
  const biscotti = (k: number) => pkg(id, {
    name: "Classic Biscotti", serving: { quantity: 28, unit: "g" },
    nutrients100: { k: 143, p: 14.29, f: 0, c: 82.14, "269": 25, "307": 36 },
    other: {
      source: "open_food_facts", perUnit: "g", macrosRescaled: false, serving: { quantity: 28, unit: "g" }, packages: {},
      nutrients100: { k, p: 14.286, f: 0, c: 82.143 },
    },
  });
  const decide = (k: number) => buildProducts([biscotti(k)], curate([id, { numbers: "wrong", seenMacros: "143/14.29/0/82.14/25/36" }])).finalRecords[0];
  expect(decide(142.857)?.nutrients).toBeUndefined();
  expect(decide(386)?.nutrients?.k).toBe(108);
});

test("a checked portion and pack total belong to that barcode, and expire with a changed label", () => {
  const can = "00011110000371", six = "00011110000372";
  const make = (id: string, ml: number, k: number) => pkg(id, {
    name: "Cola", brand: "Soda", perUnit: "mL", serving: { quantity: ml, unit: "mL", text: "1 can" },
    nutrients100: { k, c: k / 4, f: 0, p: 0 },
  });
  const portion = JSON.stringify({ quantity: 222, unit: "mL", text: "1 can", total: 1330, sourceUrl: "https://example.org/label" });
  const decision = curate([six, { same: "^" + can, numbers: "wrong", seenMacros: "7/0/0/1.75/?/?", portion }]);
  const [joined] = buildProducts([make(can, 355, 42), make(six, 1350, 7)], decision).finalRecords;
  expect(joined?.serving?.quantity).toBe(355);
  expect(joined?.packages?.[six]).toEqual({ milliliters: 1330, serving: { quantity: 222, unit: "mL", text: "1 can" }, size: { quantity: 1, unit: "can" } });
  const [changed] = buildProducts([make(six, 250, 42)], decision).finalRecords;
  expect(changed?.serving?.quantity).toBe(250);
  expect(changed?.packages).toBeUndefined();
  for (const bad of ["{", '{"quantity":0,"unit":"g"}', '{"quantity":22,"unit":"oz"}']) {
    expect(() => curate([can, { portion: bad }])).toThrow("portion");
  }
  const previous = CURATION_HEADER.split("\t").slice(0, 11).join("\t");
  expect(parseCuration([previous, can + "\t".repeat(10)].join("\n"))).toEqual([{ barcode: can }]);
});

test("a label can reject another product's ingredients while a sibling keeps its own list", () => {
  const code = "00011110000380", other = "00011110000381";
  const portion = JSON.stringify({ quantity: 40, unit: "g", nutrients: { k: 160, p: 4, f: 4.8, c: 25.6 }, ingredients: null, sourceUrl: "https://example.org/bar" });
  const { finalRecords } = buildProducts([pkg(code, { ingredients: "Milk, yogurt cultures" }), pkg(other)], curate([code, { portion }]));
  expect(finalRecords).toHaveLength(1);
  const [bar] = finalRecords;
  expect(bar!.ingredients).toBeUndefined();
  expect(bar!.packages?.[code]?.ingredients).toBeUndefined();
  expect(bar!.packages?.[other]?.ingredients).toBe("Oats, honey");
});

test("two packages can share a product and retain exactly what each serving prints", () => {
  const bottle = "00011110000381", can = "00011110000382";
  const soda = (id: string, scans: number) => pkg(id, {
    name: "Lemon Lime Soda", brand: "Soda", perUnit: "mL", serving: { quantity: 360, unit: "mL" }, scans,
    nutrients100: { k: 42, c: 10.83, f: 0, p: 0 },
  });
  const panel = { nutrients: { k: 150, c: 39, p: 0, f: 0, "307": 35 }, sourceUrl: "https://example.org/can", ingredients: "Water, cane sugar, lemon juice" };
  const portion = JSON.stringify({ quantity: 355, unit: "mL", text: "1 can", ...panel });
  const [joined] = buildProducts([soda(bottle, 5), soda(can, 1)], curate([can, { same: "^" + bottle, portion }])).finalRecords;
  expect(joined?.barcodes).toEqual([bottle, can]);
  const { ingredients, ...amounts } = panel;
  expect(joined?.packages?.[can]).toMatchObject({ ingredients, panel: { ...amounts, source: "label" } });
  const [single] = buildProducts([soda(can, 1)], curate([can, { portion }])).finalRecords;
  expect(single).toMatchObject(panel);
  expect(() => curate([can, { portion: portion.replace('"c":39', '"c":990') }])).toThrow("protein, fat, and carbs weigh more than the 355 mL");
});

test("similar amounts by weight and volume do not replace each other's labels", () => {
  const fluid = "00041500805023", weighed = "00041500930992";
  const sauce = (code: string) => pkg(code, {
    name: "Original Cayenne Pepper Sauce", brand: "Frank's RedHot", serving: { quantity: 5, unit: "g" },
    nutrients100: { k: 25, p: 2.6, c: 1.8, f: 0.6, "291": 1.5, "307": 3300 },
  });
  const nutrients = { k: 0, p: 0, f: 0, c: 0, "307": 190 };
  const portion = JSON.stringify({ quantity: 5, unit: "mL", text: "1 tsp", nutrients, sourceUrl: "https://example.org/sauce" });
  const { finalRecords } = buildProducts([sauce(fluid), sauce(weighed)], curate([fluid, { portion, same: "^" + weighed }]));
  expect(finalRecords).toHaveLength(1);
  expect(finalRecords[0]).toMatchObject({
    barcodes: [fluid, weighed], per: { quantity: 5, unit: "g" }, nutrients: { "307": 165 },
    packages: { [fluid]: { serving: { quantity: 5, unit: "mL" }, panel: { source: "label", nutrients } } },
  });
  const usual = buildProducts([sauce(fluid), sauce(weighed)], curate([fluid, { portion }], [weighed, { same: fluid }])).finalRecords;
  expect(usual).toHaveLength(1);
  expect(usual[0]).toMatchObject({
    per: { quantity: 5, unit: "mL" }, source: "label", nutrients,
    packages: { [weighed]: { serving: { quantity: 5, unit: "g" }, panel: { nutrients: { "307": 165 } } } },
  });
});

test("a verified can still identifies a scan after removing its only unsubstantiated calorie count", () => {
  const code = "00896221002585";
  const can = pkg(code, {
    name: "Perroquet IPA", brand: "Trou du Diable", scans: 0, ingredients: undefined,
    perUnit: "mL", serving: { quantity: 473, unit: "mL" }, nutrients100: { k: 19.0275 },
  });
  const portion = JSON.stringify({ quantity: 473, unit: "mL", total: 473, market: "CA", sourceUrl: "https://example.org/can" });
  const { finalRecords } = buildProducts([can], curate([code, { numbers: "wrong", portion }]));
  expect(finalRecords).toMatchObject([{ barcodes: [code], market: "CA", serving: { quantity: 473, unit: "mL" } }]);
  expect(finalRecords[0]?.nutrients).toBeUndefined();
});

test("a prior forced link cannot silently erase a reviewed label", () => {
  const box = "00011110000301", pack = "00011110000302";
  const portion = JSON.stringify({ quantity: 25, unit: "g", nutrients: { k: 75, p: 3, c: 12, f: 1.5 }, sourceUrl: "https://example.org/pack" });
  expect(() => buildProducts([pkg(box), pkg(pack)], curate([pack, { portion, same: "!" + box }]))).toThrow("lost its reviewed serving or panel");
});

test("a tub of yogurt missing nutrition cannot inherit a yogurt drink's panel", () => {
  const tub = pkg("00840290700132", {
    name: "Whole Milk Vanilla Yogurt", nutrients100: {}, serving: { quantity: 170, unit: "g" },
    packages: { "00840290700132": { grams: 680 } }, scans: 4,
  });
  const drink = pkg("00898248001695", {
    name: "Vanilla Whole Milk Yogurt Drink", nutrients100: { k: 62.5, p: 3.75, f: 1.67, c: 8.75 },
    perUnit: "mL", serving: { quantity: 240, unit: "mL" }, scans: 5,
  });
  const { finalRecords } = buildProducts([tub, drink], curate());
  expect(finalRecords.map((p) => [p.barcodes, p.per.unit, p.nutrients?.k])).toEqual([
    [drink.barcodes, "mL", 150], [tub.barcodes, "g", undefined],
  ]);
});

test("joined packages keep their own reported label and ingredients, including a package without a list", () => {
  const [first, next, unknown] = ["00011110000391", "00011110000392", "00011110000393"] as const;
  const { finalRecords } = buildProducts([
    pkg(first, { scans: 9, ingredients: "Oats, honey" }),
    pkg(next, { source: "open_food_facts", serving: { quantity: 50, unit: "g", text: "1 bar" },
      nutrients100: { k: 410, p: 12, f: 12, c: 63 }, ingredients: "Oats, honey, peanuts" }),
    pkg(unknown, { ingredients: undefined }),
  ], []);
  expect(finalRecords).toHaveLength(1);
  const [food] = finalRecords;
  expect(food?.ingredients).toBeUndefined();
  expect(food?.packages?.[first]?.ingredients).toBe("Oats, honey");
  expect(food?.packages?.[next]).toMatchObject({
    ingredients: "Oats, honey, peanuts", serving: { quantity: 50 }, panel: { nutrients: { k: 205, p: 6, f: 6, c: 31.5 }, source: "open_food_facts" },
  });
  expect(food?.packages?.[unknown]?.ingredients).toBeUndefined();
});

test("a package cannot add more sugar than its own total when products share a result", () => {
  const first = "00011110000431", next = "00011110000432";
  const [food] = buildProducts([
    pkg(first, { scans: 8, nutrients100: { k: 400, p: 10, f: 12, c: 64, "269": 20, "539": 15, "291": 4 } }),
    pkg(next, { nutrients100: { k: 410, p: 10, f: 12, c: 64, "269": 20, "539": 20.5 } }),
  ], []).finalRecords;
  const panel = food?.packages?.[next]?.panel;
  expect(panel?.nutrients["269"]).toBe(8);
  expect(panel?.nutrients["539"]).toBeUndefined();
  expect(food?.nutrients?.["539"]).toBe(6);
  const portion = JSON.stringify({ quantity: 40, unit: "g", sourceUrl: "https://example.org/label", nutrients: { k: 164, "269": 8, "539": 8.2 } });
  expect(() => curate([next, { portion }])).toThrow("invalid panel: nutrients exceeding totals: 539");
});

test("a rejected portion identifies the row, barcode and reason", () => {
  const code = "00011110000441";
  const rejected = (portion: string) => () => curate([code, { portion }]);
  const serving = { quantity: 40, unit: "g" };
  expect(rejected("{")).toThrow(`:2 (${code}): invalid JSON in package portion`);
  expect(rejected(JSON.stringify({ ...serving, quantity: -1 }))).toThrow("quantity");
  expect(rejected(JSON.stringify({ ...serving, ingredients: "Oats" }))).toThrow("ingredients without a panel");
  expect(rejected(JSON.stringify({ ...serving, nutrients: { k: 10 } }))).toThrow("panel without a source URL");
  expect(rejected(JSON.stringify({ ...serving, sourceUrl: "https://example.org/label", nutrients: { p: 5 } }))).toThrow("panel without calories");
});

test("the group uses one complete panel even if a partial one lists more nutrients", () => {
  const [food] = buildProducts([
    pkg("00011110000449", { scans: 10, nutrients100: { k: 400, f: 12, c: 64, "269": 14, "291": 4, "307": 165 } }),
    pkg("00011110000450"),
  ], []).finalRecords;
  expect(food?.nutrients).toEqual({ k: 160, p: 4, f: 4.8, c: 25.6 });
});

test("equal macros don't give either label a sibling's extra nutrients", () => {
  const bottle = "00011110000451", can = "00011110000452";
  const [food] = buildProducts([
    pkg(bottle, { scans: 10, nutrients100: { k: 400, p: 10, f: 12, c: 64, "307": 165 } }),
    pkg(can, { nutrients100: { k: 400, p: 10, f: 12, c: 64, "401": 250 } }),
  ], []).finalRecords;
  expect(food?.nutrients?.["307"]).toBe(66);
  expect(food?.nutrients?.["401"]).toBeUndefined();
  expect(food?.packages?.[can]?.panel?.nutrients).toEqual({ k: 160, p: 4, f: 4.8, c: 25.6, "401": 100 });
});

test("a verified Canadian package joins the Canadian label even if the uploader selected the US", () => {
  const us = "00011110000461", ca = "00011110000462", mislabeled = "00011110000463";
  const portion = { quantity: 40, unit: "g", market: "CA" };
  expect(() => curate([mislabeled, { portion: JSON.stringify(portion) }])).toThrow("market without a package photo");
  const curation = curate([mislabeled, { same: "^" + ca, portion: JSON.stringify({ ...portion, sourceUrl: "https://example.org/can" }) }]);
  const { finalRecords } = buildProducts([pkg(us), pkg(ca, { market: "CA" }), pkg(mislabeled)], curation);
  expect(finalRecords).toHaveLength(2);
  expect(finalRecords.find((p) => p.market === "CA")?.barcodes).toEqual([ca, mislabeled]);
});
