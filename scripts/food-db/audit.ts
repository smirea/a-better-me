#!/usr/bin/env bun
/**
 * Stage 1D: Self-audit script.
 * - Exports 200 random + 200 most-scanned products alongside their raw OFF/USDA source rows.
 * - Exports 100 random plain-food matches for visual inspection.
 * - Evaluates coverage & nutrition agreement on the owner's private `after-fixes.json` barcodes
 *   (prints ONLY aggregate counts and reason categories; writes no private rows anywhere).
 * - Runs 30 everyday searches comparing raw US source rows vs deduplicated products vs distinct foods.
 * - Counts remaining data quality problems across the entire `products` table.
 */
import { Database } from "bun:sqlite";
import { join } from "node:path";
import { PLAIN } from "../../server/src/food/find";
import { alike, type Label } from "../../server/src/food/label";
import { stems } from "../../server/src/food/words";
import type { ProductRecord } from "./build";
import { STAGE_DIR, WORK_DB } from "./config";
import { createMiniReader, parseBarcode, tidy } from "./lib";

const OWNER_BACKUP = "/Users/stefan/code/a-better-me/.data/pre-food-versions-2026-12-24/night/1/after-fixes.json";

const EVERYDAY_SEARCHES = [
  "steak tenderloin",
  "ribeye",
  "Greek yogurt",
  "chia seeds",
  "protein bar",
  "oat milk",
  "frozen pizza",
  "chicken breast",
  "rolled oats",
  "almond butter",
  "peanut butter",
  "cottage cheese",
  "string cheese",
  "olive oil",
  "black beans",
  "jasmine rice",
  "sourdough bread",
  "sparkling water",
  "whey protein",
  "ground beef",
  "salmon fillet",
  "avocado oil",
  "almond milk",
  "coconut water",
  "cheddar cheese",
  "tortilla chips",
  "marinara sauce",
  "maple syrup",
  "gnocchi",
  "diet coke",
];

function matchQuery(queryStems: string[], textStems: string[]): boolean {
  return queryStems.every((q) => textStems.some((w) => w.startsWith(q)));
}

function deterministicShuffle<T>(arr: T[], seed: number): T[] {
  const out = [...arr];
  let s = seed >>> 0;
  for (let i = out.length - 1; i > 0; i--) {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    const j = s % (i + 1);
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

async function main() {
  const seed = Number(process.argv[2] ?? "20261225");
  const db = new Database(WORK_DB, { readonly: true });

  const getOff = db.prepare("SELECT code, name, brand, quantity, serving_size, serving_quantity, per_unit, scans, has_image, modified_at, ingredients, categories, nutrients_json FROM off_raw WHERE barcode_id = ? LIMIT 3");
  const getUsda = db.prepare("SELECT fdc_id, gtin_raw, description, brand_name, brand_owner, package_weight, serving_size, per_unit, household_serving, category, modified_date, available_date, ingredients, nutrients_json FROM usda_raw WHERE barcode_id = ? AND rev_rank = 0 LIMIT 2");
  const getPlainMatch = db.prepare("SELECT plain_id, plain_name, match_kind FROM plain_matches WHERE product_id = ?");

  const attachRaw = (p: ProductRecord) => {
    const primaryBc = p.barcodes[0]!;
    const pm = getPlainMatch.get(p.id) as { plain_id: string; plain_name: string; match_kind: string } | null;
    return {
      product: {
        id: p.id,
        barcodes: p.barcodes.slice(0, 5),
        barcodeCount: p.barcodes.length,
        storeUnknown: p.storeUnknown ?? false,
        brand: p.brand,
        name: p.name,
        per: p.per,
        serving: p.serving,
        nutrients: p.nutrients,
        packages: Object.fromEntries(Object.entries(p.packages).slice(0, 3)),
        source: p.source,
        date: p.date,
        scans: p.evidence.scans,
        hasImage: p.evidence.hasImage,
        ingredientsPreview: p.ingredients?.slice(0, 140) ?? null,
        repairs: p.repairs ?? [],
        nutritionProblem: p.nutritionProblem ?? null,
        plainMatch: pm,
      },
      rawOff: getOff.all(primaryBc).map((r: any) => ({ ...r, nutrients: JSON.parse(r.nutrients_json), nutrients_json: undefined, ingredients: r.ingredients?.slice(0, 140) })),
      rawUsda: getUsda.all(primaryBc).map((r: any) => ({ ...r, nutrients: JSON.parse(r.nutrients_json), nutrients_json: undefined, ingredients: r.ingredients?.slice(0, 140) })),
    };
  };

  // 1. Sample 200 most scanned + 200 random products
  console.log(`[audit] Sampling 200 most-scanned and 200 random products (seed=${seed})...`);
  const top200Rows = db.query("SELECT json FROM products ORDER BY scans DESC, id ASC LIMIT 200").all() as { json: string }[];
  const top200 = top200Rows.map((r) => attachRaw(JSON.parse(r.json)));

  const allIds = (db.query("SELECT id FROM products").all() as { id: string }[]).map((r) => r.id);
  const randIds = deterministicShuffle(allIds, seed).slice(0, 200);
  const getProd = db.prepare("SELECT json FROM products WHERE id = ?");
  const rand200 = randIds.map((id) => attachRaw(JSON.parse((getProd.get(id) as { json: string }).json)));

  await Bun.write(join(STAGE_DIR, `audit-top200-${seed}.json`), JSON.stringify(top200, null, 2));
  await Bun.write(join(STAGE_DIR, `audit-rand200-${seed}.json`), JSON.stringify(rand200, null, 2));

  // 2. Sample 100 random plain matches
  console.log("[audit] Sampling 100 random plain matches...");
  const allPlainIds = (db.query("SELECT product_id FROM plain_matches").all() as { product_id: string }[]).map((r) => r.product_id);
  const randPlainIds = deterministicShuffle(allPlainIds, seed + 1).slice(0, 100);
  const randPlain100 = randPlainIds.map((id) => {
    const p = JSON.parse((getProd.get(id) as { json: string }).json) as ProductRecord;
    const pm = getPlainMatch.get(id) as { plain_id: string; plain_name: string; match_kind: string };
    const pf = PLAIN.get(pm.plain_id)!;
    return {
      productId: p.id,
      brand: p.brand,
      productName: p.name,
      plainId: pm.plain_id,
      plainName: pm.plain_name,
      matchKind: pm.match_kind,
      per: p.per,
      serving: p.serving,
      prodMacros: { k: p.nutrients.k, p: p.nutrients.p, f: p.nutrients.f, sat: p.nutrients["606"], c: p.nutrients.c, fib: p.nutrients["291"], sug: p.nutrients["269"], na: p.nutrients["307"] },
      plainMacros: { k: pf.nutrients.k, p: pf.nutrients.p, f: pf.nutrients.f, sat: pf.nutrients["606"], c: pf.nutrients.c, fib: pf.nutrients["291"], sug: pf.nutrients["269"], na: pf.nutrients["307"] },
      ingredients: p.ingredients?.slice(0, 160) ?? null,
      categories: p.categories ?? [],
    };
  });
  await Bun.write(join(STAGE_DIR, `audit-plain100-${seed}.json`), JSON.stringify(randPlain100, null, 2));

  // 3. Check owner's private barcodes (aggregate counts ONLY — NO private rows written or printed!)
  console.log("\n=== Owner Private Barcodes Check (aggregate counts only) ===");
  const backup = await Bun.file(OWNER_BACKUP).json();
  const ownerFoods = new Map<string, any>(backup.tables.foods.map((f: any) => [f.id, f]));
  const ownerVersions = new Map<string, any>(backup.tables.food_versions.map((v: any) => [v.id, v]));
  const ownerProducts: any[] = backup.tables.food_products;

  const findProductByBc = db.prepare("SELECT p.json FROM product_barcodes pb JOIN products p ON p.id = pb.product_id WHERE pb.barcode = ?");
  const findOffRaw = db.prepare("SELECT barcode_id, name, scans, has_image, modified_at FROM off_raw WHERE barcode_id = ? LIMIT 1");
  const findUsdaRaw = db.prepare("SELECT barcode_id, description, modified_date, discontinued_date FROM usda_raw WHERE barcode_id = ? AND rev_rank = 0 LIMIT 1");

  const ownerStats = {
    total: ownerProducts.length,
    knownInNewDb: 0,
    unknownNamedStoreCode: 0,
    unknownNotInOffOrUsda: 0,
    unknownDroppedByRules: 0,
    agreedNutrition: 0,
    agreedPlainIdExact: 0,
    ownerFiledAsPlain: 0,
    ownerFiledAsPlainMatchedInNewDb: 0,
    ownerFiledAsPlainWrongPlain: 0,
    ownerFiledAsPlainUnmatchedInNewDb: 0,
    disagreedReasons: {} as Record<string, number>,
  };

  const bump = (reason: string) => {
    ownerStats.disagreedReasons[reason] = (ownerStats.disagreedReasons[reason] ?? 0) + 1;
  };

  for (const fp of ownerProducts) {
    // Follow mergedInto chain
    let food = ownerFoods.get(fp.foodId);
    let hops = 0;
    while (food?.mergedInto && hops++ < 5) food = ownerFoods.get(food.mergedInto);
    const version = food?.versionId ? ownerVersions.get(food.versionId) : null;

    if (/^[a-z0-9-]+-\d+$/.test(fp.id) && !/^\d+$/.test(fp.id)) {
      ownerStats.unknownNamedStoreCode++;
      continue;
    }
    const parsed = parseBarcode(fp.id);
    if (parsed.kind === "invalid") {
      ownerStats.unknownNotInOffOrUsda++;
      continue;
    }
    const foundRow = findProductByBc.get(parsed.id) as { json: string } | null;
    if (!foundRow) {
      const inOff = findOffRaw.get(parsed.id);
      const inUsda = findUsdaRaw.get(parsed.id);
      if (inOff || inUsda) ownerStats.unknownDroppedByRules++;
      else ownerStats.unknownNotInOffOrUsda++;
      continue;
    }
    ownerStats.knownInNewDb++;
    const p = JSON.parse(foundRow.json) as ProductRecord;
    const pm = getPlainMatch.get(p.id) as { plain_id: string; plain_name: string } | null;

    if (food?.kind === "plain" && PLAIN.has(food.id)) {
      ownerStats.ownerFiledAsPlain++;
      if (pm?.plain_id === food.id) {
        ownerStats.agreedPlainIdExact++;
        ownerStats.ownerFiledAsPlainMatchedInNewDb++;
      } else if (pm) {
        ownerStats.ownerFiledAsPlainWrongPlain++;
      } else {
        ownerStats.ownerFiledAsPlainUnmatchedInNewDb++;
      }
    }

    // Compare nutrition against the owner's filed food version using server's `differences()`
    if (!version?.contents?.nutrients || !Object.keys(version.contents.nutrients).length) {
      bump("owner_food_has_no_own_nutrients");
      continue;
    }
    if (!Object.keys(p.nutrients).length) {
      bump("new_db_has_no_nutrients_contradiction");
      continue;
    }

    const mini = createMiniReader();
    const vId = mini.registerFood("owner", version.contents.per, version.contents.nutrients, food.sizes ?? []);
    const per: Label["per"] = p.serving ? { quantity: p.serving.quantity, unit: p.serving.unit } : p.per;
    const scale = per.quantity / 100;
    const labelAtPer = Object.fromEntries(Object.entries(p.nutrients).map(([k, v]) => [k, tidy(v * scale)]));
    const diffs = mini.differences(vId, { per, nutrients: labelAtPer });

    if (Array.isArray(diffs) && diffs.length === 0) {
      ownerStats.agreedNutrition++;
    } else if (typeof diffs === "string") {
      // Unit mismatch (e.g. g vs mL or serving without gram weight)
      if (p.per.unit !== version.contents.per.unit) {
        // Check if numbers agree ignoring g vs mL density (approx 1:1)
        const vId2 = mini.registerFood("owner2", { ...version.contents.per, unit: p.per.unit }, version.contents.nutrients, []);
        const d2 = mini.differences(vId2, { per, nutrients: labelAtPer });
        if (Array.isArray(d2) && d2.length === 0) bump("unit_g_vs_ml_only");
        else bump("unit_mismatch_and_values_differ");
      } else {
        bump("uncomparable_serving_unit");
      }
    } else {
      const nutrientsDiff = diffs.map((d) => d.nutrient);
      if (nutrientsDiff.length === 1 && nutrientsDiff[0] === "307") {
        bump("sodium_differs_only");
      } else if (nutrientsDiff.every((id) => ["291", "269", "606", "307"].includes(id))) {
        bump("sub_macro_or_sodium_differs");
      } else if (p.per.unit === version.contents.per.unit && alike(p.nutrients, version.contents.nutrients)) {
        bump("within_5pct_but_outside_rounding");
      } else {
        // Check if owner's food is a plain food vs branded label difference
        if (food?.kind === "plain") bump("plain_usda_vs_branded_label_macros");
        else bump("branded_macros_differ_reformulation_or_label_photo");
      }
    }
  }
  console.log(JSON.stringify(ownerStats, null, 2));

  // 4. 30 everyday searches: raw US rows vs products vs distinct foods (with plain collapse)
  console.log("\n=== 30 Everyday Searches ===");
  const queries = EVERYDAY_SEARCHES.map((q) => ({ q, stems: stems(q), rawCount: 0, prodCount: 0, distinctFoods: new Set<string>() }));

  // Count raw US rows (off_raw + usda_raw rev_rank=0)
  for (const r of db.query("SELECT name, brand FROM off_raw WHERE barcode_kind != 'invalid'").iterate() as Iterable<{ name: string; brand: string }>) {
    const st = stems(`${r.name} ${r.brand}`);
    if (!st.length) continue;
    for (const q of queries) if (matchQuery(q.stems, st)) q.rawCount++;
  }
  for (const r of db.query("SELECT description, brand_name FROM usda_raw WHERE barcode_kind != 'invalid' AND rev_rank = 0").iterate() as Iterable<{ description: string; brand_name: string }>) {
    const st = stems(`${r.description} ${r.brand_name}`);
    if (!st.length) continue;
    for (const q of queries) if (matchQuery(q.stems, st)) q.rawCount++;
  }

  // Count surviving products + distinct foods after plain collapse
  const pmAll = new Map<string, string>(
    (db.query("SELECT product_id, plain_id FROM plain_matches").all() as { product_id: string; plain_id: string }[]).map((r) => [r.product_id, r.plain_id]),
  );
  for (const r of db.query("SELECT id, name, brand FROM products").iterate() as Iterable<{ id: string; name: string; brand: string | null }>) {
    const st = stems(`${r.name} ${r.brand ?? ""}`);
    if (!st.length) continue;
    const plainId = pmAll.get(r.id);
    for (const q of queries) {
      if (matchQuery(q.stems, st)) {
        q.prodCount++;
        q.distinctFoods.add(plainId ?? r.id);
      }
    }
  }
  // Also check if plain-foods.json itself matches
  const searchResults = queries.map((q) => {
    const plainCatalogHits = [...PLAIN.values()].filter((pf) =>
      matchQuery(q.stems, stems(`${pf.name} ${pf.aliases.join(" ")}`)),
    ).length;
    return {
      query: q.q,
      rawUsRows: q.rawCount,
      products: q.prodCount,
      distinctAfterPlainCollapse: q.distinctFoods.size,
      plainCatalogEntries: plainCatalogHits,
    };
  });
  for (const r of searchResults) {
    console.log(
      `  ${r.query.padEnd(20)} raw=${String(r.rawUsRows).padStart(6)} -> products=${String(r.products).padStart(5)} -> distinct=${String(r.distinctAfterPlainCollapse).padStart(5)} (plain catalog: ${r.plainCatalogEntries})`,
    );
  }
  await Bun.write(join(STAGE_DIR, `audit-searches-${seed}.json`), JSON.stringify(searchResults, null, 2));

  // 5. Count remaining problems across ALL products
  console.log("\n=== Remaining Problems Across All Products ===");
  const problems: Record<string, number> = {
    missing_ingredients: 0,
    missing_package_weight: 0,
    missing_serving_size: 0,
    missing_brand: 0,
    missing_fiber_or_sugar_or_sodium: 0,
    unrepaired_nutrition_contradiction: 0,
    no_scan_and_no_photo: 0,
    store_packed_unknown_store: 0,
    non_us_barcode_prefix_off_only: 0,
    missing_all_micronutrients: 0,
    possible_all_caps_or_abbreviated_name: 0,
    missing_saturated_fat_beside_fat: 0,
    fat_still_missing_beside_sat_fat: 0,
    possible_single_source_cup_or_high_density: 0,
    missing_calories_only: 0,
  };
  const MICRO_IDS = ["301", "303", "306", "328", "401", "320"];

  for (const r of db.query("SELECT json FROM products").iterate() as Iterable<{ json: string }>) {
    const p = JSON.parse(r.json) as ProductRecord;
    const n = p.nutrients;
    if (!p.ingredients) problems.missing_ingredients!++;
    if (Object.values(p.packages).every((pkg) => !pkg.grams && !pkg.milliliters)) problems.missing_package_weight!++;
    if (!p.serving) problems.missing_serving_size!++;
    if (!p.brand) problems.missing_brand!++;
    if (p.nutritionProblem) problems.unrepaired_nutrition_contradiction!++;
    if (p.evidence.scans === 0 && !p.evidence.hasImage) problems.no_scan_and_no_photo!++;
    if (p.storeUnknown) problems.store_packed_unknown_store!++;
    if (!p.storeUnknown && p.source === "off" && !/^0(0|1[0-3])/.test(p.id)) problems.non_us_barcode_prefix_off_only!++;
    if (Object.keys(n).length > 0) {
      if (n.k === undefined) problems.missing_calories_only!++;
      if (n["291"] === undefined || n["269"] === undefined || n["307"] === undefined) problems.missing_fiber_or_sugar_or_sodium!++;
      if (!MICRO_IDS.some((id) => n[id] !== undefined)) problems.missing_all_micronutrients!++;
      if ((n.f ?? 0) >= 1 && n["606"] === undefined) problems.missing_saturated_fat_beside_fat!++;
      if ((n["606"] ?? 0) > 0 && n.f === undefined) problems.fat_still_missing_beside_sat_fat!++;
      if (p.per.unit === "mL" && (n.k ?? 0) > 150 && !/\b(oil|syrup|honey|cream|dressing|sauce|concentrate|liqueur|whiskey|vodka|rum|gin|tequila|brandy|bourbon|condensed|evaporated|shake|smoothie|eggnog|creamer|glaze|topping|marinade|vinegar|kefir|yogurt|ice cream|gelato|sorbet|pudding|broth base|soup)\b/i.test(p.name)) {
        problems.possible_single_source_cup_or_high_density!++;
      }
    }
    if (/\b[A-Z]{4,}\b/.test(p.name) || /\b(w\/|chkn|ckn|brst|tndrln|flvd|asstd|frzn)\b/i.test(p.name)) {
      problems.possible_all_caps_or_abbreviated_name!++;
    }
  }
  const sortedProblems = Object.entries(problems).sort((a, b) => b[1] - a[1]);
  for (const [k, v] of sortedProblems) {
    console.log(`  ${k.padEnd(44)} ${String(v).padStart(7)}`);
  }
  await Bun.write(join(STAGE_DIR, `audit-problems-${seed}.json`), JSON.stringify(Object.fromEntries(sortedProblems), null, 2));
  db.close();
}

if (import.meta.main) await main();
