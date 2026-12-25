import type { Nutrients } from "../../shared/food/nutrients";
import { tidy } from "./lib";

/**
 * What every US label prints. A zero for anything else in OFF is a form nobody filled in,
 * not a food proven to lack magnesium (same rule as `server/src/food/openFoodFacts.ts`).
 */
export const US_PANEL_NUTRIENTS = new Set([
  "k",
  "f",
  "606",
  "693",
  "601",
  "307",
  "c",
  "291",
  "269",
  "539",
  "p",
  "328",
  "301",
  "303",
  "306",
]);

/**
 * Open Food Facts CSV column -> [registry id, scale from g (or kcal/%) to registry unit].
 * Matches `server/src/food/openFoodFacts.ts` plus `psicose_100g` (allulose), `water_100g`,
 * and fallback columns `folates_100g` and `phylloquinone_100g`.
 */
export const OFF_NUTRIENT_COLUMNS: [col: string, id: string, scale: number][] = [
  ["proteins_100g", "p", 1],
  ["fat_100g", "f", 1],
  ["carbohydrates_100g", "c", 1],
  ["fiber_100g", "291", 1],
  ["sugars_100g", "269", 1],
  ["added-sugars_100g", "539", 1],
  ["starch_100g", "209", 1],
  ["polyols_100g", "sa", 1],
  ["erythritol_100g", "er", 1],
  ["maltitol_100g", "ma", 1],
  ["sorbitol_100g", "so", 1],
  ["psicose_100g", "au", 1],
  ["saturated-fat_100g", "606", 1],
  ["monounsaturated-fat_100g", "645", 1],
  ["polyunsaturated-fat_100g", "646", 1],
  ["trans-fat_100g", "693", 1],
  ["omega-3-fat_100g", "901", 1],
  ["alpha-linolenic-acid_100g", "851", 1],
  ["eicosapentaenoic-acid_100g", "629", 1],
  ["docosahexaenoic-acid_100g", "621", 1],
  ["omega-6-fat_100g", "902", 1],
  ["cholesterol_100g", "601", 1e3],
  ["caffeine_100g", "262", 1e3],
  ["sodium_100g", "307", 1e3],
  ["vitamin-a_100g", "320", 1e6],
  ["vitamin-d_100g", "328", 1e6],
  ["vitamin-e_100g", "323", 1e3],
  ["vitamin-k_100g", "430", 1e6],
  ["vitamin-c_100g", "401", 1e3],
  ["vitamin-b1_100g", "404", 1e3],
  ["vitamin-b2_100g", "405", 1e3],
  ["vitamin-pp_100g", "406", 1e3],
  ["pantothenic-acid_100g", "410", 1e3],
  ["vitamin-b6_100g", "415", 1e3],
  ["vitamin-b9_100g", "417", 1e6],
  ["vitamin-b12_100g", "418", 1e6],
  ["choline_100g", "421", 1e3],
  ["calcium_100g", "301", 1e3],
  ["copper_100g", "312", 1e3],
  ["iron_100g", "303", 1e3],
  ["magnesium_100g", "304", 1e3],
  ["manganese_100g", "315", 1e3],
  ["phosphorus_100g", "305", 1e3],
  ["potassium_100g", "306", 1e3],
  ["selenium_100g", "317", 1e6],
  ["zinc_100g", "309", 1e3],
  ["water_100g", "255", 1],
];

export const KJ_PER_KCAL = 4.184;
export const SODIUM_PER_SALT = 0.4;
export const ETHANOL_DENSITY = 0.789;

/**
 * USDA FoodData Central `nutrient_id` -> [registryId, scale, priority (lower wins)].
 * Verified directly against `nutrient.csv` in FoodData Central Branded Foods 2026-10-29.
 */
export const USDA_NUTRIENT_MAP = new Map<string, { id: string; scale: number; priority: number }>([
  ["1008", { id: "k", scale: 1, priority: 1 }], // Energy (kcal)
  ["2047", { id: "k", scale: 1, priority: 2 }], // Energy (Atwater General)
  ["2048", { id: "k", scale: 1, priority: 2 }], // Energy (Atwater Specific)
  ["1062", { id: "k", scale: 1 / KJ_PER_KCAL, priority: 3 }], // Energy (kJ)
  ["1003", { id: "p", scale: 1, priority: 1 }], // Protein (g)
  ["1004", { id: "f", scale: 1, priority: 1 }], // Total lipid (fat) (g)
  ["1085", { id: "f", scale: 1, priority: 2 }], // Total fat (NLEA) (g)
  ["1005", { id: "c", scale: 1, priority: 1 }], // Carbohydrate, by difference (g)
  ["1050", { id: "c", scale: 1, priority: 2 }], // Carbohydrate, by summation (g)
  ["2039", { id: "c", scale: 1, priority: 2 }], // Carbohydrates (g)
  ["1079", { id: "291", scale: 1, priority: 1 }], // Fiber, total dietary (g)
  ["2033", { id: "291", scale: 1, priority: 2 }], // Fiber AOAC (g)
  ["2000", { id: "269", scale: 1, priority: 1 }], // Total Sugars (g)
  ["1063", { id: "269", scale: 1, priority: 2 }], // Sugars, Total (g)
  ["1235", { id: "539", scale: 1, priority: 1 }], // Sugars, added (g)
  ["1009", { id: "209", scale: 1, priority: 1 }], // Starch (g)
  ["1086", { id: "sa", scale: 1, priority: 1 }], // Total sugar alcohols (g)
  ["1078", { id: "xy", scale: 1, priority: 1 }], // Xylitol (g)
  ["1056", { id: "so", scale: 1, priority: 1 }], // Sorbitol (g)
  ["1258", { id: "606", scale: 1, priority: 1 }], // Saturated fat (g)
  ["1326", { id: "606", scale: 1, priority: 2 }], // Saturated fat NLEA (g)
  ["1257", { id: "693", scale: 1, priority: 1 }], // Total trans fat (g)
  ["1329", { id: "693", scale: 1, priority: 2 }], // Trans-monoenoic fat (g)
  ["1292", { id: "645", scale: 1, priority: 1 }], // MUFA (g)
  ["1327", { id: "645", scale: 1, priority: 2 }], // MUFA NLEA (g)
  ["1293", { id: "646", scale: 1, priority: 1 }], // PUFA (g)
  ["1328", { id: "646", scale: 1, priority: 2 }], // PUFA NLEA (g)
  ["1404", { id: "851", scale: 1, priority: 1 }], // ALA (g)
  ["1270", { id: "851", scale: 1, priority: 2 }], // 18:3 undifferentiated (g)
  ["1278", { id: "629", scale: 1, priority: 1 }], // EPA (g)
  ["1272", { id: "621", scale: 1, priority: 1 }], // DHA (g)
  ["1253", { id: "601", scale: 1, priority: 1 }], // Cholesterol (mg)
  ["1093", { id: "307", scale: 1, priority: 1 }], // Sodium (mg)
  ["1092", { id: "306", scale: 1, priority: 1 }], // Potassium (mg)
  ["1087", { id: "301", scale: 1, priority: 1 }], // Calcium (mg)
  ["1089", { id: "303", scale: 1, priority: 1 }], // Iron (mg)
  ["1090", { id: "304", scale: 1, priority: 1 }], // Magnesium (mg)
  ["1091", { id: "305", scale: 1, priority: 1 }], // Phosphorus (mg)
  ["1095", { id: "309", scale: 1, priority: 1 }], // Zinc (mg)
  ["1098", { id: "312", scale: 1, priority: 1 }], // Copper (mg)
  ["1101", { id: "315", scale: 1, priority: 1 }], // Manganese (mg)
  ["1103", { id: "317", scale: 1, priority: 1 }], // Selenium (mcg)
  ["1106", { id: "320", scale: 1, priority: 1 }], // Vitamin A RAE (mcg)
  ["2067", { id: "320", scale: 1, priority: 2 }], // Vitamin A (mcg)
  ["1114", { id: "328", scale: 1, priority: 1 }], // Vitamin D (mcg)
  ["1110", { id: "328", scale: 0.025, priority: 2 }], // Vitamin D (IU -> mcg: exact 0.025 mcg/IU)
  ["1109", { id: "323", scale: 1, priority: 1 }], // Vitamin E alpha-tocopherol (mg)
  ["2068", { id: "323", scale: 1, priority: 2 }], // Vitamin E (mg)
  ["1158", { id: "323", scale: 1, priority: 3 }], // Vitamin E MG_ATE (mg)
  ["1185", { id: "430", scale: 1, priority: 1 }], // Vitamin K phylloquinone (mcg)
  ["1162", { id: "401", scale: 1, priority: 1 }], // Vitamin C (mg)
  ["1165", { id: "404", scale: 1, priority: 1 }], // Thiamin B1 (mg)
  ["1166", { id: "405", scale: 1, priority: 1 }], // Riboflavin B2 (mg)
  ["1167", { id: "406", scale: 1, priority: 1 }], // Niacin B3 (mg)
  ["1170", { id: "410", scale: 1, priority: 1 }], // Pantothenic acid B5 (mg)
  ["1175", { id: "415", scale: 1, priority: 1 }], // Vitamin B6 (mg)
  ["1177", { id: "417", scale: 1, priority: 1 }], // Folate, total (mcg)
  ["1190", { id: "417", scale: 1, priority: 2 }], // Folate, DFE (mcg)
  ["1186", { id: "417", scale: 1, priority: 3 }], // Folic acid (mcg)
  ["1178", { id: "418", scale: 1, priority: 1 }], // Vitamin B12 (mcg)
  ["1180", { id: "421", scale: 1, priority: 1 }], // Choline (mg)
  ["1051", { id: "255", scale: 1, priority: 1 }], // Water (g -> mL)
  ["1057", { id: "262", scale: 1, priority: 1 }], // Caffeine (mg)
  ["1018", { id: "221", scale: 1, priority: 1 }], // Alcohol (g)
  ["1210", { id: "501", scale: 1, priority: 1 }], // Tryptophan
  ["1211", { id: "502", scale: 1, priority: 1 }], // Threonine
  ["1212", { id: "503", scale: 1, priority: 1 }], // Isoleucine
  ["1213", { id: "504", scale: 1, priority: 1 }], // Leucine
  ["1214", { id: "505", scale: 1, priority: 1 }], // Lysine
  ["1215", { id: "506", scale: 1, priority: 1 }], // Methionine
  ["1216", { id: "507", scale: 1, priority: 1 }], // Cystine
  ["1217", { id: "508", scale: 1, priority: 1 }], // Phenylalanine
  ["1218", { id: "509", scale: 1, priority: 1 }], // Tyrosine
  ["1219", { id: "510", scale: 1, priority: 1 }], // Valine
  ["1221", { id: "512", scale: 1, priority: 1 }], // Histidine
]);

export function parsePositiveNum(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

/**
 * Extracts normalized nutrients per 100 g/mL from an Open Food Facts CSV row.
 * Missing is omitted (unknown), never zero; non-panel zeros are omitted.
 */
export function extractOffNutrients(
  row: string[],
  colIdx: Record<string, number>,
): { nutrients: Nutrients; saltSodiumMg?: number } {
  const get = (col: string) => {
    const i = colIdx[col];
    return i === undefined ? undefined : parsePositiveNum(row[i]);
  };
  const out: Nutrients = {};
  const kj = get("energy-kj_100g") ?? get("energy_100g");
  const kcal = get("energy-kcal_100g") ?? (kj === undefined ? undefined : kj / KJ_PER_KCAL);
  if (kcal !== undefined) out.k = tidy(kcal);

  for (const [col, id, scale] of OFF_NUTRIENT_COLUMNS) {
    const v = get(col);
    if (v !== undefined && (v > 0 || US_PANEL_NUTRIENTS.has(id))) {
      out[id] = tidy(v * scale);
    }
  }
  // Fallback for carbohydrates-total_100g when carbohydrates_100g is missing
  if (out.c === undefined) {
    const ct = get("carbohydrates-total_100g");
    if (ct !== undefined) out.c = tidy(ct);
  }
  // Fallbacks for folate and vitamin K
  if (out["417"] === undefined) {
    const fol = get("folates_100g");
    if (fol !== undefined && fol > 0) out["417"] = tidy(fol * 1e6);
  }
  if (out["430"] === undefined) {
    const pk = get("phylloquinone_100g");
    if (pk !== undefined && pk > 0) out["430"] = tidy(pk * 1e6);
  }
  const salt = get("salt_100g");
  const saltSodiumMg = salt !== undefined ? tidy(salt * SODIUM_PER_SALT * 1e3) : undefined;
  if (out["307"] === undefined && saltSodiumMg !== undefined) {
    out["307"] = saltSodiumMg;
  }
  const alcohol = get("alcohol_100g");
  if (alcohol !== undefined && alcohol > 0) out["221"] = tidy(alcohol * ETHANOL_DENSITY);

  return { nutrients: out, saltSodiumMg };
}
