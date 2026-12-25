#!/usr/bin/env bun
/**
 * Stage 1C:
 * 1. Matches products in `work.sqlite` to the 583 plain foods in `shared/food/plain-foods.json`
 *    using the server's exact nutrition rule (`differences` + `proves` + `isCalled` in `server/src/food/label.ts`).
 * 2. Finds frequent multi-brand unbranded/generic product clusters that are NOT in `plain-foods.json`
 *    and proposes missing plain foods with median nutrients and usual serving sizes.
 */
import { Database } from "bun:sqlite";
import { PLAIN, type PlainFood } from "../../server/src/food/find";
import { alike, isCalled, type Label } from "../../server/src/food/label";
import { stems } from "../../server/src/food/words";
import type { Nutrients } from "../../shared/food/nutrients";
import type { ProductRecord } from "./build";
import { PLAIN_MATCHES_FILE, PROPOSED_PLAIN_FILE, WORK_DB } from "./config";
import { createMiniReader, median, tidy } from "./lib";

/** Strictly nutrition-neutral marketing / sourcing / grade / packaging words stripped when checking plain-food names. */
const NEUTRAL_PHRASES: RegExp[] = [
  /\b100%\s*(pure|natural|organic|real|whole\s*grain|arabica)?\b/gi,
  /\b(usda\s*)?organic\b/gi,
  /\ball[- ]?natural\b/gi,
  /\bnatural\b/gi,
  /\bpure\b/gi,
  /\bnon[- ]?gmo\b/gi,
  /\bgluten[- ]?free\b/gi,
  /\bkosher\b/gi,
  /\bhalal\b/gi,
  /\bcage[- ]?free\b/gi,
  /\bfree[- ]?range\b/gi,
  /\bpasture[- ]?raised\b/gi,
  /\bgrass[- ]?fed\b/gi,
  /\bwild[- ]?caught\b/gi,
  /\bfarm[- ]?raised\b/gi,
  /\bgrade\s*a\b/gi,
  /\b(usda\s*)?(choice|prime|select)\b/gi,
  /\b(first\s*)?(cold|expeller)[- ]?pressed\b/gi,
  /\bextra[- ]?virgin\b/gi,
  /\bunrefined\b/gi,
  /\bstone[- ]?ground\b/gi,
  /\bunbleached\b/gi,
  /\b(un)?enriched\b/gi,
  /\b(premium|fancy|gourmet|artisan|authentic|imported|traditional|classic|original|homestyle|quality|fresh|hand[- ]?picked|locally\s*grown|california|florida|alaskan|norwegian|atlantic|pacific|mediterranean|himalayan|fine|coarse|deluxe|signature)\b/gi,
  /\b(pitted|seedless|shelled|hulled|peeled|deveined|trimmed|individually\s*wrapped|resealable|easy\s*open|ready\s*to\s*cook|microwaveable)\b/gi,
  /\b(sliced|slivered|chopped|diced|halved|halves|cubed|chunks|florets|spears|wedges|cut|shredded|grated|crushed|minced|strips|fillets?|steaks?|chops?|cutlets?|tenders?|whole|boneless)\b/gi,
  /\b(bag|box|jar|can|bottle|pouch|carton|tub|pack|package|container|jug|tin)\b/gi,
];

const IMPLICIT_STATE_WORDS = new Set(["raw", "dry", "uncooked", "fresh"]);
const COOKED_WORDS = /\b(cooked|grilled|baked|roasted|boiled|steamed|fried|sauteed|braised|stewed|poached|rotisserie|smoked|cured|precooked|pre-cooked|fully cooked|ready to eat|heat and serve|canned|jarred|deli|lunch\s*meat)\b/i;
const FROZEN_WORDS = /\b(frozen)\b/i;
const DRIED_WORDS = /\b(dried|dehydrated|freeze[- ]?dried)\b/i;
const CANNED_WORDS = /\b(canned|in water|in oil|in brine|in syrup|in juice)\b/i;
const BABY_FOOD_BRAND_RE = /\b(gerber|beech[- ]?nut|earth'?s\s*best|plum\s*organics|happy\s*baby|happy\s*tot|once\s*upon\s*a\s*farm|sprout\s*organic|little\s*spoon|serenity\s*kids|parents?\s*choice|parent'?s\s*choice)\b/i;
const SPICE_BRAND_RE = /\b(mccormick|olde\s*thompson|simply\s*organic|spice\s*islands|badia|tone'?s|lawry'?s|frontier|morton\s*&\s*bassett|penzeys|spice\s*supreme|watkins|adams\s*reserve)\b/i;
const BROAD_NO_NUTRITION_NAMES = new Set(["cheese", "relish", "milk", "bread", "rice", "pasta", "oil", "sauce", "soup", "bean", "tea", "juice", "salad", "nut", "fruit", "vegetable", "meat", "fish"]);
const FRESH_HERB_RE = /^(dill|basil|parsley|cilantro|mint|thyme|rosemary|oregano|sage|chives|tarragon|marjoram)\b/i;
const CANNED_LIQUID_ING_RE = /\b(spring\s*water|in\s*water|water,\s*salt|salt,\s*water|vegetable\s*broth|chicken\s*broth|brine|soybean\s*oil|olive\s*oil|vegetable\s*oil)\b/i;

const SWEET_FLAVOR_ING_RE = /\b(sugar|cane sugar|corn syrup|high fructose|dextrose|maltodextrin|sucralose|aspartame|acesulfame|stevia|monk fruit|natural flavor|artificial flavor|cocoa|chocolate|vanilla extract|honey|maple syrup|agave|caramel color|strawberry|blueberry|raspberry|cinnamon)\b/i;

/** Plain foods whose own recipe normally includes added ingredients/flavors/salt/sugar. */
const MULTI_INGREDIENT_PLAIN_RE =
  /\b(bread|bagel|bun|roll|tortilla|pita|naan|cracker|chip|pretzel|cereal|granola|pasta|noodle|sauce|dressing|mayonnaise|mustard|ketchup|salsa|pesto|hummus|guacamole|soup|broth|stock|cheese|yogurt|kefir|butter|margarine|cream|tofu|tempeh|seitan|sausage|bacon|ham|salami|pepperoni|hot dog|jerky|pickle|olive|kimchi|sauerkraut|jam|jelly|chocolate|syrup|beer|wine|cider|vinegar|baking powder|miso|tahini|peanut butter|almond butter|cashew butter|sunflower|milk|almond milk|soy milk|coconut milk|oat milk|ice cream)\b/i;

type IndexedPlain = {
  food: PlainFood;
  versionId: string;
  allNames: string[];
  /** Stemmed normalized forms (exact and with implicit raw/dry stripped) */
  exactStemSets: string[][];
  implicitStemSets: string[][];
  /** Union of all stemmed words across name + aliases (for combinations like "large brown egg" or "sharp cheddar cheese") */
  unionStems: Set<string>;
  state: "raw" | "cooked" | "canned" | "frozen" | "dried" | "dry" | "roasted" | "none";
  isMultiIngredient: boolean;
  /** Keywords for fast candidate lookup */
  lookupKeys: string[];
};

function detectPlainState(name: string): IndexedPlain["state"] {
  const lower = name.toLowerCase();
  if (/\bcanned\b/.test(lower)) return "canned";
  if (/\bfrozen\b/.test(lower)) return "frozen";
  if (/\bdried\b/.test(lower)) return "dried";
  if (/\bdry\b/.test(lower)) return "dry";
  if (/\broasted\b/.test(lower)) return "roasted";
  if (/\b(cooked|grilled|baked|boiled|steamed|fried|rotisserie|poached|scrambled|hard-boiled)\b/.test(lower)) return "cooked";
  if (/\braw\b/.test(lower)) return "raw";
  return "none";
}

function cleanForPlainMatch(name: string, brand: string | null): string {
  let s = name;
  if (brand) {
    const escaped = brand.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    s = s.replace(new RegExp(`\\b${escaped}\\b`, "gi"), " ");
  }
  for (const re of NEUTRAL_PHRASES) s = s.replace(re, " ");
  return s.replace(/\s+/g, " ").trim();
}

function canonicalStemKey(list: string[]): string {
  return [...new Set(list)].sort().join(" ");
}

const GENERIC_LOOKUP_STOP = new Set([
  "raw", "cooked", "dry", "dried", "fresh", "frozen", "canned", "plain", "whole", "low", "fat",
  "free", "nonfat", "unsweetened", "salted", "unsalted", "light", "in", "and", "with", "of",
  "without", "red", "green", "white", "black", "brown", "yellow", "sweet", "ground", "large",
  "small", "medium", "natural", "organic", "roasted", "grilled", "baked", "boiled", "steamed",
  "skinless", "skin", "on", "boneless", "water", "oil", "milk", "1%", "2%", "0%", "4%", "5%",
]);

export type PlainMatch = {
  productId: string;
  barcodes: string[];
  productName: string;
  brand: string | null;
  plainId: string;
  plainName: string;
  matchKind: "exact_called" | "normalized_name";
  scans: number;
};

async function main() {
  const t0 = performance.now();
  const db = new Database(WORK_DB);
  db.run("PRAGMA cache_size = -131072");

  const mini = createMiniReader();
  const indexedPlains: IndexedPlain[] = [];
  const exactMap = new Map<string, IndexedPlain[]>();
  const implicitMap = new Map<string, IndexedPlain[]>();
  const keywordMap = new Map<string, IndexedPlain[]>();

  for (const food of PLAIN.values()) {
    const versionId = mini.registerFood(food.id, { quantity: 100, unit: "g" }, food.nutrients, food.sizes);
    const allNames = [food.name, ...food.aliases];
    const exactStemSets: string[][] = [];
    const implicitStemSets: string[][] = [];
    const unionStems = new Set<string>();
    const lookupKeys = new Set<string>();

    for (const nm of allNames) {
      const cleaned = cleanForPlainMatch(nm, null);
      const st = stems(cleaned);
      if (!st.length) continue;
      exactStemSets.push(st);
      for (const w of st) unionStems.add(w);
      const withoutImplicit = st.filter((w) => !IMPLICIT_STATE_WORDS.has(w));
      if (withoutImplicit.length > 0 && withoutImplicit.length < st.length) {
        implicitStemSets.push(withoutImplicit);
      }
      for (const w of st) {
        if (!GENERIC_LOOKUP_STOP.has(w)) lookupKeys.add(w);
      }
    }

    const entry: IndexedPlain = {
      food,
      versionId,
      allNames,
      exactStemSets,
      implicitStemSets,
      unionStems,
      state: detectPlainState(food.name),
      isMultiIngredient: MULTI_INGREDIENT_PLAIN_RE.test(food.name),
      lookupKeys: [...lookupKeys],
    };
    indexedPlains.push(entry);
  }

  for (const entry of indexedPlains) {
    for (const st of entry.exactStemSets) {
      const k = canonicalStemKey(st);
      const arr = exactMap.get(k) ?? [];
      if (!arr.includes(entry)) arr.push(entry);
      exactMap.set(k, arr);
    }
    for (const st of entry.implicitStemSets) {
      const k = canonicalStemKey(st);
      const arr = implicitMap.get(k) ?? [];
      if (!arr.includes(entry)) arr.push(entry);
      implicitMap.set(k, arr);
    }
    for (const kw of entry.lookupKeys) {
      const arr = keywordMap.get(kw) ?? [];
      if (!arr.includes(entry)) arr.push(entry);
      keywordMap.set(kw, arr);
    }
  }

  function stateCompatible(p: ProductRecord, plain: IndexedPlain): boolean {
    const productName = p.name;
    const categories = p.categories ?? [];
    if (p.brand && BABY_FOOD_BRAND_RE.test(p.brand)) return false;
    if (categories.some((c) => /\bbaby|infant|toddler\b/i.test(c))) return false;

    const hasCooked = COOKED_WORDS.test(productName);
    const hasFrozen = FROZEN_WORDS.test(productName);
    const hasDried = DRIED_WORDS.test(productName);
    const hasCanned = CANNED_WORDS.test(productName);

    // Dried spice jar must never match a fresh herb
    if (FRESH_HERB_RE.test(plain.food.name) && !/\bdried\b/i.test(plain.food.name)) {
      if ((p.serving && p.serving.quantity <= 3) || (p.brand && SPICE_BRAND_RE.test(p.brand)) || /\b(weed|flakes|ground|rubbed|crushed|dried|spice|seasoning)\b/i.test(productName)) {
        return false;
      }
    }

    switch (plain.state) {
      case "raw":
        if (hasCooked || hasCanned || hasDried) return false;
        // Canned fish/meat/beans packed in water/oil/broth are not raw
        if (p.ingredients && CANNED_LIQUID_ING_RE.test(p.ingredients) && /\b(tuna|salmon|chicken|turkey|beef|pork|sardine|mackerel|bean|pea|lentil|chickpea)\b/i.test(plain.food.name)) {
          return false;
        }
        return true;
      case "cooked":
        // Do not match raw/fresh/frozen uncooked meat or dry grains to cooked unless name/label proves cooked
        if (/\b(raw|uncooked|dry)\b/i.test(productName)) return false;
        return true;
      case "dry":
        if (hasCooked || hasCanned || hasFrozen) return false;
        return true;
      case "canned":
        if (/\b(raw|dry|dried|frozen)\b/i.test(productName)) return false;
        // Nutrition differences() separates canned beans/veg (~90 kcal) from dry (~340 kcal), so allow bare "Black Beans" when not raw/dry/frozen
        return true;
      case "frozen":
        if (hasCanned || hasDried) return false;
        return hasFrozen || /\bfrozen\b/i.test(categories.join(" "));
      case "dried":
        if (hasCanned || hasFrozen || /\b(raw|fresh)\b/i.test(productName)) return false;
        return hasDried || /\bdried\b/i.test(categories.join(" "));
      case "roasted":
        if (/\braw\b/i.test(productName)) return false;
        return true;
      default:
        // Plain food without explicit state: reject obviously transformed products
        if (hasDried && !/\b(raisin|prune|date|fig|spice|herb|tea|seed|nut|bean|oat|rice|pasta|flour|yeast|cocoa|coffee)\b/i.test(plain.food.name)) {
          return false;
        }
        return true;
    }
  }

  function ingredientsCompatible(p: ProductRecord, plain: IndexedPlain): boolean {
    if (!p.ingredients || plain.isMultiIngredient) return true;
    // Count comma-separated ingredients (outside parentheses)
    const stripped = p.ingredients.replace(/\([^)]*\)/g, "");
    const parts = stripped.split(",").map((s) => s.trim()).filter(Boolean);
    if (parts.length >= 4 && SWEET_FLAVOR_ING_RE.test(p.ingredients)) return false;
    // Reject obvious added sugar/flavorings on single-ingredient unsweetened plain foods
    if (parts.length >= 2 && /\b(natural flavor|artificial flavor|sucralose|aspartame|acesulfame|stevia|corn syrup|high fructose)\b/i.test(p.ingredients)) {
      return false;
    }
    if (parts.length >= 2 && /\b(cane sugar|sugar)\b/i.test(p.ingredients) && !/\b(sugar|honey|syrup|jam|jelly|candy|chocolate|sweetened|raisin|cranberr|dates?|molasses|ketchup|bbq|teriyaki|cereal)\b/i.test(plain.food.name)) {
      return false;
    }
    return true;
  }

  function labelFor(p: ProductRecord): Label | undefined {
    if (!Object.keys(p.nutrients).length) return undefined;
    if (p.serving && p.serving.quantity > 0) {
      const scale = p.serving.quantity / 100;
      const atServ = Object.fromEntries(
        Object.entries(p.nutrients).map(([k, v]) => [k, tidy(v * scale)]),
      );
      return { per: { quantity: p.serving.quantity, unit: p.serving.unit }, nutrients: atServ };
    }
    return { per: p.per, nutrients: p.nutrients };
  }

  console.log("[plain] Step 1: Matching products against 583 plain foods...");
  const matches: PlainMatch[] = [];
  const matchedProductIds = new Set<string>();
  const plainMatchCounts = new Map<string, number>();
  let nameMatchedButNutritionFailed = 0;
  let ambiguousDropped = 0;

  // For proposing missing plain foods, collect unmatched products with valid nutrition
  type UnmatchedItem = {
    id: string;
    brand: string;
    name: string;
    cleanKey: string;
    perUnit: "g" | "mL";
    nutrients: Nutrients;
    servingQty: number | null;
    servingText: string | null;
    scans: number;
  };
  const unmatchedByCleanKey = new Map<string, UnmatchedItem[]>();

  const stmt = db.query("SELECT json FROM products");
  for (const row of stmt.iterate() as Iterable<{ json: string }>) {
    const p = JSON.parse(row.json) as ProductRecord;
    const cleanedName = cleanForPlainMatch(p.name, p.brand);
    const prodStems = stems(cleanedName);
    if (!prodStems.length) continue;

    const exactKey = canonicalStemKey(prodStems);
    const directCandidates = exactMap.get(exactKey) ?? [];
    const implicitCandidates = implicitMap.get(exactKey) ?? [];

    // Also check union-of-aliases candidates (e.g. "large brown egg" -> Egg, "sharp cheddar cheese" -> Cheddar cheese, "2% reduced fat milk" -> Milk, 2%)
    const candSet = new Set<IndexedPlain>([...directCandidates, ...implicitCandidates]);
    if (prodStems.length >= 2 && prodStems.length <= 6) {
      const prodSet = new Set(prodStems);
      const checked = new Set<IndexedPlain>(candSet);
      for (const w of prodStems) {
        const list = keywordMap.get(w);
        if (!list) continue;
        for (const cand of list) {
          if (checked.has(cand)) continue;
          checked.add(cand);
          // Every word in the cleaned product name must appear in the plain food's own name/aliases union,
          // AND at least one of its aliases/names must be completely covered by the product name!
          if (!prodStems.every((pw) => cand.unionStems.has(pw))) continue;
          const coversOne =
            cand.exactStemSets.some((s) => s.every((sw) => prodSet.has(sw))) ||
            cand.implicitStemSets.some((s) => s.every((sw) => prodSet.has(sw)));
          if (coversOne) candSet.add(cand);
        }
      }
    }

    let matched: { plain: IndexedPlain; kind: "exact_called" | "normalized_name" } | null = null;
    if (candSet.size > 0) {
      const label = labelFor(p);
      const passing: { plain: IndexedPlain; called: boolean; direct: boolean }[] = [];

      for (const cand of candSet) {
        if (!stateCompatible(p, cand)) continue;
        if (!ingredientsCompatible(p, cand)) continue;

        const called = isCalled(p.name, [p.brand], cand.allNames);
        const direct = directCandidates.includes(cand);

        if (label) {
          const diffs = mini.differences(cand.versionId, label);
          if (typeof diffs === "string" || diffs.length > 0) continue;
          const proved = mini.proves(cand.versionId, label);
          if (!proved && !called) continue;
          passing.push({ plain: cand, called, direct });
        } else {
          // Product has no nutrition: only match strictly `isCalled`, never broad umbrella words ("cheese", "relish")
          // and never cooked grains/beans/meat unless product name explicitly says cooked!
          if (!called) continue;
          if (prodStems.length === 1 && BROAD_NO_NUTRITION_NAMES.has(prodStems[0]!)) continue;
          if (cand.state === "cooked" && !COOKED_WORDS.test(p.name)) continue;
          passing.push({ plain: cand, called: true, direct });
        }
      }

      if (passing.length === 1) {
        const win = passing[0]!;
        matched = { plain: win.plain, kind: win.called ? "exact_called" : "normalized_name" };
      } else if (passing.length > 1) {
        // Prefer exact_called + direct match, or default raw/dry state when product has no cooked words
        const exactDirect = passing.filter((x) => x.direct && x.called);
        if (exactDirect.length === 1) {
          matched = { plain: exactDirect[0]!.plain, kind: "exact_called" };
        } else {
          const rawOrDry = passing.filter((x) => x.plain.state === "raw" || x.plain.state === "dry");
          if (rawOrDry.length === 1 && !COOKED_WORDS.test(p.name)) {
            matched = { plain: rawOrDry[0]!.plain, kind: rawOrDry[0]!.called ? "exact_called" : "normalized_name" };
          } else {
            ambiguousDropped++;
          }
        }
      } else {
        nameMatchedButNutritionFailed++;
      }
    }

    if (matched) {
      matchedProductIds.add(p.id);
      matches.push({
        productId: p.id,
        barcodes: p.barcodes,
        productName: p.name,
        brand: p.brand,
        plainId: matched.plain.food.id,
        plainName: matched.plain.food.name,
        matchKind: matched.kind,
        scans: p.evidence.scans,
      });
      plainMatchCounts.set(matched.plain.food.id, (plainMatchCounts.get(matched.plain.food.id) ?? 0) + 1);
    } else if (p.nutrients.k !== undefined && prodStems.length >= 1 && prodStems.length <= 5) {
      // Candidate for missing plain food discovery
      const arr = unmatchedByCleanKey.get(exactKey);
      const item: UnmatchedItem = {
        id: p.id,
        brand: p.brand ?? "",
        name: p.name,
        cleanKey: exactKey,
        perUnit: p.per.unit,
        nutrients: p.nutrients,
        servingQty: p.serving?.quantity ?? null,
        servingText: p.serving?.text ?? null,
        scans: p.evidence.scans,
      };
      if (arr) arr.push(item);
      else unmatchedByCleanKey.set(exactKey, [item]);
    }
  }

  // Write plain_matches table + NDJSON
  db.run("DROP TABLE IF EXISTS plain_matches");
  db.run(`
    CREATE TABLE plain_matches (
      product_id TEXT PRIMARY KEY,
      plain_id TEXT NOT NULL,
      plain_name TEXT NOT NULL,
      match_kind TEXT NOT NULL
    );
    CREATE INDEX idx_pm_plain ON plain_matches (plain_id);
  `);
  const insPm = db.prepare("INSERT INTO plain_matches VALUES (?, ?, ?, ?)");
  const pmWriter = Bun.file(PLAIN_MATCHES_FILE).writer();
  db.transaction(() => {
    for (const m of matches) {
      insPm.run(m.productId, m.plainId, m.plainName, m.matchKind);
      pmWriter.write(JSON.stringify(m) + "\n");
    }
  })();
  await pmWriter.end();

  console.log(
    `[plain] Matched ${matches.length} products (${matches.reduce((s, m) => s + m.barcodes.length, 0)} barcodes) to ${plainMatchCounts.size}/${PLAIN.size} plain foods (${nameMatchedButNutritionFailed} name-matched but nutrition disagreed, ${ambiguousDropped} ambiguous)`,
  );

  // Step 2: Propose missing plain foods from frequent multi-brand clusters
  console.log("[plain] Step 2: Discovering missing plain food candidates...");

  type ProposedPlain = {
    key: string;
    suggestedName: string;
    productCount: number;
    agreeingCount: number;
    distinctBrands: number;
    totalScans: number;
    perUnit: "g" | "mL";
    medianNutrients: Nutrients;
    sizes: { name: string; grams?: number; milliliters?: number; count: number }[];
    sampleNames: string[];
  };

  const proposals: ProposedPlain[] = [];
  const LEAD_IDS = ["k", "p", "f", "606", "c", "291", "269", "307", "601", "301", "303", "306"] as const;

  for (const [key, items] of unmatchedByCleanKey) {
    if (items.length < 15) continue;
    const distinctBrands = new Set(items.map((x) => x.brand.toLowerCase()).filter(Boolean)).size;
    if (distinctBrands < 6) continue;

    // Pick dominant unit
    const gCount = items.filter((x) => x.perUnit === "g").length;
    const perUnit: "g" | "mL" = gCount >= items.length / 2 ? "g" : "mL";
    const unitItems = items.filter((x) => x.perUnit === perUnit);
    if (unitItems.length < 12) continue;

    // Find tightest agreeing nutrition cluster (greedy around median of leading macros)
    const medK = median(unitItems.map((x) => x.nutrients.k!));
    const pVals = unitItems.map((x) => x.nutrients.p).filter((v): v is number => v !== undefined);
    const fVals = unitItems.map((x) => x.nutrients.f).filter((v): v is number => v !== undefined);
    const cVals = unitItems.map((x) => x.nutrients.c).filter((v): v is number => v !== undefined);
    const center: Nutrients = {
      k: medK,
      ...(pVals.length ? { p: median(pVals) } : {}),
      ...(fVals.length ? { f: median(fVals) } : {}),
      ...(cVals.length ? { c: median(cVals) } : {}),
    };

    // Keep items agreeing within 15% + rounding (so flavored/light outliers don't pollute the median)
    const agreeing = unitItems.filter((x) => {
      if (alike(x.nutrients, center)) return true;
      const kOk = Math.abs(x.nutrients.k! - center.k!) <= Math.max(15, 0.15 * Math.max(x.nutrients.k!, center.k!));
      const pOk = center.p === undefined || x.nutrients.p === undefined || Math.abs(x.nutrients.p - center.p) <= Math.max(2, 0.15 * Math.max(x.nutrients.p, center.p));
      const fOk = center.f === undefined || x.nutrients.f === undefined || Math.abs(x.nutrients.f - center.f) <= Math.max(2, 0.15 * Math.max(x.nutrients.f, center.f));
      const cOk = center.c === undefined || x.nutrients.c === undefined || Math.abs(x.nutrients.c - center.c) <= Math.max(2, 0.15 * Math.max(x.nutrients.c, center.c));
      return kOk && pOk && fOk && cOk;
    });

    const agreeingBrands = new Set(agreeing.map((x) => x.brand.toLowerCase()).filter(Boolean)).size;
    if (agreeing.length < 12 || agreeingBrands < 5 || agreeing.length / unitItems.length < 0.45) continue;

    // Compute median of each nutrient across agreeing labels
    const medianNutrients: Nutrients = {};
    for (const nid of LEAD_IDS) {
      const vals = agreeing.map((x) => x.nutrients[nid]).filter((v): v is number => v !== undefined);
      if (vals.length >= Math.max(3, agreeing.length * 0.4)) {
        medianNutrients[nid] = tidy(median(vals));
      }
    }

    // Most common clean display name
    const nameFreq = new Map<string, number>();
    for (const x of agreeing) {
      const n = cleanForPlainMatch(x.name, x.brand);
      if (n) nameFreq.set(n, (nameFreq.get(n) ?? 0) + 1);
    }
    const suggestedName = [...nameFreq].sort((a, b) => b[1] - a[1])[0]?.[0] ?? key;

    // Extract usual serving sizes and weights
    const sizeBuckets = new Map<string, number[]>();
    const unitWordRe = /\b(stick|piece|slice|cup|tbsp|tablespoon|tsp|teaspoon|can|bottle|bar|cookie|cracker|tortilla|patty|link|egg|scoop|pouch|container|packet|serving)\b/i;
    for (const x of agreeing) {
      if (!x.servingQty || x.servingQty <= 0) continue;
      const m = x.servingText ? unitWordRe.exec(x.servingText) : null;
      const w = m ? m[1]!.toLowerCase().replace("tablespoon", "tbsp").replace("teaspoon", "tsp") : "serving";
      // Check for count prefix like "2 sticks" or "1/2 cup"
      let denom = 1;
      if (m && x.servingText) {
        const before = x.servingText.slice(0, m.index).trim();
        const frac = /(\d+)\s*\/\s*(\d+)$/.exec(before);
        const num = /(\d+(?:\.\d+)?)$/.exec(before);
        if (frac) denom = Number(frac[1]) / Number(frac[2]);
        else if (num) denom = Number(num[1]);
        if (!(denom > 0 && denom <= 20)) denom = 1;
      }
      const perOne = x.servingQty / denom;
      const arr = sizeBuckets.get(w) ?? [];
      arr.push(perOne);
      sizeBuckets.set(w, arr);
    }
    const sizes = [...sizeBuckets]
      .filter(([, vals]) => vals.length >= Math.max(2, agreeing.length * 0.1))
      .sort((a, b) => b[1].length - a[1].length)
      .slice(0, 3)
      .map(([name, vals]) => ({
        name,
        ...(perUnit === "mL" ? { milliliters: Math.round(median(vals)) } : { grams: Math.round(median(vals)) }),
        count: vals.length,
      }));

    proposals.push({
      key,
      suggestedName,
      productCount: unitItems.length,
      agreeingCount: agreeing.length,
      distinctBrands: agreeingBrands,
      totalScans: agreeing.reduce((s, x) => s + x.scans, 0),
      perUnit,
      medianNutrients,
      sizes,
      sampleNames: [...new Set(agreeing.slice(0, 5).map((x) => `${x.brand ? x.brand + " " : ""}${x.name}`))],
    });
  }

  proposals.sort((a, b) => b.distinctBrands - a.distinctBrands || b.agreeingCount - a.agreeingCount);
  await Bun.write(PROPOSED_PLAIN_FILE, JSON.stringify(proposals.slice(0, 200), null, 2));

  console.log(`[plain] Found ${proposals.length} candidate missing plain foods (saved top 200 to ${PROPOSED_PLAIN_FILE})`);
  console.log("Top 25 matched plain foods:");
  for (const [id, cnt] of [...plainMatchCounts].sort((a, b) => b[1] - a[1]).slice(0, 25)) {
    console.log(`  ${String(cnt).padStart(5)}  ${PLAIN.get(id)?.name}`);
  }
  console.log("\nTop 40 proposed missing plain foods:");
  for (const p of proposals.slice(0, 40)) {
    const sz = p.sizes.map((s) => `${s.name}=${s.grams ?? s.milliliters}${p.perUnit}`).join(", ");
    console.log(
      `  [${p.agreeingCount}/${p.productCount} across ${p.distinctBrands} brands, ${p.totalScans} scans] ${p.suggestedName} | k=${p.medianNutrients.k} p=${p.medianNutrients.p ?? "-"} f=${p.medianNutrients.f ?? "-"} c=${p.medianNutrients.c ?? "-"} | ${sz}`,
    );
  }
  db.close();
  console.log(`[plain] Done in ${((performance.now() - t0) / 1000).toFixed(1)}s`);
}

if (import.meta.main) await main();
