#!/usr/bin/env bun
/** Builds `out/products.ndjson` (matching `contract.md` and `Product` in `database.ts`) from `stage/work.sqlite` and `reading/`. */
import { Database } from "bun:sqlite";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { density } from "../../shared/food/food";
import type { Nutrients } from "../../shared/food/nutrients";
import { Product } from "../../server/src/food/database";
import { PLAIN, packageId, type PlainFood } from "../../server/src/food/find";
import { contradiction, countsTheSame, type Label } from "../../server/src/food/label";
import { stems } from "../../server/src/food/words";
import {
  brandCollapseKey, checkLabelContradiction, chooseBestName, cleanBrand, cleanServingText, fixSolidAsMl, hasUsableName, isForeignOffTaggedUs,
  isNonFood, isStaleProduct, isSupplement, mergeNutrition, normalizeLiquidUnit, normalizeServingQty, parseServingCount,
  pickCleanIngredients, printedNum, rescaleAllByServing, rescaleMacrosByServing, usStoreBarcode,
  type DropReason, type MergedNutrition, type SourceRecord,
} from "./clean";
import { inferOffUnit, isSolidName, LIQUID_CAT_RE } from "./ingest";
import {
  DROPPED_NOT_US_GZ, NEW_NAMES_FILE, OUT_DIR, READING_DONE_DIR, READING_ROUND2_DIR, READING_TODO_DIR, SALT_TWINS_FILE, STAGE_DIR, WORK_DB,
  openGzipWriter, openNdjsonWriter, parsePackageSize, tidy,
} from "./lib";
import { problem } from "./release";

type PlainEntry = PlainFood & { density: number };
const PLAIN_BY_ID = new Map<string, PlainEntry>([...PLAIN.values()].map((p) => [p.id, { ...p, density: density(p.sizes, "") ?? 1 }]));
const SALT_TWINS = new Map<string, string>();
if (existsSync(SALT_TWINS_FILE)) {
  for (const raw of readFileSync(SALT_TWINS_FILE, "utf8").split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const [a, b] = line.split("\t").map((s) => s.trim());
    if (a && b && PLAIN_BY_ID.has(a) && PLAIN_BY_ID.has(b)) { SALT_TWINS.set(a, b); SALT_TWINS.set(b, a); }
  }
}
const NEW_NAMES = new Map<string, string>();
if (existsSync(NEW_NAMES_FILE)) {
  for (const raw of readFileSync(NEW_NAMES_FILE, "utf8").split("\n").slice(1)) {
    const line = raw.replace(/\r$/, "").trim();
    if (!line || line.startsWith("#")) continue;
    const [name, id] = line.split("\t").map((s) => s.trim());
    if (name && id && (id === "none" || PLAIN_BY_ID.has(id))) NEW_NAMES.set(name, id);
  }
}

/** Mirrors `isCalled` in `server/src/food/label.ts` as an O(1) lookup table, excluding ambiguous bare nouns for unscanned auto-matching. */
const SAME_WORDS = new Set("organic pure large fresh raw whole grade a extra jumbo boneless skinless peeled pitted free range cage purified drinking 100 riced petite halves pieces kernels".split(" "));
const AMBIGUOUS_EXACT = new Set("cheese tortilla bread cracker chip bean oil milk yogurt sauce soup pasta rice juice salad sausage salami".split(" "));
const FLAVOR_BRAND_RE = /\b(bbq|barbecue|ranch|honey|jalape[nñ]o|garlic|cheese|cheddar|buffalo|teriyaki|chipotle|maple|chocolate|vanilla|cinnamon|sour\s+cream|chili|spicy|bacon|onion)\b/i;
const SEASONED_ING_RE = /\b(monosodium\s+glutamate|maltodextrin|sodium\s+diacetate|malic\s+acid|artificial\s+flavor|natural\s+flavor|port\s+wine|barbecue|teriyaki|jalapeno|chipotle|sriracha|garlic\s+(?:powder|oil)|onion\s+powder)\b/i;
const SEASONED_PLAIN_RE = /\b(mustard|ketchup|salsa|dressing|sauce|sausage|pepperoni|salami|hot\s+dog|chorizo|bacon|ham|jerky|pickle|kimchi|relish|guacamole|hummus|broth|soup|crackers?|chips?|pretzels?)\b/i;
const plainly = (text: string) => stems(text).filter((w) => !SAME_WORDS.has(w)).join(" ");
const EXACT_PLAIN = new Map<string, string | null>();
for (const pf of PLAIN_BY_ID.values()) for (const label of [pf.name, ...pf.aliases]) {
  const k = plainly(label);
  if (!k || AMBIGUOUS_EXACT.has(k)) continue;
  const prev = EXACT_PLAIN.get(k);
  EXACT_PLAIN.set(k, prev === undefined ? pf.id : prev === pf.id ? pf.id : null);
}
function exactPlainId(name: string, brand: string | null, ingredients?: string): string | undefined {
  const full = plainly(name), bStems = brand ? stems(brand).join(" ") : "";
  const noBrand = bStems ? plainly(` ${stems(name).join(" ")} `.replace(` ${bStems} `, " ").trim()) : full;
  const hits = new Set<string>();
  for (const k of [full, noBrand]) { const id = EXACT_PLAIN.get(k); if (id === null) return undefined; if (id) hits.add(id); }
  if (hits.size !== 1) return undefined;
  const id = [...hits][0]!;
  const pf = PLAIN_BY_ID.get(id)!;
  if (brand && FLAVOR_BRAND_RE.test(brand) && !FLAVOR_BRAND_RE.test(pf.name)) return undefined;
  if (ingredients && SEASONED_ING_RE.test(ingredients) && !SEASONED_PLAIN_RE.test(pf.name)) return undefined;
  if (ingredients && /\bhoney\b/i.test(ingredients) && !/\bhoney\b/i.test(pf.name)) return undefined;
  return id;
}

type InternalProduct = {
  barcodes: string[]; name: string; shortName?: string; brand: string | null;
  perUnit: "g" | "mL"; nutrients100: Nutrients; macrosRescaled: boolean;
  serving: { quantity: number; unit: "g" | "mL"; text?: string } | null;
  packages: Record<string, { grams?: number; milliliters?: number }>;
  ingredients?: string; parts?: Product["parts"]; plainCand?: string; fromNewName?: string;
  source: "open_food_facts" | "usda"; scans: number; hasImage: boolean; date: string;
  droppedReason?: DropReason;
  /** A reader gave the brand, so its spelling wins over the more common one. */
  brandRead?: boolean;
  /** What the source that wasn't taken says, when valid. */
  other?: MergedNutrition["other"];
};

type OffRow = { code: string; barcode_id: string | null; barcode_kind: string; item_code: string | null; name: string; generic_name: string; brand: string; brand_owner: string; quantity: string; product_quantity: number | null; serving_size: string; serving_quantity: number | null; ingredients: string; categories: string; countries_tags: string; scans: number; has_image: number; created_at: string; modified_at: string; modified_by: string; creator: string; nutrients_json: string };
type UsdaRow = { fdc_id: number; gtin_raw: string; barcode_id: string | null; barcode_kind: string; item_code: string | null; rev_rank: number; description: string; brand_owner: string; brand_name: string; subbrand_name: string; ingredients: string; serving_size: number | null; per_unit: "g" | "mL"; household_serving: string; category: string; package_weight: string; modified_date: string; available_date: string; publication_date: string; discontinued_date: string; nutrients_json: string };

const PRINTS_SERVINGS = /^(00|01[0-3]|04099100)/;
const NON_PLAIN_BRAND_RE = /\b(goldfish|chex\s*mix|m&m'?s?|nutella|hi-?chew|nutri-?grain|miss\s+vickie'?s?|popchips|popcorners|doritos|cheetos|oreo|pringles|lay'?s?|arizona|gatorade|monster|red\s+bull|skittles|snickers|reese'?s?|kit\s*kat|rxbar|iqbar|barebells|quest|clif|larabar)\b/i;
const FORM_WORDS = new Set("bar bite chip cracker snack cereal drink beverage candy treat mix cut sliced slice shredded grated chunk diced chopped cubed halved peeled pitted crumbled".split(" "));
const HARMLESS_WORDS = new Set([
  ...FORM_WORDS,
  ..."all and the of in with for to a an by 100 organic original classic natural pure real authentic traditional premium gourmet select choice prime grade usda certified kosher simply signature deluxe quality finest best brand style flavor flavored taste recipe artisan craft imp imported blend ready eat go chewy energy protein boneless skinless large pack multipack package individually wrapped single serve serving size family party value bonus club bulk mega giant jumbo king share bottle can pouch bag box jar tub carton container tray tin case count".split(" "),
]);

/** A product's emitted label (`per` + printed nutrients), used by `countsTheSame` and `contradiction`. */
function productLabel(p: Pick<InternalProduct, "barcodes" | "source" | "perUnit" | "serving" | "nutrients100">): Label {
  const perServing = Boolean(p.serving && p.serving.quantity > 0 && (p.source === "usda" || p.barcodes.some((b) => PRINTS_SERVINGS.test(b) || !/^\d+$/.test(b))));
  const per = perServing ? { quantity: p.serving!.quantity, unit: p.serving!.unit } : { quantity: 100, unit: p.perUnit };
  const nutrients = perServing
    ? Object.fromEntries(Object.entries(p.nutrients100).map(([id, v]) => [id, printedNum((v * per.quantity) / 100)]))
    : p.nutrients100;
  return { per, nutrients };
}

/** Per `contract.md`: serving amount for comparing a product against a plain food (no serving uses largest size ≤ 100 g when first < 15 g). */
function plainServingAmount(pf: PlainEntry, perUnit: "g" | "mL", servingQty: number | null): number {
  const firstG = pf.sizes[0]?.grams ?? 100;
  const scale = perUnit === "mL" ? pf.density : 1;
  if (!servingQty || servingQty <= 0) {
    const noServG = firstG < 15 ? Math.max(firstG, ...pf.sizes.map((s) => s.grams ?? 0).filter((g) => g > 0 && g <= 100)) : firstG;
    return noServG / scale;
  }
  const first = firstG / scale;
  return servingQty < 15 && servingQty < first / 2 ? first : servingQty;
}

const plainLabel = (pf: PlainEntry, unit: "g" | "mL"): Label =>
  ({ per: { quantity: unit === "mL" ? 100 / pf.density : 100, unit }, nutrients: pf.nutrients });

const MACRO_KEYS = ["k", "p", "f", "c"] as const;
const SUB_DROP = ["269", "291", "606"] as const;
const SUB_FILL = new Set(["269", "291", "606", "307"]);
const macroLabel = (l: Label): Label => ({
  per: l.per,
  nutrients: Object.fromEntries(MACRO_KEYS.flatMap((id) => (l.nutrients[id] === undefined ? [] : [[id, l.nutrients[id]!]]))),
});

/**
 * Matches a product label against a plain food via `countsTheSame`, preferring the closer-sodium salt twin whenever
 * a salt twin exists and fits, or leaving out one far-off subnutrient (sugar, fiber, or saturated fat) when macros fit.
 */
const UNSALTED_PLAIN_RE = /\b(unsalted|no\s+salt\s+added|salt\s+free|low\s+sodium)\b/i;
const SALT_ING_RE = /\b(?:sea\s+|kosher\s+|himalayan\s+|pink\s+)?salt\b/i;
function matchPlainWithTwin(lbl: Label | null, servingQty: number | null, plainCand: string, name = "", ingredients = ""): { plain?: string; like?: string; twinSwapped?: boolean; dropNutrient?: string } {
  const pf = PLAIN_BY_ID.get(plainCand)!;
  if (!lbl) return { plain: plainCand };
  const unit = lbl.per.unit as "g" | "mL", q = plainServingAmount(pf, unit, servingQty), pfLbl = plainLabel(pf, unit);
  const twinId = SALT_TWINS.get(plainCand);
  const twin = twinId ? PLAIN_BY_ID.get(twinId)! : undefined;
  const hasAddedSalt = Boolean(ingredients) && SALT_ING_RE.test(ingredients) && !UNSALTED_PLAIN_RE.test(name);
  const fitsMain = countsTheSame(lbl, pfLbl, q);
  if (fitsMain) {
    // If ingredients explicitly list salt (and product name isn't unsalted/no-salt-added), never settle on an unsalted/no-salt-added plain food when the salted twin fits.
    if (twin && hasAddedSalt && UNSALTED_PLAIN_RE.test(pf.name) && !UNSALTED_PLAIN_RE.test(twin.name)) {
      if (countsTheSame(lbl, plainLabel(twin, unit), plainServingAmount(twin, unit, servingQty))) return { plain: twinId, twinSwapped: true };
    }
    // When both salted and unsalted twins pass the 150 mg sodium tolerance (e.g. 32 g peanut butter), pick the twin closer to the product's sodium — unless added salt in ingredients forbids swapping to unsalted.
    if (twin && !(hasAddedSalt && UNSALTED_PLAIN_RE.test(twin.name)) && lbl.nutrients["307"] !== undefined && pf.nutrients["307"] !== undefined && twin.nutrients["307"] !== undefined) {
      const prodNa100 = (lbl.nutrients["307"] * 100) / lbl.per.quantity;
      const dMain = Math.abs(prodNa100 - pf.nutrients["307"]);
      const dTwin = Math.abs(prodNa100 - twin.nutrients["307"]);
      if (dTwin + 50 < dMain && countsTheSame(lbl, plainLabel(twin, unit), plainServingAmount(twin, unit, servingQty))) {
        return { plain: twinId, twinSwapped: true };
      }
    }
    return { plain: plainCand };
  }
  if (twin && !(hasAddedSalt && UNSALTED_PLAIN_RE.test(twin.name)) && lbl.nutrients["307"] !== undefined) {
    const noNa = { ...lbl.nutrients }; delete noNa["307"];
    if (countsTheSame({ per: lbl.per, nutrients: noNa }, pfLbl, q) && countsTheSame(lbl, plainLabel(twin, unit), plainServingAmount(twin, unit, servingQty)))
      return { plain: twinId, twinSwapped: true };
  }
  if (MACRO_KEYS.every((id) => lbl.nutrients[id] !== undefined)) {
    const tryDrop = (target: PlainEntry, id: string, swapped: boolean) => {
      const tq = plainServingAmount(target, unit, servingQty), tLbl = plainLabel(target, unit);
      for (const bad of SUB_DROP) {
        if (lbl.nutrients[bad] === undefined) continue;
        const trimmed = { ...lbl.nutrients }; delete trimmed[bad];
        if (!contradiction({ per: lbl.per, nutrients: trimmed }) && countsTheSame({ per: lbl.per, nutrients: trimmed }, tLbl, tq))
          return { plain: id, dropNutrient: bad, ...(swapped && { twinSwapped: true }) };
      }
      return undefined;
    };
    const dropped = tryDrop(pf, plainCand, false) ?? (twin ? tryDrop(twin, twinId!, true) : undefined);
    if (dropped) return dropped;
  }
  return { like: plainCand };
}

const offToSource = (r: OffRow, brand: string): SourceRecord => {
  const name = r.name || r.generic_name;
  const rawServ = r.serving_quantity && r.serving_quantity > 0 && r.serving_quantity <= 1500 ? r.serving_quantity : null;
  const serv = normalizeServingQty(rawServ, r.serving_size, name);
  const nutrients = JSON.parse(r.nutrients_json) as Nutrients;
  let perUnit = inferOffUnit(r.serving_size, r.quantity, r.categories, name);
  // 14 mL on oil is 14 g (1 tbsp = 15 mL ≈ 14 g) typed with the wrong unit in OFF
  if (perUnit === "mL" && serv === 14 && /\boil\b/i.test(name)) perUnit = "g";
  else perUnit = normalizeLiquidUnit(perUnit, serv, r.serving_size, name, brand, r.categories, "off");
  perUnit = fixSolidAsMl(perUnit, nutrients, name, brand);
  return {
    source: "off", date: (r.modified_at || r.created_at || "").slice(0, 10), perUnit, servingQty: serv,
    servingText: r.serving_size?.trim() || undefined,
    nutrients, name, brand, ingredients: r.ingredients, categories: r.categories,
    modifiedBy: r.modified_by,
    isStaleUsdaCopy: r.scans === 0 && r.has_image === 0 && /^(usda-ndb-import|org-database-usda|org-usda-test)$/i.test(r.creator),
  };
};
const usdaToSource = (r: UsdaRow, brand: string): SourceRecord => {
  const nutrients = JSON.parse(r.nutrients_json) as Nutrients;
  let perUnit: "g" | "mL" = r.per_unit === "mL" && (!isSolidName(r.description) || LIQUID_CAT_RE.test(r.category)) ? "mL" : "g";
  const rawServ = r.serving_size && r.serving_size > 0 && r.serving_size <= 1500 ? r.serving_size : null;
  const serv = normalizeServingQty(rawServ, r.household_serving, r.description);
  perUnit = normalizeLiquidUnit(perUnit, serv, r.household_serving, r.description, brand, r.category, "usda");
  perUnit = fixSolidAsMl(perUnit, nutrients, r.description, brand);
  return {
    source: "usda", date: (r.modified_date || r.available_date || r.publication_date || "").slice(0, 10),
    perUnit, servingQty: serv, servingText: r.household_serving?.trim() || undefined,
    nutrients, name: r.description, brand, ingredients: r.ingredients, categories: r.category,
  };
};
const ZERO_CAL_OK_RE = /\b(water|sparkling|seltzer|club\s+soda|tonic|coffee|espresso|tea\b|matcha|diet|zero\s+sugar|sugar\s+free|unsweetened|vinegar|salt|pepper|spice|seasoning|herb|cinnamon|garlic\s+powder|onion\s+powder|paprika|cumin|oregano|basil|thyme|turmeric|ginger|stevia|monk\s+fruit|splenda|sweetener|sucralose|aspartame|erythritol|allulose|extract|mustard|hot\s+sauce|cooking\s+spray|la\s*croix|bubly|waterloo|spindrift|perrier|topo\s+chico|san\s+pellegrino|liquid\s+death|poland\s+spring|dasani|aquafina|smartwater|evian|fiji|folgers|maxwell|starbucks|dunkin|lavazza|peet'?s|nescafe|lipton|twining|celestial|tazo|bigelow|yogi|harney)\b/i;
const hasNutrients = (n: Nutrients, serv: number | null, name = "", brand = "") => {
  const vals = Object.values(n);
  if (!vals.length) return false;
  if (Boolean(serv) || vals.some((v) => v > 0)) return true;
  return n.k === 0 && n.p === 0 && n.f === 0 && n.c === 0 && ZERO_CAL_OK_RE.test(`${brand} ${name}`);
};

function pickPackage(off: OffRow | null, usda: UsdaRow | null, unit: "g" | "mL", serv: number | null): { grams?: number; milliliters?: number } | undefined {
  const raw = usda?.package_weight || off?.quantity || "";
  let net = parsePackageSize(raw, unit);
  if (!net && off?.product_quantity && off.product_quantity > 0 && (!serv || off.product_quantity > serv * 1.02)) net = tidy(off.product_quantity);
  if (net && serv && net <= serv * 1.02 && !/\b(can|bottle|container|package|pack|packet|pouch|bag|bar|box|carton|tub|jar|cup|pint|quart|gallon)s?\b/i.test(`${raw} ${off?.serving_size ?? ""} ${usda?.household_serving ?? ""}`)) net = undefined;
  return net ? (unit === "mL" ? { milliliters: net } : { grams: net }) : undefined;
}

const normForStems = (name: string) =>
  name.replace(/\b(oat|almond|coconut|soy|cashew|hemp|rice|pea)milks?\b/gi, "$1 milk").replace(/\bprotien\b/gi, "protein").replace(/\bcereal\s+bars?\b/gi, "cerealbar");

const stripBrandStems = (name: string, brand?: string | null, altBrand?: string | null) => {
  let text = ` ${stems(normForStems(name)).join(" ")} `;
  for (const b of [brand, altBrand]) {
    const bs = b ? stems(b).join(" ") : "";
    if (bs) text = text.replaceAll(` ${bs} `, " ");
  }
  return text.trim().split(" ").filter(Boolean);
};

const nameGroupStems = (name: string, brand?: string | null, altBrand?: string | null) => {
  const raw = [...new Set(stripBrandStems(name, brand, altBrand))];
  const kept = raw.filter((w) => !HARMLESS_WORDS.has(w));
  return (kept.length ? kept : raw.length ? raw : [...new Set(stems(name))]).sort();
};
const formWordsOf = (name: string, brand?: string | null, altBrand?: string | null) =>
  new Set(stripBrandStems(name, brand, altBrand).filter((w) => FORM_WORDS.has(w)));
const formsConflict = (a: Set<string>, b: Set<string>) =>
  [...a].some((w) => !b.has(w)) && [...b].some((w) => !a.has(w));
const decisionKey = (name: string, brand: string | null) => `${stems(name).join(" ")}|${brandCollapseKey(brand)}`;

const VARIANT_GUARD = new Set("protein zero diet light lite low reduced nonfat fat free sugar unsweetened sweetened salted unsalted mini extra double keto decaf caffeinated".split(" "));
const variantTokens = (name: string) => new Set(stems(name).filter((w) => VARIANT_GUARD.has(w)));
const variantsDiffer = (a: string, b: string) => {
  const va = variantTokens(a), vb = variantTokens(b);
  return [...va].some((w) => !vb.has(w)) || [...vb].some((w) => !va.has(w));
};

function canCollapse(a: InternalProduct, b: InternalProduct, fromReader = false): boolean {
  if (!Object.keys(a.nutrients100).length || !Object.keys(b.nutrients100).length) {
    return fromReader || !variantsDiffer(a.name, b.name);
  }
  const la = macroLabel(productLabel(a)), lb = macroLabel(productLabel(b));
  const sa = a.serving?.quantity ?? 0, sb = b.serving?.quantity ?? 0;
  // Prefer the smaller valid serving (>=15) when comparing two packages so one huge outlier serving doesn't magnify rounding.
  const validS = [sa, sb].filter((x) => x >= 15 && x <= 360);
  const q = validS.length ? Math.min(...validS) : Math.max(sa, sb) || 100;
  if (la.per.unit === lb.per.unit) return countsTheSame(la, lb, q);
  // Allow g vs mL reconciliation for liquids/oils/sauces (~1 g/mL, or ~0.92 g/mL for oil)
  const oil = /\boil\b/i.test(`${a.name} ${b.name}`);
  const toG = (l: Label): Label => l.per.unit === "g" ? l : { per: { quantity: l.per.quantity * (oil ? 0.92 : 1), unit: "g" }, nutrients: l.nutrients };
  return countsTheSame(toG(la), toG(lb), q);
}

function mergeGroup(list: InternalProduct[], canonicalBrand?: string | null, preferred?: InternalProduct): InternalProduct {
  list.sort((a, b) =>
    Number(b === preferred) - Number(a === preferred) ||
    b.scans - a.scans || Number(Object.keys(b.nutrients100).length > 0) - Number(Object.keys(a.nutrients100).length > 0) ||
    Number(b.hasImage) - Number(a.hasImage) || b.date.localeCompare(a.date) || a.barcodes[0]!.localeCompare(b.barcodes[0]!),
  );
  const p = list[0]!;
  const freshUsda = (x: InternalProduct) => Number(x.source === "usda" && x.date >= "2022");
  const servRank = (x: InternalProduct) => Math.min(x.serving?.quantity ?? 0, 15);
  const numOk = (x: InternalProduct) => Object.keys(x.nutrients100).length > 0 && !contradiction(productLabel(x));
  const numList = list.filter(numOk).sort((a, b) =>
    Number(b === preferred) - Number(a === preferred) ||
    servRank(b) - servRank(a) || freshUsda(b) - freshUsda(a) || b.date.localeCompare(a.date) ||
    Number(b.source === "usda") - Number(a.source === "usda") || b.scans - a.scans || a.barcodes[0]!.localeCompare(b.barcodes[0]!),
  );
  const nWin = numList[0] ?? list.find((x) => Object.keys(x.nutrients100).length > 0) ?? p;
  const barcodes = [...new Set(list.flatMap((x) => x.barcodes))].sort();
  const packages: Record<string, { grams?: number; milliliters?: number }> = {};
  const nutrients100: Nutrients = { ...nWin.nutrients100 };
  const serv = list.find((x) => x.serving && x.serving.unit === nWin.perUnit)?.serving ?? list.find((x) => x.serving)?.serving ?? null;
  for (const x of list) Object.assign(packages, x.packages);
  for (const x of numList.slice(1)) if (x.perUnit === nWin.perUnit) {
    for (const [id, v] of Object.entries(x.nutrients100)) {
      const cur = nutrients100[id];
      if (cur !== undefined && !(cur === 0 && v > 0 && SUB_FILL.has(id))) continue;
      if ((id === "606" && (nutrients100.f ?? 0) === 0) || ((id === "269" || id === "291") && (nutrients100.c ?? 0) === 0) || (id === "539" && (nutrients100["269"] ?? 0) === 0)) continue;
      const cand = { ...nutrients100, [id]: v };
      if (!checkLabelContradiction(cand, nWin.perUnit, serv?.quantity ?? null, p.name)) nutrients100[id] = v;
    }
  }
  const plainHolder = list.find((x) => x.plainCand && x.plainCand !== "none") ?? list.find((x) => x.plainCand);
  return {
    barcodes, name: p.name, shortName: p.shortName ?? list.find((x) => x.shortName)?.shortName,
    brand: canonicalBrand !== undefined ? canonicalBrand : p.brand, perUnit: nWin.perUnit, nutrients100, macrosRescaled: nWin.macrosRescaled,
    serving: serv, packages,
    ingredients: list.find((x) => x.source === "usda" && x.ingredients)?.ingredients ?? p.ingredients ?? list.find((x) => x.ingredients)?.ingredients,
    parts: p.parts ?? list.find((x) => x.parts)?.parts, plainCand: plainHolder?.plainCand, fromNewName: plainHolder?.fromNewName,
    source: nWin.source, scans: list.reduce((s, x) => s + x.scans, 0),
    hasImage: list.some((x) => x.hasImage), date: list.reduce((d, x) => (x.date > d ? x.date : d), p.date),
  };
}

type ReadingFact = { file: string; line: number; barcode: string; field: string; value: string; round2?: boolean };
const VALID_FIELDS = new Set(["plain", "new", "name", "short", "brand", "same", "same_force", "not_same", "drop", "numbers", "parts"]);

function parseParts(raw: string): Product["parts"] | string {
  let arr: unknown;
  try { arr = JSON.parse(raw); } catch { return "invalid JSON"; }
  if (!Array.isArray(arr)) return "parts must be an array";
  const out: NonNullable<Product["parts"]> = [];
  for (const item of arr) {
    if (!item || typeof item !== "object") return "part must be an object";
    const o = item as Record<string, unknown>;
    if (typeof o.name !== "string" || !o.name.trim()) return "part missing name";
    if (typeof o.grams !== "number" || !Number.isFinite(o.grams) || o.grams <= 0) return "part invalid grams";
    if (typeof o.counted !== "boolean") return "part missing boolean counted";
    if (o.closest !== undefined && (typeof o.closest !== "string" || !PLAIN_BY_ID.has(o.closest))) return `unknown part closest id: ${String(o.closest)}`;
    out.push({ name: o.name.trim(), ...(typeof o.closest === "string" && { closest: o.closest }), grams: tidy(o.grams), counted: o.counted });
  }
  return out;
}

/** Median kcal/100 of non-flagged products sharing similar content stems (for `numbers wrong` whole-serving recovery). */
function buildPeerIndex(records: InternalProduct[], badSet: Set<InternalProduct>) {
  const byStem = new Map<string, InternalProduct[]>();
  for (const r of records) {
    if (badSet.has(r) || r.droppedReason || r.nutrients100.k === undefined) continue;
    for (const s of nameGroupStems(r.name)) (byStem.get(s) ?? byStem.set(s, []).get(s)!).push(r);
  }
  return (rec: InternalProduct, overrideName?: string): { median: number; peers: number } | null => {
    const qs = nameGroupStems(overrideName || rec.name);
    if (!qs.length) return null;
    const minShare = qs.length >= 2 ? 2 : 1;
    const counts = new Map<InternalProduct, number>();
    for (const s of qs) {
      const list = byStem.get(s);
      if (!list || (qs.length >= 2 && list.length > 60000)) continue;
      for (const p of list) if (p !== rec && p.perUnit === rec.perUnit) counts.set(p, (counts.get(p) ?? 0) + 1);
    }
    let best = [...counts.entries()].filter(([, c]) => c >= minShare);
    if (best.length < 3 && minShare > 1) best = [...counts.entries()];
    if (best.length < 3) return null;
    best.sort((a, b) => b[1] - a[1]);
    const topScore = best[0]![1];
    let pick = best.filter(([, c]) => c >= Math.max(minShare, topScore - 1));
    if (pick.length < 3) pick = best.slice(0, Math.min(25, best.length));
    const ks = pick.map(([p]) => p.nutrients100.k!).sort((a, b) => a - b);
    const mid = Math.floor(ks.length / 2);
    return { median: ks.length % 2 ? ks[mid]! : (ks[mid - 1]! + ks[mid]!) / 2, peers: ks.length };
  };
}

type TodoSnapshot = { name: string; k?: number; p?: number; f?: number; c?: number; sug?: number; na?: number };
/** Loads what each finished packet showed the round-1 reader so stale `numbers` / generic `name` overrides can be detected. */
function loadTodoSnapshots(files: string[]): { barcodes: Map<string, string[]>; snapshots: Map<string, TodoSnapshot> } {
  const barcodes = new Map<string, string[]>(), snapshots = new Map<string, TodoSnapshot>();
  const num = (s?: string) => (s && s !== "?" && Number.isFinite(Number(s)) ? Number(s) : undefined);
  for (const file of files) {
    const m = /^(\d+)-(\d+)\.tsv$/.exec(file);
    const path = m && join(READING_TODO_DIR, m[1]!, `${m[2]!}.tsv`);
    if (!path || !existsSync(path)) continue;
    const bcs: string[] = [];
    for (const line of readFileSync(path, "utf8").split("\n").slice(1)) {
      const cols = line.split("\t");
      const raw = (cols[0] ?? "").trim();
      if (!raw) continue;
      let bc: string;
      try { bc = packageId(raw); } catch { continue; }
      bcs.push(bc);
      const nParts = (cols[4] ?? "").split(" ")[0]?.split("/") ?? [];
      snapshots.set(bc, { name: (cols[3] ?? "").trim(), k: num(nParts[0]), p: num(nParts[1]), f: num(nParts[2]), c: num(nParts[3]), sug: num(nParts[4]), na: num(nParts[5]) });
    }
    barcodes.set(file, bcs);
  }
  return { barcodes, snapshots };
}

/** True when current `nutrients100` still resemble the broken numbers shown in `todo` (so the reader's verdict still applies). */
function stillMatchesTodo(n: Nutrients, snap: TodoSnapshot | undefined): boolean {
  if (!snap) return true;
  const pairs: [number | undefined, number | undefined, number][] = [
    [n.k, snap.k, 12], [n.p, snap.p, 2], [n.f, snap.f, 2], [n.c, snap.c, 2], [n["269"], snap.sug, 3], [n["307"], snap.na, 60],
  ];
  let checked = 0;
  for (const [cur, old, abs] of pairs) {
    if (cur === undefined || old === undefined) continue;
    checked++;
    if (Math.abs(cur - old) > Math.max(abs, 0.15 * Math.max(cur, old))) return false;
  }
  return checked > 0;
}

/** True when `current` (e.g. from USDA) adds genuine flavor/variant specificity over a short/generic round-1 reader `proposed` name. */
function isStrictlyMoreSpecific(current: string, proposed: string, todoName: string | undefined, brand: string | null): boolean {
  if (!todoName || current.includes(",")) return false;
  const bSet = new Set(brand ? stems(brand) : []);
  const pMeaningful = [...new Set(stems(proposed))].filter((w) => !HARMLESS_WORDS.has(w) && !bSet.has(w));
  // Only override round-1 `name` when the reader's name was a generic category-only name (e.g. "High Protein Bar", "Protein Bar", "Protein Shake", "Coconut Water").
  if (pMeaningful.length > 2) return false;
  const cSet = new Set(stems(current)), pList = [...new Set(stems(proposed))], tSet = new Set(stems(todoName));
  if (!pList.length || pList.some((w) => !cSet.has(w))) return false;
  const novel = [...cSet].filter((w) => !tSet.has(w) && !HARMLESS_WORDS.has(w) && !bSet.has(w) && !/^\d+$/.test(w));
  return novel.length >= 1;
}

function applyReadingFacts(
  records: InternalProduct[],
  droppedBarcodes: Map<string, string>,
  drop: (reason: DropReason, row: Record<string, unknown>) => void,
) {
  const counts = { files: 0, round2Files: 0, lines: 0, applied: {} as Record<string, number>, newMappedNone: 0, unmappedNew: {} as Record<string, number>, alreadyDropped: 0, alreadyMerged: 0, adoptedDroppedHubs: 0, readSilent: 0, refused: 0, sameContradictions: 0, staleNumbersSkipped: 0, genericNameSkipped: 0 };
  if (!existsSync(READING_DONE_DIR)) return { records, nameDecisions: new Map<string, string>(), barcodeDecisions: new Map<string, string>(), counts };
  const doneFiles = readdirSync(READING_DONE_DIR).filter((f) => f.endsWith(".tsv")).sort();
  const round2Files = existsSync(READING_ROUND2_DIR) ? readdirSync(READING_ROUND2_DIR).filter((f) => f.endsWith(".tsv")).sort() : [];
  counts.files = doneFiles.length;
  counts.round2Files = round2Files.length;
  const { barcodes: todoByFile, snapshots: todoSnaps } = loadTodoSnapshots(doneFiles);

  const byBc = new Map<string, InternalProduct>();
  for (const r of records) for (const bc of r.barcodes) byBc.set(bc, r);

  // What a reader said of a row holds for the unread rows with the same name, brand, and, for the numbers, the same macros.
  const read = new Set<InternalProduct>();
  const preReadName = new Map<InternalProduct, string>(records.map((r) => [r, r.name]));
  for (const file of doneFiles) for (const bc of todoByFile.get(file) ?? []) { const rec = byBc.get(bc); if (rec) read.add(rec); }
  const keyOf = (r: InternalProduct) => decisionKey(r.name, r.brand);
  const macrosOf = (r: InternalProduct) => ["k", "p", "f", "c"].map((id) => r.nutrients100[id]).join("/");
  const unread = new Map<string, InternalProduct[]>();
  for (const r of records) if (!read.has(r)) { const k = keyOf(r); (unread.get(k) ?? unread.set(k, []).get(k)!).push(r); }
  const twins = new Map<InternalProduct, InternalProduct[]>(), alike = new Map<InternalProduct, InternalProduct[]>(), spoken = new Set<string>();
  for (const r of [...read].sort((a, b) => b.scans - a.scans)) {
    const k = keyOf(r), same = unread.get(k) ?? [];
    alike.set(r, same.filter((x) => macrosOf(x) === macrosOf(r)));
    if (!spoken.has(k)) twins.set(r, same);
    spoken.add(k);
  }
  const withTwins = (r: InternalProduct) => [r, ...(twins.get(r) ?? [])];

  const facts: ReadingFact[] = [];
  const refuse = (f: ReadingFact, reason: string) => {
    counts.refused++;
    console.warn(`[reading] REFUSED ${f.file}:${f.line} ${f.barcode}\t${f.field}\t${f.value.slice(0, 80)} -> ${reason}`);
  };

  const readFileList = (dir: string, list: string[], round2: boolean) => {
    for (const file of list) {
      const lines = readFileSync(join(dir, file), "utf8").split("\n");
      for (let i = 0; i < lines.length; i++) {
        const raw = lines[i]!.replace(/\r$/, "");
        if (!raw.trim() || raw.startsWith("#")) continue;
        counts.lines++;
        const cols = raw.split("\t");
        const rawBc = (cols[0] ?? "").trim(), field = (cols[1] ?? "").trim(), value = cols.slice(2).join("\t").trim();
        const f: ReadingFact = { file: round2 ? `round2/${file}` : file, line: i + 1, barcode: rawBc, field, value, round2 };
        if (cols.length < 3 || !rawBc || !field) { refuse(f, "expected 3 tab-separated columns"); continue; }
        if (!VALID_FIELDS.has(field)) { refuse(f, `unknown field "${field}"`); continue; }
        let bc: string;
        try { bc = packageId(rawBc); } catch { refuse(f, "invalid barcode"); continue; }
        f.barcode = bc;
        if (!byBc.has(bc)) {
          const why = droppedBarcodes.get(bc);
          if (why) { counts.alreadyDropped++; continue; }
          if (field === "new" || !round2 && bc.includes("-")) { counts.alreadyDropped++; continue; }
          refuse(f, "unknown barcode");
          continue;
        }
        facts.push(f);
      }
    }
  };
  readFileList(READING_DONE_DIR, doneFiles, false);
  readFileList(READING_ROUND2_DIR, round2Files, true);
  const inc = (k: string) => (counts.applied[k] = (counts.applied[k] ?? 0) + 1);

  // 1. drops
  for (const f of facts.filter((x) => x.field === "drop")) {
    if (f.value !== "foreign" && f.value !== "notfood") { refuse(f, `invalid drop value "${f.value}"`); continue; }
    const rec = byBc.get(f.barcode)!;
    if (!rec.droppedReason) {
      rec.droppedReason = f.value === "foreign" ? "reading_foreign" : "reading_notfood";
      for (const r of withTwins(rec)) {
        r.droppedReason = rec.droppedReason;
        drop(rec.droppedReason, { barcodes: r.barcodes, name: r.name, brand: r.brand });
      }
      inc(`drop:${f.value}`);
    }
  }

  // 2. numbers (serving | wrong | keep) — skip stale round-1 verdicts when current clean numbers already differ from `todo`
  const keepNums = new Set(facts.filter((x) => x.round2 && x.field === "numbers" && x.value === "keep").map((x) => x.barcode));
  const numFacts = facts.filter((x) => x.field === "numbers" && x.value !== "keep");
  const nameOverride = new Map(facts.filter((x) => x.field === "name" && x.value).map((x) => [x.barcode, x.value]));
  const badSet = new Set(numFacts.map((f) => byBc.get(f.barcode)!));
  const peerMedian = numFacts.some((f) => f.value === "wrong") ? buildPeerIndex(records, badSet) : null;
  const fixNumbers = (rec: InternalProduct, f: ReadingFact) => {
    if (!f.round2 && keepNums.has(f.barcode)) { counts.staleNumbersSkipped++; return; }
    if (!f.round2 && Object.keys(rec.nutrients100).length > 0 && !checkLabelContradiction(rec.nutrients100, rec.perUnit, rec.serving?.quantity ?? null, rec.name) && !stillMatchesTodo(rec.nutrients100, todoSnaps.get(f.barcode))) {
      counts.staleNumbersSkipped++;
      return;
    }
    const serv = rec.serving?.quantity ?? 0;
    if (f.value === "serving") {
      if (!rec.macrosRescaled) {
        const hasN = Object.keys(rec.nutrients100).length > 0;
        const mScaled = serv >= 5 && serv < 98 && hasN ? rescaleMacrosByServing(rec.nutrients100, serv) : null;
        const mOk = mScaled && !checkLabelContradiction(mScaled, rec.perUnit, serv, rec.name) ? mScaled : null;
        const aScaled = !mOk && hasN && ((f.round2 && serv >= 5 && serv <= 750) || (serv >= 120 && serv <= 750))
          ? rescaleAllByServing(rec.nutrients100, serv) : null;
        const aOk = aScaled && !checkLabelContradiction(aScaled, rec.perUnit, serv, rec.name) ? aScaled : null;
        if (mOk) { rec.nutrients100 = mOk; rec.macrosRescaled = true; }
        else if (aOk) { rec.nutrients100 = aOk; rec.macrosRescaled = true; }
        else if (rec.other) {
          rec.nutrients100 = rec.other.nutrients; rec.perUnit = rec.other.perUnit; rec.source = rec.other.source;
          if (rec.other.servingQty) rec.serving = { quantity: tidy(rec.other.servingQty), unit: rec.other.perUnit, ...(rec.other.servingText && { text: rec.other.servingText }) };
          inc("numbers:serving:other_source");
          return;
        } else rec.nutrients100 = {};
      }
      inc("numbers:serving");
      return;
    }
    const rawK = rec.nutrients100.k;
    const hasMacros = rec.nutrients100.p !== undefined || rec.nutrients100.f !== undefined || rec.nutrients100.c !== undefined;
    if (!f.round2 && serv >= 5 && serv <= 95 && rawK !== undefined && rawK >= 10 && hasMacros) {
      const factor = 100 / serv;
      const scaledAll = Object.fromEntries(Object.entries(rec.nutrients100).map(([id, v]) => [id, tidy(v * factor)]));
      const scaledK = scaledAll.k!;
      if (!contradiction({ per: { quantity: 100, unit: rec.perUnit }, nutrients: scaledAll }) && !checkLabelContradiction(scaledAll, rec.perUnit, serv, rec.name)) {
        const peer = peerMedian?.(rec, nameOverride.get(f.barcode));
        if (peer && peer.median >= 15 && scaledK >= 15 && Math.abs(scaledK - peer.median) <= 0.30 * peer.median && Math.abs(scaledK - peer.median) < Math.abs(rawK - peer.median)) {
          rec.nutrients100 = scaledAll;
          inc("numbers:wrong:kept_as_serving");
          return;
        }
      }
    }
    if (rec.other) {
      rec.nutrients100 = rec.other.nutrients; rec.perUnit = rec.other.perUnit; rec.source = rec.other.source;
      if (rec.other.servingQty) rec.serving = { quantity: tidy(rec.other.servingQty), unit: rec.other.perUnit, ...(rec.other.servingText && { text: rec.other.servingText }) };
      inc("numbers:wrong:other_source");
    } else {
      rec.nutrients100 = {};
      inc("numbers:wrong:removed");
    }
  };
  for (const f of numFacts) {
    if (f.value !== "serving" && f.value !== "wrong") { refuse(f, `invalid numbers value "${f.value}"`); continue; }
    const rec = byBc.get(f.barcode)!;
    for (const r of [rec, ...(alike.get(rec) ?? [])]) if (!r.droppedReason) fixNumbers(r, f);
  }

  // 3. same / same_force — honor `not_same`, bridge dropped hubs, check numbers unless `same_force`
  const notSamePairs = new Set<string>();
  for (const f of facts.filter((x) => x.field === "not_same")) {
    try { const o = packageId(f.value); notSamePairs.add(`${f.barcode}|${o}`); notSamePairs.add(`${o}|${f.barcode}`); inc("not_same"); }
    catch { refuse(f, `invalid not_same target "${f.value}"`); }
  }
  const removed = new Set<InternalProduct>();
  const droppedHubMembers = new Map<string, InternalProduct[]>();
  const ADOPT_DROPS = new Set(["no_numbers_and_no_ingredients", "stale"]);

  const tryMerge = (a: InternalProduct, b: InternalProduct, f: ReadingFact, force: boolean, preferred?: InternalProduct) => {
    if (a.droppedReason || b.droppedReason) return;
    if (a === b) { counts.alreadyMerged++; return; }
    if (!force && Object.keys(a.nutrients100).length && Object.keys(b.nutrients100).length && !canCollapse(a, b, true)) {
      counts.sameContradictions++;
      console.warn(`[reading] SAME CONTRADICTION ${f.barcode} (${a.name}) vs ${f.value} (${b.name})`);
      return;
    }
    const merged = mergeGroup([a, b], undefined, preferred);
    removed.add(a); removed.add(b);
    for (const bc of merged.barcodes) byBc.set(bc, merged);
    records.push(merged);
    inc(force ? "same_force" : "same");
  };

  // Apply `same_force` (round 2) first so resolved contradictions merge with the chosen winner before round-1 `same` checks them.
  const sameFacts = [
    ...facts.filter((x) => x.field === "same_force"),
    ...facts.filter((x) => x.field === "same"),
  ];
  for (const f of sameFacts) {
    let otherBc: string;
    try { otherBc = packageId(f.value); } catch { refuse(f, `invalid target barcode "${f.value}"`); continue; }
    if (f.field === "same" && notSamePairs.has(`${f.barcode}|${otherBc}`)) continue;
    const a = byBc.get(f.barcode)!, b = byBc.get(otherBc);
    if (!b) {
      const why = droppedBarcodes.get(otherBc);
      if (why && ADOPT_DROPS.has(why)) {
        (droppedHubMembers.get(otherBc) ?? droppedHubMembers.set(otherBc, []).get(otherBc)!).push(a);
        continue;
      }
      if (why) { counts.alreadyDropped++; continue; }
      refuse(f, `unknown target barcode ${otherBc}`);
      continue;
    }
    tryMerge(a, b, f, f.field === "same_force", f.round2 ? b : undefined);
  }
  // Merge live barcodes that shared a dropped stale/empty hub and adopt that hub barcode so scanning it works.
  for (const [hubBc, members] of droppedHubMembers) {
    const live = [...new Set(members.map((m) => byBc.get(m.barcodes[0]!)!).filter((m) => m && !m.droppedReason && !removed.has(m)))];
    if (!live.length) continue;
    let acc = live[0]!;
    for (const m of live.slice(1)) {
      if (acc === m) continue;
      if (!Object.keys(acc.nutrients100).length || !Object.keys(m.nutrients100).length || canCollapse(acc, m, true)) {
        const merged = mergeGroup([acc, m]);
        removed.add(acc); removed.add(m);
        for (const bc of merged.barcodes) byBc.set(bc, merged);
        records.push(merged);
        acc = merged;
        inc("same");
      }
    }
    if (!acc.barcodes.includes(hubBc)) {
      acc.barcodes = [...acc.barcodes, hubBc].sort();
      byBc.set(hubBc, acc);
      counts.adoptedDroppedHubs++;
    }
  }

  // 4. name, short, brand, parts, plain, new (via reading/new-names.tsv)
  const barcodeDecisions = new Map<string, string>(), nameDecisions = new Map<string, string>();
  for (const f of facts) {
    if (f.field === "drop" || f.field === "numbers" || f.field === "same" || f.field === "same_force" || f.field === "not_same" || f.field === "new") continue;
    const rec = byBc.get(f.barcode)!;
    if (rec.droppedReason) continue;
    if (f.field === "name") {
      if (!f.value) { refuse(f, "empty name"); continue; }
      if (!f.round2 && isStrictlyMoreSpecific(rec.name, f.value, todoSnaps.get(f.barcode)?.name, rec.brand)) { counts.genericNameSkipped++; continue; }
      // Never propagate flavor/variant words added from one barcode's ingredients/label onto unread sibling rows with a generic name.
      const origStems = new Set(stems(preReadName.get(rec) ?? rec.name));
      const brandStems = new Set(rec.brand ? stems(rec.brand) : []);
      const addsNovelWords = stems(f.value).some((w) => !origStems.has(w) && !HARMLESS_WORDS.has(w) && !brandStems.has(w) && !/^\d+$/.test(w));
      const targets = addsNovelWords || f.round2 ? [rec] : withTwins(rec);
      for (const r of targets) r.name = f.value;
      inc("name");
    } else if (f.field === "short") {
      if (!f.value) refuse(f, "empty short");
      else {
        const origStems = new Set(stems(preReadName.get(rec) ?? rec.name));
        const brandStems = new Set(rec.brand ? stems(rec.brand) : []);
        const addsNovelWords = f.value !== "none" && stems(f.value).some((w) => !origStems.has(w) && !HARMLESS_WORDS.has(w) && !brandStems.has(w) && !/^\d+$/.test(w));
        for (const r of (addsNovelWords || f.round2 ? [rec] : withTwins(rec))) r.shortName = f.value === "none" ? undefined : f.value;
        inc("short");
      }
    }
    else if (f.field === "brand") { if (!f.value) refuse(f, "empty brand"); else { for (const r of withTwins(rec)) { r.brand = f.value === "none" ? null : cleanBrand(f.value) || f.value; r.brandRead = true; } inc("brand"); } }
    else if (f.field === "parts") { const p = parseParts(f.value); if (typeof p === "string") refuse(f, p); else { rec.parts = p; inc("parts"); } }
    else if (f.field === "plain") {
      if (f.value !== "none" && !PLAIN_BY_ID.has(f.value)) refuse(f, `unknown plain food id "${f.value}"`);
      else { rec.plainCand = f.value; barcodeDecisions.set(f.barcode, f.value); inc("plain"); }
    }
  }
  for (const f of facts.filter((x) => x.field === "new")) {
    const rec = byBc.get(f.barcode)!;
    if (rec.droppedReason) continue;
    const mapped = NEW_NAMES.get(f.value);
    if (mapped === undefined) { counts.unmappedNew[f.value] = (counts.unmappedNew[f.value] ?? 0) + 1; continue; }
    if (mapped === "none") { counts.newMappedNone++; continue; }
    if (!rec.plainCand || rec.plainCand === "none") {
      rec.plainCand = mapped; rec.fromNewName = f.value; barcodeDecisions.set(f.barcode, mapped); inc("new:plain");
    }
  }
  const unmapped = Object.entries(counts.unmappedNew).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  if (unmapped.length) console.warn(`[reading] UNMAPPED new names (${unmapped.length}):\n${unmapped.map(([n, c]) => `  ${c}\t${n}`).join("\n")}`);
  // Mark every barcode in a finished packet's todo file without an explicit `plain` line as decided "none"
  for (const file of doneFiles) for (const bc of todoByFile.get(file) ?? []) {
    if (barcodeDecisions.has(bc)) continue;
    barcodeDecisions.set(bc, "none");
    counts.readSilent++;
    const rec = byBc.get(bc);
    if (rec && !rec.droppedReason && !rec.plainCand) rec.plainCand = "none";
  }
  const liveRecords = records.filter((r) => !removed.has(r) && !r.droppedReason);
  for (const r of liveRecords) if (r.plainCand) {
    const dk = decisionKey(r.name, r.brand);
    if (r.plainCand !== "none" || !nameDecisions.has(dk)) nameDecisions.set(dk, r.plainCand);
    for (const bc of r.barcodes) if (!barcodeDecisions.has(bc)) barcodeDecisions.set(bc, r.plainCand);
  }
  return { records: liveRecords, nameDecisions, barcodeDecisions, counts };
}

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  const db = new Database(WORK_DB, { readonly: true });
  const dropped = openGzipWriter(`${STAGE_DIR}/dropped-stage.ndjson.gz`);
  const drops: Record<string, number> = {};
  const droppedBarcodes = new Map<string, string>();
  const drop = (reason: DropReason, row: Record<string, unknown>) => {
    drops[reason] = (drops[reason] ?? 0) + 1;
    dropped.write({ reason, ...row });
    if (typeof row.barcode === "string") droppedBarcodes.set(row.barcode, reason);
    if (Array.isArray(row.barcodes)) for (const b of row.barcodes) droppedBarcodes.set(String(b), reason);
  };

  const offMap = new Map<string, OffRow>();
  for (const r of db.query("SELECT * FROM off_raw").all() as OffRow[]) {
    if (r.barcode_kind === "invalid" || !r.barcode_id) { drop("invalid_barcode", { source: "off", code: r.code, name: r.name }); continue; }
    const bc = r.barcode_kind === "store_packed" ? usStoreBarcode(r.item_code, r.brand, r.brand_owner, r.name) : r.barcode_id;
    if (!bc) { drop("store_packed", { source: "off", code: r.code, name: r.name, brand: r.brand }); continue; }
    const prev = offMap.get(bc);
    if (!prev || r.scans > prev.scans || (r.scans === prev.scans && r.modified_at > prev.modified_at)) offMap.set(bc, r);
  }
  const usdaMap = new Map<string, UsdaRow[]>();
  const usdaDateOf = (r: UsdaRow) => r.modified_date || r.available_date || r.publication_date || "";
  for (const r of db.query("SELECT * FROM usda_raw ORDER BY barcode_id, rev_rank").all() as UsdaRow[]) {
    if (r.barcode_kind === "invalid" || !r.barcode_id) { if (r.rev_rank === 0) drop("invalid_barcode", { source: "usda", code: r.gtin_raw, name: r.description }); continue; }
    const bc = r.barcode_kind === "store_packed" ? usStoreBarcode(r.item_code, r.brand_name, r.brand_owner, r.description) : r.barcode_id;
    if (!bc) { if (r.rev_rank === 0) drop("store_packed", { source: "usda", code: r.gtin_raw, name: r.description, brand: r.brand_name }); continue; }
    (usdaMap.get(bc) ?? usdaMap.set(bc, []).get(bc)!).push(r);
  }
  for (const revs of usdaMap.values()) {
    if (revs.length > 1) revs.sort((a, b) => usdaDateOf(b).localeCompare(usdaDateOf(a)) || a.rev_rank - b.rev_rank || b.fdc_id - a.fdc_id);
  }

  const allBarcodes = [...new Set([...offMap.keys(), ...usdaMap.keys()])].sort();
  const singleProducts: InternalProduct[] = [];

  for (const bc of allBarcodes) {
    const off = offMap.get(bc) ?? null, usdaRevs = usdaMap.get(bc) ?? [], usda = usdaRevs[0] ?? null;
    const brand = cleanBrand(usda?.brand_name || usda?.subbrand_name || off?.brand || usda?.brand_owner || off?.brand_owner || "", usda?.brand_owner || off?.brand_owner || "") || null;
    const scans = off?.scans ?? 0, hasImage = Boolean(off?.has_image);
    let name = chooseBestName(off?.name ?? "", off?.generic_name ?? "", usda?.description ?? "", brand ?? "", off?.brand ?? "");
    if (off && !usda && isForeignOffTaggedUs(bc, off.countries_tags, off.name || off.generic_name || name, brand ?? off.brand, off.ingredients, off.scans, off.serving_size, off.quantity)) { drop("not_us", { barcode: bc, name: off.name || name, brand }); continue; }
    const offDate = (off?.modified_at || off?.created_at || "").slice(0, 10), usdaDate = (usda?.modified_date || usda?.available_date || usda?.publication_date || "").slice(0, 10);
    const lastChange = offDate >= usdaDate ? offDate : usdaDate;
    if (usda && !off && usda.discontinued_date) { drop("discontinued", { barcode: bc, name, brand }); continue; }
    if (isStaleProduct(scans, hasImage, lastChange, off && !usda ? { createdAt: off.created_at, modifiedAt: off.modified_at, modifiedBy: off.modified_by } : undefined)) { drop("stale", { barcode: bc, name, brand }); continue; }
    const merged = mergeNutrition(off ? offToSource(off, brand ?? "") : null, usdaRevs.map((r) => usdaToSource(r, brand ?? "")));
    // Scanned products with valid numbers whose OFF name is blank/barcode-only fall back to a clean non-store brand so readers can identify or merge them.
    if (!hasUsableName(name, brand ?? "") && scans > 0 && brand && Object.keys(merged.nutrients).length > 0 && hasUsableName(brand, brand)) {
      name = brand;
    }
    if (!hasUsableName(name, brand ?? "")) { drop("no_usable_name", { barcode: bc, rawName: off?.name || usda?.description }); continue; }
    if (isNonFood(name, brand ?? "", off?.categories ?? "", usda?.category ?? "", usda?.ingredients || off?.ingredients || "")) { drop("non_food", { barcode: bc, name, brand }); continue; }
    if (isSupplement(name, off?.categories ?? "", usda?.category ?? "", brand ?? "", merged.nutrients, merged.servingQty)) { drop("supplement", { barcode: bc, name, brand }); continue; }
    const usableN = hasNutrients(merged.nutrients, merged.servingQty, name, brand ?? ""), ingredients = pickCleanIngredients(off?.ingredients, usda?.ingredients);
    if (!usableN && !ingredients) { drop("no_numbers_and_no_ingredients", { barcode: bc, name, brand }); continue; }
    const fallbackServOk = merged.servingQty != null && (merged.primarySource === "off"
      ? (usda?.serving_size != null && Math.abs(usda.serving_size - merged.servingQty) <= 0.05 * merged.servingQty)
      : (off?.serving_quantity != null && Math.abs(off.serving_quantity - merged.servingQty) <= 0.05 * merged.servingQty));
    const rawServText = (merged.servingText || (merged.primarySource === "off"
      ? (off?.serving_size || (fallbackServOk ? usda?.household_serving : ""))
      : (usda?.household_serving || (fallbackServOk ? off?.serving_size : ""))))?.trim() || undefined;
    const servText = cleanServingText(rawServText, merged.servingQty, merged.perUnit);
    const serving = merged.servingQty ? { quantity: tidy(merged.servingQty), unit: merged.perUnit, ...(servText && { text: servText }) } : null;
    const pkg = pickPackage(off, usda, merged.perUnit, merged.servingQty);
    const source: "open_food_facts" | "usda" = merged.primarySource === "off" ? "open_food_facts" : merged.primarySource === "usda" ? "usda" : usda ? "usda" : "open_food_facts";
    singleProducts.push({ barcodes: [bc], name, brand, perUnit: merged.perUnit, nutrients100: usableN ? merged.nutrients : {}, macrosRescaled: Boolean(merged.macrosRescaled), other: merged.other, serving, packages: pkg ? { [bc]: pkg } : {}, ingredients, source, scans, hasImage, date: lastChange });
  }

  // A reader judged one package, so what they said comes before the merge: one package's wrong numbers or foreign label
  // must not take the numbers of thirty good ones with it.
  const { records: readProducts, nameDecisions, barcodeDecisions, counts: readingCounts } = applyReadingFacts(singleProducts, droppedBarcodes, drop);

  // Collapse branded duplicates: compare brands without spaces/punctuation/accents; a reader's spelling wins, then the most common
  const unbranded: InternalProduct[] = [], byBrand = new Map<string, InternalProduct[]>();
  for (const p of readProducts) {
    const bk = brandCollapseKey(p.brand);
    if (!bk) unbranded.push(p); else (byBrand.get(bk) ?? byBrand.set(bk, []).get(bk)!).push(p);
  }
  const collapsed: InternalProduct[] = [...unbranded];
  let collapsedByName = 0;
  for (const items of byBrand.values()) {
    const spellCounts = new Map<string, { read: number; n: number; scans: number }>();
    for (const p of items) if (p.brand) { const c = spellCounts.get(p.brand) ?? { read: 0, n: 0, scans: 0 }; c.n++; c.scans += p.scans; if (p.brandRead) c.read++; spellCounts.set(p.brand, c); }
    const canonicalBrand = [...spellCounts.entries()].sort((a, b) => b[1].read - a[1].read || b[1].n - a[1].n || b[1].scans - a[1].scans || a[0].localeCompare(b[0]))[0]?.[0] ?? items[0]!.brand;
    const byKey = new Map<string, { item: InternalProduct; forms: Set<string> }[]>();
    for (const p of items) {
      const k = nameGroupStems(p.name, canonicalBrand, p.brand).join(" ");
      (byKey.get(k) ?? byKey.set(k, []).get(k)!).push({ item: p, forms: formWordsOf(p.name, canonicalBrand, p.brand) });
    }
    for (const group of byKey.values()) {
      group.sort((a, b) => b.item.scans - a.item.scans || a.item.barcodes[0]!.localeCompare(b.item.barcodes[0]!));
      const buckets: { items: InternalProduct[]; forms: Set<string> }[] = [];
      for (const entry of group) {
        const hit = buckets.find((b) => !formsConflict(b.forms, entry.forms) && canCollapse(b.items[0]!, entry.item));
        if (hit) { hit.items.push(entry.item); for (const w of entry.forms) hit.forms.add(w); collapsedByName++; }
        else buckets.push({ items: [entry.item], forms: new Set(entry.forms) });
      }
      for (const b of buckets) collapsed.push(mergeGroup(b.items, canonicalBrand));
    }
  }

  // Plain-food matching + contract validation (same `Product` & `problem` check as `release.ts`, so release refuses 0)
  let plainMatched = 0, plainLiked = 0, plainTwinSwapped = 0, plainSubDropped = 0, plainFromNew = 0, likeFromNew = 0, finalStrippedNutrients = 0;
  const finalRecords: Product[] = [];
  for (const p of collapsed) {
    const hasN = Object.keys(p.nutrients100).length > 0;
    const lbl = hasN ? productLabel(p) : { per: { quantity: 100, unit: p.serving?.unit ?? p.perUnit }, nutrients: undefined as Nutrients | undefined };
    let nutrients = lbl.nutrients;
    let per = lbl.per as { quantity: number; unit: "g" | "mL" };
    if (nutrients) {
      let c = contradiction({ per, nutrients });
      if (c?.includes("saturated fat") && nutrients["606"] !== undefined) { const t = { ...nutrients }; delete t["606"]; if (!contradiction({ per, nutrients: t })) nutrients = t; }
      else if (c?.includes("sugar") && nutrients["269"] !== undefined) { const t = { ...nutrients }; delete t["269"]; if (!contradiction({ per, nutrients: t })) nutrients = t; }
      c = contradiction({ per, nutrients });
      if (c) { nutrients = undefined; per = { quantity: 100, unit: p.perUnit }; finalStrippedNutrients++; }
    }
    if (!nutrients && !p.ingredients) { drop("no_numbers_and_no_ingredients", { barcodes: p.barcodes, name: p.name, brand: p.brand }); continue; }

    const exactOk = p.scans === 0 && Boolean(nutrients) && !NON_PLAIN_BRAND_RE.test(p.brand ?? "");
    const plainCand = p.plainCand ?? nameDecisions.get(decisionKey(p.name, p.brand)) ?? (exactOk ? exactPlainId(p.name, p.brand, p.ingredients) : undefined);
    let plain: string | undefined, like: string | undefined;
    if (plainCand && plainCand !== "none" && PLAIN_BY_ID.has(plainCand)) {
      const m = matchPlainWithTwin(nutrients ? { per, nutrients } : null, p.serving?.quantity ?? null, plainCand, p.name, p.ingredients ?? "");
      plain = m.plain; like = m.like;
      if (m.dropNutrient && nutrients) { nutrients = { ...nutrients }; delete nutrients[m.dropNutrient]; plainSubDropped++; }
      if (plain) { plainMatched++; if (m.twinSwapped) plainTwinSwapped++; if (p.fromNewName) plainFromNew++; }
      else if (like) { plainLiked++; if (p.fromNewName) likeFromNew++; }
    }
    const size = parseServingCount(p.serving?.text);
    const rec: Product = {
      barcodes: p.barcodes, name: p.name,
      ...(p.shortName && p.shortName !== p.name && { shortName: p.shortName }),
      ...(p.brand && { brand: p.brand }),
      per, ...(nutrients && Object.keys(nutrients).length > 0 && { nutrients }),
      ...(p.serving && { serving: p.serving }), ...(size && { size }),
      ...(Object.keys(p.packages).length > 0 && { packages: p.packages }),
      ...(p.ingredients && { ingredients: p.ingredients }),
      ...(plain && { plain }), ...(like && { like }),
      ...(p.parts?.length && { parts: p.parts }),
      source: p.source, ...(p.scans > 0 && { scans: p.scans }),
    };
    const parsed = Product.safeParse(rec);
    const why = !parsed.success ? parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join(", ") : problem(parsed.data);
    if (why) { console.warn(`[build] REFUSED FINAL ${rec.barcodes[0]} (${rec.name}): ${why}`); continue; }
    finalRecords.push(parsed.data!);
  }

  finalRecords.sort((a, b) => (b.scans ?? 0) - (a.scans ?? 0) || Number(Boolean(b.nutrients)) - Number(Boolean(a.nutrients)) || a.barcodes[0]!.localeCompare(b.barcodes[0]!));

  const out = openNdjsonWriter(join(OUT_DIR, "products.ndjson"));
  for (const r of finalRecords) out.write(r);
  await out.close();
  await dropped.close();
  const tmpDrop = join(OUT_DIR, "dropped.ndjson.gz.tmp");
  const dropParts = [DROPPED_NOT_US_GZ, `${STAGE_DIR}/dropped-stage.ndjson.gz`].filter(existsSync);
  if ((await Bun.spawn(["cat", ...dropParts], { stdout: Bun.file(tmpDrop), stderr: "inherit" }).exited) !== 0) throw new Error("Failed writing dropped.ndjson.gz");
  renameSync(tmpDrop, join(OUT_DIR, "dropped.ndjson.gz"));
  if (barcodeDecisions.size) {
    const lines = [...barcodeDecisions.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([bc, dec]) => `${bc}\t${dec}`);
    writeFileSync(join(OUT_DIR, "decisions.tsv.tmp"), lines.join("\n") + "\n");
    renameSync(join(OUT_DIR, "decisions.tsv.tmp"), join(OUT_DIR, "decisions.tsv"));
  }
  db.close();
  console.log("[build] Complete:", JSON.stringify({
    uniqueBarcodes: allBarcodes.length, singleProducts: singleProducts.length, collapsedByName, finalProducts: finalRecords.length,
    scannedProducts: finalRecords.filter((r) => (r.scans ?? 0) > 0).length, plainMatched, plainLiked, plainTwinSwapped, plainSubDropped, plainFromNew, likeFromNew,
    finalStrippedNutrients, drops, reading: { ...readingCounts, unmappedNew: Object.keys(readingCounts.unmappedNew).length },
  }, null, 2));
}

if (import.meta.main) await main();
