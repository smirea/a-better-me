import { expect, test } from "bun:test";
import { extractOffNutrients, offLabelTime, usdaRevisionOrder } from "./ingest";

test("only reported nutrients on the as-sold panel count, including a printed zero and excluding ingredient estimates", () => {
  const nutrients = {
    "energy-kcal": { value: 180, source: "packaging" },
    "sugars": { value: 5, source: "packaging" },
    "added-sugars": { value: 5, source: "estimate" },
    "sodium": { value: 0.15, source: "manufacturer" },
    "fat": { value: 0, source: "packaging" },
    "proteins": { value_computed: 3, source: "packaging" },
  };
  const read = (preparation: string) => extractOffNutrients({
    nutrition: { aggregated_set: { per: "100ml", preparation, nutrients } },
    nutriments: { "added-sugars_100g": 5 },
  });
  expect(read("as_sold")).toEqual({ k: 180, "269": 5, "307": 150, f: 0 });
  expect(read("prepared")).toEqual({});
});

test("a legacy Open Food Facts label entered per serving retains the printed amount through normalization", () => {
  const label = { "energy-kcal": 150, "energy-kcal_100g": 42.3, sodium: 0.04, sodium_100g: 0.0113, fat_100g: 0 };
  const one = extractOffNutrients({ nutriments: label, nutrition_data_per: "serving", serving_quantity: 355 });
  expect(one.k! * 3.55).toBeCloseTo(150, 3);
  expect(one["307"]! * 3.55).toBeCloseTo(40, 3);
  expect(extractOffNutrients({ nutriments: label })).toEqual({ k: 42.3, "307": 11.3, f: 0 });
});

test("an ingredient estimate or category edit cannot refresh the date of the nutrition label", () => {
  const original = { created_t: 1500000000, last_modified_t: 1797502633 };
  const nutrition = {
    input_sets: [{ last_updated_t: 1797000000 }, { last_updated_t: 1660000000 }],
    aggregated_set: { nutrients: { "energy-kcal": { source: "packaging", source_index: 1, value: 240 } } },
  };
  expect(offLabelTime({ ...original, nutrition })).toBe(1660000000);
  expect(offLabelTime(original)).toBe(original.created_t);
});

test("an as-sold USDA panel wins a publication tie even when the prepared version received a higher ID", () => {
  const dry = { sort: "2026-05-01", state: "UNPREPARED", fdcId: 100 };
  const prepared = { ...dry, state: "PREPARED", fdcId: 101 };
  expect([prepared, dry].sort(usdaRevisionOrder)[0]).toBe(dry);
  expect([dry, { ...prepared, sort: "2026-10-01" }].sort(usdaRevisionOrder)[0]?.fdcId).toBe(101);
});

test("a serving on the package survives an estimated or prepared summary without taking its missing numbers", () => {
  const input = {
    preparation: "as_sold", per: "serving", per_quantity: 125, per_unit: "g", source: "packaging", last_updated_t: 1772756541,
    nutrients: {
      "energy-kcal": { value: 260 }, fat: { value: 10 }, proteins: { value: 9 }, carbohydrates: { value: 33 },
      sodium: { value: 630, unit: "mg" }, calcium: { value: 15, unit: "% DV" }, "added-sugars": { value: 0 },
    },
  };
  for (const preparation of ["prepared", "as_sold"]) {
    const aggregated_set = { preparation, per: "100g", nutrients: {
      "energy-kcal": { source: "estimate", value: 180 }, sugars: { source: "estimate", value: 7 },
    } };
    const row = { serving_quantity: 125, nutrition: { input_sets: [input], aggregated_set } };
    expect(extractOffNutrients(row)).toEqual({ k: 208, p: 7.2, f: 8, c: 26.4, "307": 504, "539": 0 });
    expect(offLabelTime(row)).toBe(input.last_updated_t);
    expect(extractOffNutrients({ ...row, serving_quantity: 25 })).toEqual({});
  }
});

test("migrating an imported USDA panel does not make it a recent label observation", () => {
  const imported = {
    creator: "org-database-usda", created_t: 1587674110,
    editors_tags: ["fix-code-bot", "new-nutrition-bot", "org-database-usda"],
    nutrition: {
      input_sets: [{ source: "packaging", last_updated_t: 1772120982 }],
      aggregated_set: { nutrients: { "energy-kcal": { source: "packaging", source_index: 0, value: 222 } } },
    },
  };
  expect(offLabelTime(imported)).toBe(imported.created_t);
  expect(offLabelTime({ ...imported, editors_tags: [...imported.editors_tags, "label-reader"] })).toBe(1772120982);
  expect(offLabelTime({ ...imported, creator: "label-reader" })).toBe(1772120982);
});

test("a serving resolves a mixed per-100 summary, without treating it as a new label edit", () => {
  const printed = (k: number, p: number, c: number) => ({
    "energy-kcal": { source: "packaging", source_index: 0, value: k }, proteins: { source: "packaging", value: p },
    fat: { source: "packaging", value: 0 }, carbohydrates: { source: "packaging", value: c },
    sugars: { source: "packaging", value: 5 }, sodium: { source: "packaging", value: 55, unit: "mg" },
  });
  const summary = { preparation: "as_sold", per: "100g", nutrients: printed(60, 15, 8) };
  const serving = { source: "packaging", preparation: "as_sold", per: "serving", per_quantity: 150, per_unit: "g", nutrients: printed(90, 15, 6) };
  const row = { created_t: 100, serving_quantity: 150, nutrition: { input_sets: [{ last_updated_t: 200 }, serving], aggregated_set: summary } };
  const yogurt = extractOffNutrients(row);
  expect(yogurt).toMatchObject({ k: 60, p: 10, f: 0, c: 4 });
  expect(yogurt["307"]! * 1.5).toBeCloseTo(55);
  expect(offLabelTime(row)).toBe(100);
  expect(extractOffNutrients({ ...row, serving_quantity_unit: "mL" }).p).toBe(15);
  expect(extractOffNutrients({ ...row, serving_quantity: 80 }).p).toBe(15);
});

test("only a newer and coherent serving can displace a complete formula", () => {
  const nutrients = (k: number, p: number, c: number) => ({
    "energy-kcal": { source: "packaging", value: k, source_index: 0 },
    proteins: { source: "packaging", value: p }, carbohydrates: { source: "packaging", value: c }, fat: { source: "packaging", value: 0 },
  });
  const summary = { preparation: "as_sold", per: "100g", nutrients: nutrients(80, 6, 14) };
  const read = (updated: number, k = 155, p = 20) => {
    const panel = { last_updated_t: updated, source: "packaging", preparation: "as_sold", per: "serving", per_quantity: 200, per_unit: "g", nutrients: nutrients(k, p, k === 155 ? 19 : 5) };
    return extractOffNutrients({ serving_quantity: 200, nutrition: { input_sets: [{ last_updated_t: 20 }, panel], aggregated_set: summary } });
  };
  expect(read(30, 100)).toEqual({ k: 80, p: 6, f: 0, c: 14 });
  expect(read(30)).toEqual({ k: 77.5, p: 10, f: 0, c: 9.5 });
  expect(read(10)).toEqual({ k: 80, p: 6, f: 0, c: 14 });
  expect(read(30, 100, 200)).toEqual({ k: 80, p: 6, f: 0, c: 14 });
});

test("a more recent serving edit cannot turn a tablespoon of oil into a liter or a 20 oz cola into 47 kcal", () => {
  function read(quantity: number, per100: number[], serving: number[]) {
    const panel = ([k, f, c]: number[]) => ({
      "energy-kcal": { source: "packaging", source_index: 0, value: k }, proteins: { source: "packaging", value: 0 },
      fat: { source: "packaging", value: f }, carbohydrates: { source: "packaging", value: c },
    });
    return extractOffNutrients({ serving_quantity: quantity, nutrition: {
      aggregated_set: { preparation: "as_sold", per: "100ml", nutrients: panel(per100) },
      input_sets: [{ last_updated_t: 10 }, { source: "packaging", last_updated_t: 20, preparation: "as_sold",
        per: "serving", per_quantity: quantity, per_unit: "mL", nutrients: panel(serving) }],
    } });
  }
  expect(read(1000, [800, 93.33, 0], [120, 14, 0]).k).toBe(800);
  expect(read(591, [44, 0, 11.8], [47.4, 0, 11.8]).k).toBe(44);
  expect(read(240, [120, 4.5, 6], [120, 4.5, 6]).k).toBe(50);
});

test("alcohol by volume is independent of serving size, and a normalized percentage with conflicting evidence is omitted", () => {
  const legacy = { nutrition_data_per: "serving", serving_quantity: 355, nutriments: { alcohol: 5, "energy-kcal": 148 } };
  expect(extractOffNutrients(legacy)["221"]).toBeCloseTo(3.945);
  const read = (value: number) => extractOffNutrients({ nutrition: {
    aggregated_set: { per: "100ml", preparation: "as_sold", nutrients: {
      "energy-kcal": { value: 42, source: "packaging" },
      alcohol: { value, unit: "% vol", source_index: 0, source: "packaging" },
    } },
    input_sets: [{ per: "serving", per_quantity: 355, nutrients: { alcohol: { value: 5, unit: "% vol" } } }],
  } });
  expect(read(5)["221"]).toBeCloseTo(3.945);
  expect(read(5 * 100 / 355)).toEqual({ k: 42 });
});
