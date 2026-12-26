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
