#!/usr/bin/env bun
/** Builds `out/products.ndjson` (matching `Product` in `database.ts`) from `stage/work.sqlite` and `curation.tsv`. */
import { Database } from "bun:sqlite";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync } from "node:fs";
import { join } from "node:path";
import { density } from "../../shared/food/food";
import { scaled, type Nutrients } from "../../shared/food/nutrients";
import { z } from "zod";
import { PackagePanel, Product } from "../../server/src/food/database";
import { gtinCheckDigit, inStore, PLAIN, packageId, type PlainFood } from "../../server/src/food/find";
import { comparedAt, contradiction, countsTheSame, type Label } from "../../server/src/food/label";
import { stems } from "../../server/src/food/words";
import {
  brandCollapseKey, checkLabelContradiction, chooseBestName, cleanBrand, cleanServingText, hasUsableName, isForeignOffTaggedUs, isWeighed,
  isNonFood, isStaleProduct, isSupplement, mergeNutrition, normalizeServingQty, parseServingCount, pickCleanIngredients,
  printedNum, rescaleAllByServing, rescaleMacrosByServing, resolveUnit, usdaImport, usStoreBarcode, withoutExcess,
  type DropReason, type MergedNutrition, type SourceRecord,
} from "./clean";
import {
  CURATION_FILE, DROPPED_NOT_US_GZ, OUT_DIR, STAGE_DIR, WORK_DB,
  labelInGrams, openGzipWriter, parsePackageSize, tidy, writeNdjson,
} from "./lib";
import { checkRecord } from "./release";

/** Salted/unsalted twin pairs derived directly from `shared/food/plain-foods.json`. */
const SALT_SUFFIX = /, (?:unsalted|salted|low sodium|no salt added)$/i;
const SALT_TWINS = new Map<string, string>();
{
  const groups = new Map<string, PlainFood[]>();
  for (const pf of PLAIN.values()) {
    const base = pf.name.replace(SALT_SUFFIX, "");
    (groups.get(base) ?? groups.set(base, []).get(base)!).push(pf);
  }
  for (const list of groups.values()) {
    if (list.length !== 2 || !list.some((p) => SALT_SUFFIX.test(p.name))) continue;
    SALT_TWINS.set(list[0]!.id, list[1]!.id);
    SALT_TWINS.set(list[1]!.id, list[0]!.id);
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
for (const pf of PLAIN.values()) for (const label of [pf.name, ...pf.aliases]) {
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
  const pf = PLAIN.get(id)!;
  if (brand && FLAVOR_BRAND_RE.test(brand) && !FLAVOR_BRAND_RE.test(pf.name)) return undefined;
  if (ingredients && SEASONED_ING_RE.test(ingredients) && !SEASONED_PLAIN_RE.test(pf.name)) return undefined;
  if (ingredients && /\bhoney\b/i.test(ingredients) && !/\bhoney\b/i.test(pf.name)) return undefined;
  return id;
}

type ServingSpec = { quantity: number; unit: "g" | "mL"; text?: string };

export type InternalProduct = {
  barcodes: string[]; name: string; shortName?: string; brand: string | null;
  perUnit: "g" | "mL"; nutrients100: Nutrients; macrosRescaled: boolean;
  serving: ServingSpec | null;
  packages: Record<string, { grams?: number; milliliters?: number }>;
  /** Of joined packages, what one container is on those whose own label counts a serving in them. */
  containers?: InternalProduct["packages"];
  /** Of joined packages, each package's own serving by barcode. */
  servings?: Record<string, ServingSpec>;
  ingredients?: string; parts?: Product["parts"]; plainCand?: string;
  source: Product["source"]; sourceUrl?: string; scans: number; hasImage: boolean; date: string;
  market?: Product["market"];
  /** Still listed, but its numbers haven't been read recently enough for a search or a log. */
  nameOnly?: boolean;
  /** An older panel can confirm or disprove a match. It cannot supply the current nutrition. */
  previous?: BySource & { ingredients?: string };
  droppedReason?: DropReason;
  /** Curation set the brand, so its spelling wins over the more common raw one. */
  brandRead?: boolean;
  /** Of joined packages, the labels that must count the same as its numbers: all but the ones a reader joined whatever they say. */
  labels?: InternalProduct[];
  /** The package by the source that wasn't taken, when valid. */
  other?: BySource;
};
/** What one source alone says of a package. All of it goes when the other source is taken instead. */
type BySource = Pick<InternalProduct, "perUnit" | "nutrients100" | "macrosRescaled" | "serving" | "packages" | "source">;

type OffRow = { market: "US" | "CA" | "MX"; label_at: string; per_unit: "g" | "mL"; code: string; barcode_id: string | null; barcode_kind: string; item_code: string | null; name: string; generic_name: string; brand: string; brand_owner: string; quantity: string; product_quantity: number | null; serving_size: string; serving_quantity: number | null; ingredients: string; categories: string; countries_tags: string; scans: number; has_image: number; created_at: string; modified_at: string; modified_by: string; creator: string; nutrients_json: string };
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
  const perServing = Boolean(p.serving && p.serving.quantity > 0 && (p.source !== "open_food_facts" || p.barcodes.some((b) => PRINTS_SERVINGS.test(b) || !/^\d+$/.test(b))));
  const per = perServing ? { quantity: p.serving!.quantity, unit: p.serving!.unit } : { quantity: 100, unit: p.perUnit };
  const nutrients = perServing
    ? Object.fromEntries(Object.entries(p.nutrients100).map(([id, v]) => [id, printedNum((v * per.quantity) / 100)]))
    : p.nutrients100;
  return { per, nutrients };
}

/**
 * Whether a package counts as this plain food: as `fits` on the server says, and also in a serving of its own, which a label
 * for 100 g has beside it. One in mL can't when the food has no spoon or cup.
 */
function countsAs(lbl: Label, pf: PlainFood, serving: InternalProduct["serving"]): boolean {
  const grams = lbl.per.unit === "mL" ? density(pf.sizes, "") : 1;
  if (grams === undefined) return false;
  const food: Label = { per: { quantity: 100 / grams, unit: lbl.per.unit }, nutrients: pf.nutrients };
  const own = lbl.per.quantity === 100 && serving?.unit === lbl.per.unit ? serving.quantity : 0;
  if (!countsTheSame(lbl, food, comparedAt(lbl.per, pf.sizes)) || !countsTheSame(lbl, food, own)) return false;
  // A 62 g bun and a 44 g bun can agree per 100 g. Logging "1 bun" would still use the plain food's weight.
  // With no calorie panel of its own the package can still use the plain food at its measured weight.
  if (!serving || serving.unit !== lbl.per.unit || lbl.nutrients.k === undefined) return true;
  const count = parseServingCount(serving.text);
  if (!count || count.unit === "container" || count.unit === "serving") return true;
  const each = pf.sizes.find((s) => s.id === count.unit)?.grams;
  if (!each) return true;
  const portion = { per: serving, nutrients: scaled(pf.nutrients, count.quantity * each / 100) };
  return countsTheSame(lbl, portion, serving.quantity);
}

const MACRO_KEYS = ["k", "p", "f", "c"] as const;
const SUB_DROP = ["269", "291", "606"] as const;

const UNSALTED_PLAIN_RE = /\b(unsalted|no\s+salt\s+added|salt\s+free|low\s+sodium)\b/i;
const SALT_ING_RE = /\b(?:sea\s+|kosher\s+|himalayan\s+|pink\s+)?salt\b/i;
function matchPlainWithTwin(lbl: Label | null, plainCand: string, serving: InternalProduct["serving"], name = "", ingredients = ""): { plain?: string; like?: string; twinSwapped?: boolean; dropNutrient?: string } {
  const pf = PLAIN.get(plainCand)!;
  if (!lbl) return { plain: plainCand };
  const twinId = SALT_TWINS.get(plainCand);
  const twin = twinId ? PLAIN.get(twinId)! : undefined;
  const hasAddedSalt = Boolean(ingredients) && SALT_ING_RE.test(ingredients) && !UNSALTED_PLAIN_RE.test(name);
  if (countsAs(lbl, pf, serving)) {
    if (twin && hasAddedSalt && UNSALTED_PLAIN_RE.test(pf.name) && !UNSALTED_PLAIN_RE.test(twin.name)) {
      if (countsAs(lbl, twin, serving)) return { plain: twinId, twinSwapped: true };
    }
    if (twin && !(hasAddedSalt && UNSALTED_PLAIN_RE.test(twin.name)) && lbl.nutrients["307"] !== undefined && pf.nutrients["307"] !== undefined && twin.nutrients["307"] !== undefined) {
      const prodNa100 = (lbl.nutrients["307"] * 100) / lbl.per.quantity;
      if (Math.abs(prodNa100 - twin.nutrients["307"]) + 50 < Math.abs(prodNa100 - pf.nutrients["307"]) && countsAs(lbl, twin, serving)) {
        return { plain: twinId, twinSwapped: true };
      }
    }
    return { plain: plainCand };
  }
  if (twin && !(hasAddedSalt && UNSALTED_PLAIN_RE.test(twin.name)) && lbl.nutrients["307"] !== undefined) {
    const noNa = { ...lbl.nutrients }; delete noNa["307"];
    if (countsAs({ per: lbl.per, nutrients: noNa }, pf, serving) && countsAs(lbl, twin, serving))
      return { plain: twinId, twinSwapped: true };
  }
  if (MACRO_KEYS.every((id) => lbl.nutrients[id] !== undefined)) {
    const tryDrop = (target: PlainFood, id: string, swapped: boolean) => {
      for (const bad of SUB_DROP) {
        if (lbl.nutrients[bad] === undefined) continue;
        const trimmed = { ...lbl.nutrients }; delete trimmed[bad];
        if (!contradiction({ per: lbl.per, nutrients: trimmed }) && countsAs({ per: lbl.per, nutrients: trimmed }, target, serving))
          return { plain: id, dropNutrient: bad, ...(swapped && { twinSwapped: true }) };
      }
      return undefined;
    };
    const dropped = tryDrop(pf, plainCand, false) ?? (twin ? tryDrop(twin, twinId!, true) : undefined);
    if (dropped) return dropped;
  }
  return { like: plainCand };
}

type ImportHistory = Pick<OffRow, "scans" | "has_image" | "label_at" | "created_at" | "creator">;
const copiedFromUsda = (r: ImportHistory) =>
  r.scans === 0 && r.has_image === 0 && r.label_at <= r.created_at && usdaImport(r.creator);

/** This two-day menu import used 13–30 digit IDs for restaurant orders, even for a
 * fountain drink. Some fit a GTIN by length and check digit. They do not identify a package. */
export const menuId = (r: Pick<OffRow, "creator" | "created_at" | "brand" | "name">) =>
  r.creator === "openfoodfacts-contributors" && r.created_at >= "2025-02-20" && r.created_at < "2025-02-22"
  && !!r.brand && r.name.toLowerCase().startsWith(r.brand.toLowerCase() + ", ");

/** A reused code can have an old USDA title and pack size in OFF long after the food changed. */
export function obsoleteCopy(off: ImportHistory & Pick<OffRow, "name" | "generic_name">, description: string, date: string) {
  if (!copiedFromUsda(off) || date <= off.created_at.slice(0, 10)) return false;
  const old = stems(off.name || off.generic_name), current = stems(description);
  return old.length > 0 && current.length > 0 && !old.some((word) => current.includes(word));
}

const offToSource = (r: OffRow, brand: string): SourceRecord => {
  const name = r.name || r.generic_name;
  const rawServ = r.serving_quantity && r.serving_quantity > 0 && r.serving_quantity <= 1500 ? r.serving_quantity : null;
  const nutrients = JSON.parse(r.nutrients_json) as Nutrients;
  const serv = normalizeServingQty(rawServ, r.serving_size, name, nutrients.k);
  const perUnit = resolveUnit({ source: "off", rawUnit: r.per_unit, serv, servText: r.serving_size, qty: r.quantity, name, brand, cats: r.categories, nutrients });
  return {
    source: "off", date: r.label_at.slice(0, 10), perUnit, servingQty: serv,
    servingText: r.serving_size?.trim() || undefined,
    nutrients, name, brand, ingredients: r.ingredients, categories: r.categories,
    modifiedBy: r.modified_by,
    isStaleUsdaCopy: copiedFromUsda(r),
  };
};
const usdaToSource = (r: UsdaRow, brand: string): SourceRecord => {
  const nutrients = JSON.parse(r.nutrients_json) as Nutrients;
  const rawServ = r.serving_size && r.serving_size > 0 && r.serving_size <= 1500 ? r.serving_size : null;
  const serv = normalizeServingQty(rawServ, r.household_serving, r.description, nutrients.k);
  const perUnit = resolveUnit({ source: "usda", rawUnit: r.per_unit, serv, servText: r.household_serving, qty: r.package_weight, name: r.description, brand, cats: r.category, nutrients });
  return {
    source: "usda", date: (r.modified_date || r.available_date || r.publication_date || "").slice(0, 10),
    perUnit, servingQty: serv, servingText: serv ? r.household_serving?.trim() || undefined : undefined,
    nutrients, name: r.description, brand, ingredients: r.ingredients, categories: r.category,
  };
};

/** Judge each label before merging. Even filling in a missing mineral would otherwise revive an outdated value.
 * A USDA import mirrored by Open Food Facts is not an independent observation of the package. */
export function currentNutrition(off: SourceRecord | null, usda: SourceRecord[], seen: boolean) {
  if (seen) return mergeNutrition(off, usda);
  const current = (source: SourceRecord) => Boolean(source.date) && !isStaleProduct(0, false, source.date);
  const printed = off && current(off) && !(off.isStaleUsdaCopy && usda.length) ? off : null;
  return mergeNutrition(printed, usda.filter(current));
}

/** Servings of up to so much are taken for one amount, in g or mL. */
const AMOUNTS = [0.5, 1.5, 5, 15, 30, 100, Infinity];
const amountClass = (p: InternalProduct) => AMOUNTS.findIndex((most) => (p.serving?.quantity ?? 100) <= most);
/**
 * Whether a product's numbers are a form left empty, when they are nothing but zeros: some fill it in so, and noodles that
 * count nothing would be logged as that. The other names tell: every word and pair of words says how much likelier it is on
 * what has less than 5 kcal in as much, which prints as 0, than on what has more. "Seltzer" and "vinegar" nearly always are,
 * "chips" hardly ever, and "olive oil" is in a spray of 0.25 g but not in a spoon. A zero says nothing about more than its
 * own serving. Forms with something in them are left empty about once in 1,000, so a zero is believed unless by its name it is
 * 10 times likelier to have something: then it is right 99 times in 100. A wrong zero is logged unseen, while a product
 * without numbers only asks for a photo.
 */
export function emptyForms(all: InternalProduct[]): (p: InternalProduct, counted?: InternalProduct) => boolean {
  const words = (p: InternalProduct) => {
    const name = stems(p.name);
    return new Set([...name, ...name.slice(1).map((word, at) => `${name[at]} ${word}`), `by ${brandCollapseKey(p.brand)}`, p.perUnit]);
  };
  /** For each amount, how many have nothing in it, and how many something. */
  type Counts = [nothing: number, something: number][];
  const none = (): Counts => AMOUNTS.map(() => [0, 0]);
  const total = none(), counts = new Map<string, Counts>(), said = new Map<InternalProduct, (0 | 1 | undefined)[]>();
  for (const p of all) {
    const { k } = p.nutrients100;
    if (k === undefined || (!k && !p.serving)) continue;
    const own = amountClass(p), prints = (k * (p.serving?.quantity ?? 100)) / 100;
    const says = AMOUNTS.map((most, at) => (prints >= 5 ? Number(k * most >= 500) : at <= own ? 0 : undefined) as 0 | 1 | undefined);
    said.set(p, says);
    for (const to of [total, ...[...words(p)].map((word) => counts.get(word) ?? counts.set(word, none()).get(word)!)])
      says.forEach((kind, at) => { if (kind !== undefined) to[at]![kind]++; });
  }
  // A package has no say in what it is itself, by either source.
  return (p, counted = p) => {
    const { k } = p.nutrients100;
    if (k || Object.values(p.nutrients100).some((amount) => amount > 0)) return false;
    if (k === undefined) return !p.serving;
    const at = amountClass(p), itself = said.get(counted)?.[at], own = words(counted);
    const others = (all: Counts | undefined, isOwn: boolean) => (all?.[at] ?? [0, 0]).map((many, kind) => many - Number(isOwn && kind === itself)) as Counts[number];
    const [nothing, something] = others(total, true), usual = (nothing + 1) / (nothing + something + 2), before = Math.log(usual / (1 - usual));
    // A word nobody else uses says what is usual, so nothing.
    const odds = [...words(p)].reduce((sum, word) => {
      const [zero, more] = others(counts.get(word), own.has(word));
      return sum + Math.log((zero + usual) / (more + 1 - usual)) - before;
    }, before);
    return odds < -Math.log(10);
  };
}

/**
 * What a package weighs, by the source its numbers are from, or else by the other. No more than a serving is only taken when it
 * is said to be a whole can or bar, and less than two of Open Food Facts, where many type a serving's, when USDA says nothing.
 */
export function pickPackage(source: InternalProduct["source"], off: Pick<OffRow, "quantity" | "serving_size"> | null, usda: Pick<UsdaRow, "package_weight" | "household_serving"> | null, unit: "g" | "mL", serv: number | null): { grams?: number; milliliters?: number } | undefined {
  const key = unit === "g" ? "grams" : "milliliters";
  const read = (text = "", serving = "") => {
    if (!text) return;
    const net = parsePackageSize(text, unit);
    // A can of soup can be sold by weight and served by volume. Keep the net
    // for size searches without assuming a density or comparing unlike units.
    if (!net) {
      const other = parsePackageSize(text, unit === "g" ? "mL" : "g");
      return other ? { [unit === "g" ? "milliliters" : "grams"]: other } : undefined;
    }
    const isWhole = /\b(can|bottle|container|package|pack|packet|pouch|bag|bar|box|carton|tub|jar)s?\b/i.test(`${text} ${serving}`) || /\b(cup|pint|quart|gallon)s?\b/i.test(text);
    if (!serv || net > serv * 1.02 || (isWhole && (net >= serv * 0.95 || (serv === 100 && !parseServingCount(serving))))) return { [key]: net };
  };
  // OFF's product_quantity is a unitless parse of quantity. Falling back to it can turn mL into grams.
  const byOff = read(off?.quantity, off?.serving_size);
  const byUsda = read(usda?.package_weight, usda?.household_serving);
  if (byUsda?.[key] && (source === "usda" || !byOff?.[key] || (serv && byOff[key] < 2 * serv))) return byUsda;
  if (byOff?.[key]) return byOff;
  return source === "usda" ? byUsda ?? byOff : byOff ?? byUsda;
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

/** How many of the numbers that are compared a package tells, besides its calories. */
const told = ({ nutrients100 }: InternalProduct) => ["p", "f", "c", "606", "269", "291", "307"].filter((id) => nutrients100[id] !== undefined).length;
const tellsCalories = ({ nutrients100 }: InternalProduct) => nutrients100.k !== undefined;
const hasMacros = (n: Nutrients) => n.p !== undefined && n.f !== undefined && n.c !== undefined;
/** What a product tells once a package joins it: its own numbers, and those only the package has. */
const withAlso = (product: InternalProduct, one: InternalProduct): InternalProduct => ({ ...product, nutrients100: { ...one.nutrients100, ...product.nutrients100 } });
/** What a product tells that a package doesn't. */
const beyond = (one: InternalProduct, product: InternalProduct): InternalProduct =>
  ({ ...product, nutrients100: Object.fromEntries(Object.entries(product.nutrients100).filter(([id]) => one.nutrients100[id] === undefined)) });

function canCollapse(a: InternalProduct, b: InternalProduct, fromReader = false): boolean {
  if (a.nameOnly || b.nameOnly) {
    if (a.nameOnly && b.nameOnly) return false;
    if (a.nameOnly && a.previous) a = { ...a, ...a.previous };
    if (b.nameOnly && b.previous) b = { ...b, ...b.previous };
    if (!tellsCalories(a) || !tellsCalories(b) || a.perUnit !== b.perUnit) return false;
  }
  if (!fromReader && !(tellsCalories(a) && tellsCalories(b)) && variantsDiffer(a.name, b.name)) return false;
  const la = productLabel(a), lb = productLabel(b);
  // A serving of either has to count the same, since either can be the one that is logged. A spoonful tells too little.
  const all = [a, b].flatMap(({ serving }) => serving?.quantity ?? []), whole = all.filter((amount) => amount >= 15);
  const servings = whole.length ? whole : [Math.max(...all, 0) || 100], names = `${a.name} ${b.name}`;
  const [one, other] = la.per.unit === lb.per.unit ? [la, lb] : [labelInGrams(la, names), labelInGrams(lb, names)];
  return servings.every((amount) => countsTheSame(one, other, amount));
}

/** What a container of each package is, by its own label. */
function containersOf({ containers, barcodes: [barcode], serving }: InternalProduct): NonNullable<InternalProduct["containers"]> {
  const count = parseServingCount(serving?.text);
  return containers ?? (count?.unit === "container" ? { [barcode!]: { [serving!.unit === "mL" ? "milliliters" : "grams"]: tidy(serving!.quantity / count.quantity) } } : {});
}

// A per-100 entry is often just the basis for comparison. A count such as "1 pouch (100 g)"
// is evidence that it really is the portion on that package.
const referenceAmount = (serving: ServingSpec) => serving.quantity === 100 && !parseServingCount(serving.text);

/** Each package's own serving, by barcode. */
function servingsOf({ servings, barcodes: [barcode], serving }: InternalProduct): Record<string, ServingSpec> {
  return servings ?? (serving ? { [barcode!]: serving } : {});
}

const sameAmount = (a: number, b: number) => Math.abs(a - b) <= 0.005 * Math.max(a, b);
// A close enough match to share a search result can still have different numbers on the wrapper.
function packagePanel(one: InternalProduct, quantity: number, per: Product["per"], shared: Nutrients, source: Product["source"]) {
  const n = one.nutrients100;
  if (one.nameOnly || n.k === undefined || !hasMacros(n)) return;
  // A shorter panel doesn't confirm another package's extra nutrients or its source.
  if (one.perUnit === per.unit && one.source === source && Object.keys(n).length === Object.keys(shared).length &&
    Object.entries(n).every(([id, v]) => shared[id] !== undefined && sameAmount(v, shared[id]! * 100 / per.quantity))) return;
  const nutrients = withoutExcess(Object.fromEntries(Object.entries(n).map(([id, v]) => [id, printedNum(v * quantity / 100)])));
  if (contradiction({ per: { quantity, unit: one.perUnit }, nutrients })) return;
  return { source: one.source, nutrients };
}

const sameServingSize = (a: NonNullable<Product["size"]>, b?: Product["size"]) =>
  Boolean(b && a.unit === b.unit && sameAmount(a.quantity, b.quantity));

/** Whose numbers a product takes comes first, so what is joined is compared with that one: "counts the same" doesn't chain. */
const byNumbers = (preferred?: InternalProduct) => (a: InternalProduct, b: InternalProduct) => {
  const freshUsda = (x: InternalProduct) => Number(x.source === "usda" && x.date >= "2022");
  const servRank = (x: InternalProduct) => Math.min(x.serving?.quantity ?? 0, 15);
  return Number(tellsCalories(b)) - Number(tellsCalories(a)) || Number(b === preferred) - Number(a === preferred) ||
    Number(hasMacros(b.nutrients100)) - Number(hasMacros(a.nutrients100)) ||
    Number(b.source === "label") - Number(a.source === "label") || told(b) - told(a) ||
    servRank(b) - servRank(a) || freshUsda(b) - freshUsda(a) || b.date.localeCompare(a.date) ||
    Number(b.source === "usda") - Number(a.source === "usda") || b.scans - a.scans || a.barcodes[0]!.localeCompare(b.barcodes[0]!);
};
/** Whether every label of one counts the same as the numbers of the other. */
const canJoin = (first: InternalProduct, one: InternalProduct, fromReader = false) =>
  (one.labels ?? [one]).every((label) => canCollapse(first, label, fromReader));

function mergeGroup(list: InternalProduct[], canonicalBrand?: string | null, preferred?: InternalProduct): InternalProduct {
  list.sort((a, b) =>
    Number(b === preferred) - Number(a === preferred) ||
    b.scans - a.scans || Number(Object.keys(b.nutrients100).length > 0) - Number(Object.keys(a.nutrients100).length > 0) ||
    Number(b.hasImage) - Number(a.hasImage) || b.date.localeCompare(a.date) || a.barcodes[0]!.localeCompare(b.barcodes[0]!),
  );
  const p = list[0]!;
  // Compare all the labels when grouping, but publish one actual panel. A missing vitamin on a new
  // formula cannot be filled in from a sibling barcode with similar calories.
  const nWin = list.filter((x) => Object.keys(x.nutrients100).length > 0).sort(byNumbers(preferred))[0] ?? p;
  const barcodes = [...new Set(list.flatMap((x) => x.barcodes))].sort();
  const nutrients100: Nutrients = { ...nWin.nutrients100 };
  const labels = list.flatMap((x) => x.labels ?? [x]);
  // The serving of the one scanned most, unless a label no longer counts the same in as much.
  const matching = list.filter(({ serving }) => serving?.unit === nWin.perUnit);
  const usual = matching.find((x) => !referenceAmount(x.serving!))?.serving ?? matching[0]?.serving ?? list.find((x) => x.serving)?.serving ?? null;
  const serv = labels.every((one) => canCollapse({ ...nWin, serving: usual }, one, true)) ? usual : (nWin.serving ?? usual);
  const plainHolder = list.find((x) => x.plainCand && x.plainCand !== "none") ?? list.find((x) => x.plainCand);
  return {
    barcodes, market: p.market, name: p.name, shortName: p.shortName ?? list.find((x) => x.shortName)?.shortName,
    brand: canonicalBrand !== undefined ? canonicalBrand : p.brand, perUnit: nWin.perUnit, nutrients100, macrosRescaled: nWin.macrosRescaled,
    serving: serv, ...packageDetails(list), labels,
    ingredients: list.find((x) => x.source === "usda" && x.ingredients)?.ingredients ?? p.ingredients ?? list.find((x) => x.ingredients)?.ingredients,
    parts: p.parts ?? list.find((x) => x.parts)?.parts, plainCand: plainHolder?.plainCand,
    source: nWin.source, sourceUrl: nWin.sourceUrl, scans: list.reduce((s, x) => s + x.scans, 0),
    hasImage: list.some((x) => x.hasImage), date: nWin.date,
  };
}

function packageDetails(list: InternalProduct[]) {
  const packages: Record<string, { grams?: number; milliliters?: number }> = {};
  const containers: InternalProduct["packages"] = {};
  const servings: Record<string, ServingSpec> = {};
  for (const x of list) {
    // A matching old 12 oz can still holds 12 oz, even if the current label came from a 20 oz bottle.
    const pack = x.nameOnly && x.previous ? { ...x, ...x.previous } : x;
    Object.assign(packages, pack.packages);
    Object.assign(containers, containersOf(pack));
    Object.assign(servings, servingsOf(pack));
  }
  return { packages, containers, servings };
}

// --- Consolidated Curation (`curation.tsv`) ---

const PREVIOUS_HEADER = "barcode\tdrop\tnumbers\tsame\tname\tshort\tbrand\tplain\tparts\tseen_name\tseen_macros";
export const CURATION_HEADER = PREVIOUS_HEADER + "\tportion";
const Portion = Product.shape.serving.unwrap().extend({
  total: z.number().positive().optional(), ingredients: Product.shape.ingredients.nullable(), market: Product.shape.market,
  ...PackagePanel.omit({ source: true }).partial().shape,
});
export type SeenMacros = { k?: number; p?: number; f?: number; c?: number; sug?: number; na?: number };
export type CurationEntry = {
  barcode: string;
  drop?: "foreign" | "notfood";
  numbers?: "serving" | "macros" | "wrong";
  same?: { target: string; force: boolean; prefer: boolean };
  name?: string;
  short?: string;
  brand?: string;
  plain?: string;
  parts?: Product["parts"];
  seenName?: string;
  seenMacros?: SeenMacros;
  portion?: z.output<typeof Portion>;
};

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
    if (o.closest !== undefined && (typeof o.closest !== "string" || !PLAIN.has(o.closest))) return `unknown part closest id: ${String(o.closest)}`;
    out.push({ name: o.name.trim(), ...(typeof o.closest === "string" && { closest: o.closest }), grams: tidy(o.grams), counted: o.counted });
  }
  return out;
}

function parseSeenMacros(raw: string): SeenMacros | string {
  const parts = raw.split("/");
  if (parts.length !== 6) return `seen_macros must have 6 slash-separated slots ("${raw}")`;
  const vals: (number | undefined)[] = [];
  for (const p of parts) {
    if (p === "?") { vals.push(undefined); continue; }
    const n = Number(p);
    if (!p || !Number.isFinite(n) || n < 0) return `invalid seen_macros value "${p}"`;
    vals.push(n);
  }
  return { k: vals[0], p: vals[1], f: vals[2], c: vals[3], sug: vals[4], na: vals[5] };
}

/** Parses and strictly validates `curation.tsv`; throws on missing header, bad columns, unknown values, or duplicate barcodes. */
export function parseCuration(text: string, source = CURATION_FILE): CurationEntry[] {
  const lines = text.split("\n");
  const header = (lines[0] ?? "").replace(/\r$/, "");
  if (header !== CURATION_HEADER && header !== PREVIOUS_HEADER) {
    throw new Error(`${source}:1 invalid header (expected "${CURATION_HEADER}")`);
  }
  const columns = header.split("\t").length;
  const seen = new Set<string>();
  const out: CurationEntry[] = [];
  for (let i = 1; i < lines.length; i++) {
    const raw = lines[i]!.replace(/\r$/, "");
    if (!raw) continue;
    const cols = raw.split("\t");
    if (cols.length !== columns) throw new Error(`${source}:${i + 1} expected ${columns} tab-separated columns, got ${cols.length}`);
    const [rawBc, drop, numbers, same, name, short, brand, plain, parts, seenName, seenMacros, portion] = cols as string[];
    const fail = (msg: string) => new Error(`${source}:${i + 1} (${rawBc}): ${msg}`);
    let barcode: string;
    try { barcode = packageId(rawBc!.trim()); } catch { throw fail(`invalid barcode "${rawBc}"`); }
    if (seen.has(barcode)) throw fail(`duplicate barcode ${barcode}`);
    seen.add(barcode);

    const entry: CurationEntry = { barcode };
    if (drop) {
      if (drop !== "foreign" && drop !== "notfood") throw fail(`invalid drop "${drop}"`);
      entry.drop = drop;
    }
    if (numbers) {
      if (numbers !== "serving" && numbers !== "macros" && numbers !== "wrong") throw fail(`invalid numbers "${numbers}"`);
      entry.numbers = numbers;
    }
    if (same) {
      const force = same.startsWith("!"), prefer = force || same.startsWith("^");
      const rawTarget = prefer ? same.slice(1) : same;
      let target: string;
      try { target = packageId(rawTarget); } catch { throw fail(`invalid same target "${same}"`); }
      if (target === barcode) throw fail("same target cannot equal barcode");
      entry.same = { target, force, prefer };
    }
    if (name) entry.name = name;
    if (short) entry.short = short;
    if (brand) entry.brand = brand;
    if (plain) {
      if (plain !== "none" && !PLAIN.has(plain)) throw fail(`unknown plain food id "${plain}"`);
      entry.plain = plain;
    }
    if (parts) {
      const parsed = parseParts(parts);
      if (typeof parsed === "string") throw fail(`invalid parts: ${parsed}`);
      entry.parts = parsed;
    }
    if (seenName) entry.seenName = seenName;
    if (seenMacros) {
      const parsed = parseSeenMacros(seenMacros);
      if (typeof parsed === "string") throw fail(parsed);
      entry.seenMacros = parsed;
    }
    if (portion) {
      let rawPortion: unknown;
      try { rawPortion = JSON.parse(portion); } catch { throw fail("invalid JSON in package portion"); }
      const parsed = Portion.safeParse(rawPortion);
      if (!parsed.success) throw fail(`invalid package portion: ${z.prettifyError(parsed.error)}`);
      const { quantity, unit, nutrients, sourceUrl, ingredients, market } = parsed.data;
      if (market && !sourceUrl) throw fail("market without a package photo");
      if (ingredients !== undefined && !nutrients) throw fail("ingredients without a panel");
      if (nutrients) {
        if (!sourceUrl) throw fail("panel without a source URL");
        if (nutrients.k === undefined) throw fail("panel without calories");
        const kept = withoutExcess(nutrients);
        if (kept !== nutrients) throw fail(`invalid panel: nutrients exceeding totals: ${Object.keys(nutrients).filter((id) => !(id in kept)).join(", ")}`);
        const problem = contradiction({ per: { quantity, unit }, nutrients });
        if (problem) throw fail(`invalid panel: ${problem}`);
      }
      entry.portion = parsed.data;
    }
    out.push(entry);
  }
  return out;
}

/** Reads `curation.tsv`, failing early with instructions when missing or malformed. */
export function loadCuration(path = CURATION_FILE): CurationEntry[] {
  if (!existsSync(path)) {
    throw new Error(`Missing required curation file ${path}. Run \`bun scripts/food-db/download.ts\` to fetch it from the current release.`);
  }
  return parseCuration(readFileSync(path, "utf8"), path);
}

/** True when current `nutrients100` still resemble the source numbers the curation decision judged. */
function stillMatchesSeen(n: Nutrients, snap: SeenMacros | undefined): boolean {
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

/** Whether the package isn't the one a decision was about any more: neither its name nor its numbers, if it had any, are what was seen. */
function isAnother(rec: InternalProduct, { seenName, seenMacros }: CurationEntry): boolean {
  if (!seenName || (seenMacros && stillMatchesSeen(rec.nutrients100, seenMacros))) return false;
  const [now, then] = [rec.name, seenName].map((name) => new Set(stems(name))) as [Set<string>, Set<string>];
  return [...now].filter((word) => then.has(word)).length * 2 < Math.min(now.size, then.size);
}

/** True when `current` adds genuine flavor/variant specificity over a short/generic curated `proposed` name relative to `seenName`. */
function isStrictlyMoreSpecific(current: string, proposed: string, seenName: string | undefined, brand: string | null): boolean {
  if (!seenName || current.includes(",")) return false;
  const bSet = new Set(brand ? stems(brand) : []);
  const pMeaningful = [...new Set(stems(proposed))].filter((w) => !HARMLESS_WORDS.has(w) && !bSet.has(w));
  if (pMeaningful.length > 2) return false;
  const cSet = new Set(stems(current)), pList = [...new Set(stems(proposed))], tSet = new Set(stems(seenName));
  if (!pList.length || pList.some((w) => !cSet.has(w))) return false;
  const novel = [...cSet].filter((w) => !tSet.has(w) && !HARMLESS_WORDS.has(w) && !bSet.has(w) && !/^\d+$/.test(w));
  return novel.length >= 1;
}

/** An Open Food Facts import of the same USDA label can have fewer fields and extra decimal places. */
function repeatedPanel(a: BySource, b: BySource) {
  if (a.perUnit !== b.perUnit || !sameAmount(a.serving?.quantity ?? 0, b.serving?.quantity ?? 0)) return false;
  if (a.nutrients100.k === undefined || b.nutrients100.k === undefined) return false;
  return Object.entries(a.nutrients100).every(([id, value]) => {
    const other = b.nutrients100[id];
    return other === undefined || sameAmount(value, other);
  });
}

/** A package by the source that wasn't taken, or without numbers when there is none. */
const byOther = ({ other }: InternalProduct) => ({ ...(other ?? { nutrients100: {} }), other: undefined });

/**
 * Applies settled per-package curation to `records`:
 * 1. Per-package `drop` and `numbers` (with staleness check against `seenMacros`) BEFORE any packages are joined.
 * 2. Order-independent `same` groups. A stale label always has to agree with a current one.
 * 3. Product metadata (`name`, `short`, `brand`, `parts`, `plain`, with staleness check on `name` against `seenName`).
 */
export function applyCuration(
  records: InternalProduct[],
  all: CurationEntry[],
  drop: (reason: DropReason, row: Record<string, unknown>) => void = () => {},
) {
  const counts = {
    entries: all.length, missingFromSource: 0, stalePackages: 0,
    staleNumbersSkipped: 0, genericNameSkipped: 0, sameContradictions: 0,
    applied: {} as Record<string, number>,
  };
  const inc = (k: string) => (counts.applied[k] = (counts.applied[k] ?? 0) + 1);
  const reviewed = new Map<string, { quantity: number; unit: "g" | "mL"; panel?: z.output<typeof PackagePanel> }>();
  const byBc = new Map<string, InternalProduct>();
  for (const r of records) for (const bc of r.barcodes) byBc.set(bc, r);
  const changed = new Set(all.flatMap((c) => { const rec = byBc.get(c.barcode); return rec && isAnother(rec, c) ? c.barcode : []; }));
  counts.stalePackages = changed.size;
  // A package whose twin became another product only loses that link.
  const curation = all.flatMap((c) => (changed.has(c.barcode) ? [] : c.same && changed.has(c.same.target) ? { ...c, same: undefined } : c));

  // 1. Per-package drop & numbers (strictly before joining packages so one bad package never empties its siblings)
  for (const c of curation) {
    const rec = byBc.get(c.barcode);
    if (!rec) {
      counts.missingFromSource++;
      continue;
    }
    if (c.drop) {
      rec.droppedReason = c.drop === "foreign" ? "reading_foreign" : "reading_notfood";
      drop(rec.droppedReason, { barcodes: rec.barcodes, name: rec.name, brand: rec.brand });
      inc(`drop:${c.drop}`);
      continue;
    }
    if (!c.numbers && !c.portion) continue;
    const hasN = Object.keys(rec.nutrients100).length > 0;
    if (hasN && !checkLabelContradiction(rec.nutrients100, rec.perUnit, rec.serving?.quantity ?? null, rec.name) && !stillMatchesSeen(rec.nutrients100, c.seenMacros)) {
      counts.staleNumbersSkipped++;
      continue;
    }
    if (c.numbers) {
      delete rec.previous;
      const serv = c.portion?.quantity ?? rec.serving?.quantity ?? 0;
      let scaled: Nutrients | undefined;
      if (c.numbers === "macros" && !rec.macrosRescaled && hasN && serv >= 5 && serv < 98) {
        scaled = rescaleMacrosByServing(rec.nutrients100, serv);
      } else if (c.numbers === "serving" && hasN && serv >= 5 && serv <= 750) {
        scaled = rescaleAllByServing(rec.nutrients100, serv);
      }
      if (scaled && !checkLabelContradiction(scaled, rec.perUnit, serv, rec.name)) {
        rec.nutrients100 = scaled;
        rec.macrosRescaled = true;
        inc("numbers:" + c.numbers);
      } else {
        if (rec.other && repeatedPanel(rec, rec.other)) delete rec.other;
        inc(rec.other ? "numbers:other_source" : "numbers:removed");
        if (!rec.other) rec.serving = null;
        Object.assign(rec, byOther(rec));
      }
    }
    if (c.portion) {
      // A verified serving can replace a multipack weight. It cannot convert a weight-based
      // panel to a volume-based one or vice versa.
      const { quantity, unit, text, total, nutrients, sourceUrl, ingredients, market } = c.portion;
      if (nutrients && sourceUrl) {
        // The per-100 form is for comparisons. A scan should still see the exact rounded amounts.
        // A colliding barcode can supply another product's ingredients even after the panel is fixed.
        if (ingredients !== undefined) rec.ingredients = ingredients ?? undefined;
        rec.nutrients100 = scaled(nutrients, 100 / quantity);
        rec.source = "label";
        rec.sourceUrl = sourceUrl;
        rec.nameOnly = false;
        delete rec.previous;
      } else if (rec.perUnit !== unit && Object.keys(rec.nutrients100).length) continue;
      reviewed.set(c.barcode, { quantity, unit, panel: nutrients && sourceUrl ? { nutrients, sourceUrl, source: "label" } : undefined });
      if (market) rec.market = market;
      rec.perUnit = unit;
      rec.serving = { quantity, unit, ...(text && { text }) };
      rec.packages = total ? { [c.barcode]: unit === "g" ? { grams: total } : { milliliters: total } } : {};
      inc("portion");
    }
  }

  for (const rec of records) if (contradiction(productLabel(rec))) rec.nutrients100 = {};

  // 2. `same` groups. A package can be the same as one that is itself the same as a third, so the links are followed to the
  // end, and the order of the rows doesn't matter.
  const removed = new Set<InternalProduct>();
  type Links = Map<InternalProduct, NonNullable<CurationEntry["same"]>>;
  const linksOf = (force: boolean): Links =>
    new Map(curation.flatMap(({ barcode, same }) => {
      const rec = byBc.get(barcode), target = byBc.get(same?.target ?? "");
      // The same name and barcode family can refer to a different formula across borders.
      if (!rec || !target || rec === target || rec.market !== target.market || rec.droppedReason || target.droppedReason) return [];
      const forced = same?.force && !rec.nameOnly && !target.nameOnly;
      return same && forced === force ? [[rec, same]] : [];
    }));
  const groupsOf = (links: Links) => {
    const groups = new Map<InternalProduct, InternalProduct[]>();
    const to = (rec: InternalProduct) => byBc.get(links.get(rec)?.target ?? "");
    for (const rec of links.keys()) {
      const path = [rec];
      let next = to(rec);
      for (; next && !path.includes(next); next = to(next)) path.push(next);
      // Two that name each other are one group, of the lower barcode.
      const end = next ? path.slice(path.indexOf(next)).toSorted((a, b) => a.barcodes[0]!.localeCompare(b.barcodes[0]!))[0]! : path.at(-1)!;
      if (end !== rec) (groups.get(end) ?? groups.set(end, []).get(end)!).push(rec);
    }
    return { groups, to };
  };
  const merge = (list: InternalProduct[], preferred?: InternalProduct) => {
    for (const one of list) removed.add(one);
    const merged = mergeGroup(list, undefined, preferred);
    for (const bc of merged.barcodes) byBc.set(bc, merged);
    records.push(merged);
    return merged;
  };
  // Those that are the target whatever they say are one package with it from here on, and it speaks for them.
  const forced = linksOf(true);
  for (const [target, members] of groupsOf(forced).groups) {
    // A forced link settles the identity despite a bad panel. Even a seemingly plausible "1 can"
    // from that panel can be the weight of an entire multipack.
    if (tellsCalories(target)) for (const one of members) {
      if (canCollapse(target, one, true)) continue;
      Object.assign(one, { nutrients100: {}, serving: null, servings: {}, containers: {}, ingredients: undefined });
    }
    delete merge([target, ...members], target).labels;
  }
  if (forced.size) counts.applied["same:force"] = forced.size;
  // The others have to count the same as the target, and as what those whose numbers the product takes tell together. One
  // that doesn't leaves with what was linked to it, which can change whose numbers those are, so then all is looked at again.
  const links = linksOf(false);
  for (;;) {
    const { groups, to } = groupsOf(links);
    const preferred = (target: InternalProduct, members: InternalProduct[]) => (members.some((one) => links.get(one)!.prefer) ? target : undefined);
    const apart = [...groups].flatMap(([target, members]) => {
      const odd = new Set(members.filter((one) => !canCollapse(target, one, true)));
      const [first, ...others] = [target, ...members].filter((one) => !odd.has(one)).sort(byNumbers(preferred(target, members)));
      let tells = first!;
      for (const one of others) if (one === target || canCollapse(tells, one, true)) tells = withAlso(tells, one); else odd.add(one);
      const leavesWithAnother = (one: InternalProduct): boolean => one !== target && (odd.has(one) || leavesWithAnother(to(one)!));
      return [...odd].filter((one) => !leavesWithAnother(to(one)!));
    });
    for (const one of apart) {
      counts.sameContradictions++;
      console.warn(`[curation] SAME CONTRADICTION ${one.barcodes[0]} (${one.name}) vs ${links.get(one)!.target}`);
      links.delete(one);
    }
    if (apart.length) continue;
    for (const [target, members] of groups) merge([target, ...members], preferred(target, members));
    break;
  }
  if (links.size) counts.applied.same = links.size;

  // 3. Name, short, brand, parts, plain
  for (const c of curation) {
    const rec = byBc.get(c.barcode);
    if (!rec || rec.droppedReason) continue;
    if (c.name) {
      if (isStrictlyMoreSpecific(rec.name, c.name, c.seenName, rec.brand)) counts.genericNameSkipped++;
      else { rec.name = c.name; inc("name"); }
    }
    if (c.short) { rec.shortName = c.short === "none" ? undefined : c.short; inc("short"); }
    // Cleaning source fields strips company suffixes that can be part of the brand printed on a package.
    if (c.brand) { rec.brand = c.brand === "none" ? null : c.brand; rec.brandRead = true; inc("brand"); }
    if (c.parts) { rec.parts = c.parts; inc("parts"); }
    if (c.plain) { rec.plainCand = c.plain; inc("plain"); }
  }

  const liveRecords = records.filter((r) => !removed.has(r) && !r.droppedReason);
  const nameDecisions = new Map<string, string>();
  // An old label can confirm its own barcode, but "Cut Green Beans" can be canned or frozen.
  // Among current labels, prefer the decision for the more frequently scanned product.
  for (const r of liveRecords.toSorted((a, b) => a.scans - b.scans)) if (r.plainCand && !r.nameOnly) {
    const dk = decisionKey(r.name, r.brand);
    if (r.plainCand !== "none" || !nameDecisions.has(dk)) nameDecisions.set(dk, r.plainCand);
  }
  return { records: liveRecords, nameDecisions, reviewed, counts };
}

/** A complete, sourced label can cover a gap in both imports. Check before filtering
 * so a discontinued or rejected product cannot reappear through its old correction. */
export function additionalPackages(entries: CurationEntry[], inSource: (barcode: string) => boolean): InternalProduct[] {
  const items: InternalProduct[] = [];
  for (const { barcode, name, brand, portion, drop } of entries) {
    if (!name || !brand || brand === "none" || !portion?.nutrients || drop || inSource(barcode)) continue;
    // applyCuration fills the serving, package and exact panel just as it does for an imported product.
    items.push({
      barcodes: [barcode], name, brand, perUnit: portion.unit, serving: null, packages: {},
      nutrients100: {}, macrosRescaled: false, source: "label", scans: 0, hasImage: false, date: "",
    });
  }
  return items;
}

/** USDA sometimes reports only the first 11 digits of a UPC-A. A missing leading zero is also
 * possible, so require other UPCs from this owner to support only the first interpretation. */
export function completedUPCs(
  usda: ReadonlyMap<string, readonly Pick<UsdaRow, "gtin_raw" | "brand_owner" | "modified_date" | "discontinued_date">[]>,
  off: ReadonlyMap<string, ImportHistory & Pick<OffRow, "market">>,
  curation: CurationEntry[],
) {
  const prefixes = new Set<string>();
  for (const [label] of usda.values()) {
    if (!label?.brand_owner || !/^\d{12}$/.test(label.gtin_raw)) continue;
    const code = label.gtin_raw;
    if (gtinCheckDigit(code.slice(0, -1)) === code[11]) prefixes.add(label.brand_owner + code.slice(0, 6));
  }
  const reserved = new Set(curation.flatMap((c) => c.same ? [c.barcode, c.same.target] : [c.barcode]));
  const aliases = new Map<string, string>();
  for (const [id, [label]] of usda) {
    if (!label?.brand_owner || label.discontinued_date || !label.modified_date || isStaleProduct(0, false, label.modified_date)) continue;
    const { gtin_raw: code, brand_owner: owner } = label;
    if (!/^0\d{10}$/.test(code) || gtinCheckDigit(code.slice(0, -1)) === code[10] || inStore(id)) continue;
    if (!prefixes.has(owner + code.slice(0, 6)) || prefixes.has(owner + "0" + code.slice(0, 5))) continue;
    const copy = off.get(id);
    if (copy && (copy.market !== "US" || !copiedFromUsda(copy))) continue;
    const full = packageId(code + gtinCheckDigit(code));
    // Even a retired or rejected label at the full code is evidence against guessing.
    if (!inStore(full) && !usda.has(full) && !off.has(full) && !reserved.has(full)) aliases.set(id, full);
  }
  return aliases;
}

/** Runs curation, brand+name collapsing, plain matching, and `checkRecord` validation on prepared single-barcode records. */
export function buildProductLines(
  packages: InternalProduct[],
  decisions: CurationEntry[],
  drop: (reason: DropReason, row: Record<string, unknown>) => void = () => {},
  completed: ReadonlyMap<string, string> = new Map(),
) {
  // In one order, whatever order they came in.
  const inOrder = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
  const singleProducts = packages.toSorted((a, b) => inOrder(a.barcodes[0]!, b.barcodes[0]!)), curation = decisions.toSorted((a, b) => inOrder(a.barcode, b.barcode));
  const isEmpty = emptyForms(singleProducts);
  for (const p of singleProducts) {
    if (p.other && isEmpty({ ...p, ...byOther(p) }, p)) delete p.other;
    if (isEmpty(p)) Object.assign(p, byOther(p));
  }
  const { records: readProducts, nameDecisions, reviewed, counts: curationCounts } = applyCuration(singleProducts, curation, drop);
  const originals = new Map<string, InternalProduct>();
  for (const one of packages) originals.set(one.barcodes[0]!, one);

  // Collapse branded duplicates: compare brands without spaces/punctuation/accents; a curated spelling wins, then the most common
  const unbranded: InternalProduct[] = [], byBrand = new Map<string, InternalProduct[]>();
  for (const p of readProducts) {
    const bk = brandCollapseKey(p.brand);
    if (!bk || p.nameOnly) unbranded.push(p); else (byBrand.get(bk) ?? byBrand.set(bk, []).get(bk)!).push(p);
  }
  const collapsed: InternalProduct[] = [...unbranded];
  let collapsedByName = 0;
  for (const items of byBrand.values()) {
    const spellCounts = new Map<string, { read: number; n: number; scans: number }>();
    for (const p of items) if (p.brand) { const c = spellCounts.get(p.brand) ?? { read: 0, n: 0, scans: 0 }; c.n++; c.scans += p.scans; if (p.brandRead) c.read++; spellCounts.set(p.brand, c); }
    const canonicalBrand = [...spellCounts.entries()].sort((a, b) => b[1].read - a[1].read || b[1].n - a[1].n || b[1].scans - a[1].scans || a[0].localeCompare(b[0]))[0]?.[0] ?? items[0]!.brand;
    const byKey = new Map<string, { item: InternalProduct; forms: Set<string> }[]>();
    for (const p of items) {
      // The name alone cannot tell a spoonable yogurt from a yogurt drink. An explicit
      // package link can resolve conflicting units, an automatic match cannot.
      const k = (p.market ?? "US") + "|" + p.perUnit + "|" + nameGroupStems(p.name, canonicalBrand, p.brand).join(" ");
      (byKey.get(k) ?? byKey.set(k, []).get(k)!).push({ item: p, forms: formWordsOf(p.name, canonicalBrand, p.brand) });
    }
    for (const group of byKey.values()) {
      if (group.length === 1) {
        const { item } = group[0]!;
        item.brand = canonicalBrand;
        collapsed.push(item);
        continue;
      }
      // The ones that tell the most make the products, and the others only join them.
      const order = byNumbers();
      group.sort((a, b) => order(a.item, b.item));
      const buckets: { items: InternalProduct[]; tells: InternalProduct; forms: Set<string>; seen: number }[] = [];
      for (const entry of group) {
        const { item, forms } = entry, seen = Object.keys(item.nutrients100).length ? item.scans + 1 : 0;
        const fits = buckets.filter((b) => !formsConflict(b.forms, forms) && canJoin(b.tells, item));
        // Where those differ in what this one leaves out, only a product that is nearly all of what's seen can say which it is.
        const [first, ...others] = fits, usual = fits.reduce((sum, b) => sum + b.seen, 0) * 0.8;
        const hit = others.every((b) => canCollapse(beyond(item, first!.tells), beyond(item, b.tells), true)) ? first : fits.find((b) => b.seen > usual);
        if (hit) { hit.items.push(item); hit.tells = withAlso(hit.tells, item); for (const w of forms) hit.forms.add(w); hit.seen += seen; collapsedByName++; }
        else buckets.push({ items: [item], tells: item, forms: new Set(forms), seen });
      }
      for (const b of buckets) collapsed.push(mergeGroup(b.items, canonicalBrand));
    }
  }

  // Older labels can confirm a single current formula under the very same name. Match
  // after grouping so an old package never picks the spelling, serving or nutrition.
  const identity = (p: InternalProduct) => (p.market ?? "US") + "|" + decisionKey(p.name, p.brand);
  const older = new Map<string, { old: InternalProduct; match?: InternalProduct | null }[]>();
  for (const p of unbranded) {
    if (!p.nameOnly || !p.previous || !p.brand || !hasMacros(p.previous.nutrients100)) continue;
    older.getOrInsertComputed(identity(p), () => []).push({ old: p });
  }
  for (const p of collapsed) {
    if (!p.brand || !tellsCalories(p) || !hasMacros(p.nutrients100)) continue;
    for (const entry of older.get(identity(p)) ?? []) {
      if (canCollapse(p, entry.old)) entry.match = entry.match === undefined ? p : null;
    }
  }

  // Plain-food matching + contract validation (shared `checkRecord` from `release.ts`, so release refuses 0)
  let plainMatched = 0, plainLiked = 0, plainTwinSwapped = 0, plainSubDropped = 0, finalStrippedNutrients = 0;
  // Keep only the sort keys and the emitted line. Retaining a second catalog of
  // nutrient objects alongside the raw labels costs several GB at this point.
  const finalRecords: { barcode: string; scans: number; hasN: boolean; json: string }[] = [];
  const add = (record: Product) => {
    // The extra barcode must find exactly the original package in its final group.
    if (completed.size && !record.market && (record.plain || record.nutrients?.k !== undefined)) {
      const original = record.barcodes;
      for (const code of original) {
        const alias = completed.get(code);
        if (!alias) continue;
        if (record.barcodes === original) record.barcodes = [...original];
        record.barcodes.push(alias);
        if (record.packages?.[code]) record.packages[alias] = record.packages[code];
      }
      if (record.barcodes !== original) record.barcodes.sort();
    }
    const { product: p, error } = checkRecord(record);
    if (error || !p) throw new Error(`Invalid product ${record.barcodes[0]} (${record.name}): ${error}`);
    // An old forced link can erase a newer reading. Check what a scan will actually see.
    for (const code of p.barcodes) {
      const expected = reviewed.get(code);
      if (!expected) continue;
      const pack = p.packages?.[code], serving = pack?.serving ?? p.serving, label = pack?.panel ?? p;
      if (serving?.unit !== expected.unit || serving.quantity !== expected.quantity ||
        (expected.panel && (label.sourceUrl !== expected.panel.sourceUrl || !Bun.deepEquals(label.nutrients, expected.panel.nutrients)))) {
        throw new Error(`Package ${code} lost its reviewed serving or panel while grouping ${p.name}`);
      }
    }
    finalRecords.push({ barcode: p.barcodes[0]!, scans: p.scans ?? 0, hasN: Boolean(p.nutrients), json: JSON.stringify(p) });
  };
  const attached = new Set<InternalProduct>();
  for (let p of collapsed) {
    if (p.nameOnly) continue;
    const hasN = Object.keys(p.nutrients100).length > 0;
    const lbl = hasN ? productLabel(p) : { per: { quantity: 100, unit: p.serving?.unit ?? p.perUnit }, nutrients: undefined as Nutrients | undefined };
    const exact = p.barcodes.length === 1 && reviewed.get(p.barcodes[0]!)?.panel;
    let nutrients = exact ? exact.nutrients : lbl.nutrients;
    let per = lbl.per as { quantity: number; unit: "g" | "mL" };
    if (nutrients) {
      nutrients = withoutExcess(nutrients);
      const c = contradiction({ per, nutrients });
      if (c) { nutrients = undefined; per = { quantity: 100, unit: p.perUnit }; finalStrippedNutrients++; }
    }
    // A reviewed package can still identify a scan after a bad panel is removed. Plain foods supply their own numbers.
    if (!p.scans && !nutrients && !p.ingredients && !PLAIN.has(p.plainCand ?? "") && !p.barcodes.some((code) => reviewed.has(code))) {
      drop("no_numbers_and_no_ingredients", { barcodes: p.barcodes, name: p.name, brand: p.brand });
      continue;
    }

    const exactOk = p.scans === 0 && Boolean(nutrients) && !NON_PLAIN_BRAND_RE.test(p.brand ?? "");
    const plainCand = p.plainCand ?? nameDecisions.get(decisionKey(p.name, p.brand)) ?? (exactOk ? exactPlainId(p.name, p.brand, p.ingredients) : undefined);
    let plain: string | undefined, like: string | undefined;
    if (plainCand && plainCand !== "none" && PLAIN.has(plainCand)) {
      const m = matchPlainWithTwin(nutrients ? { per, nutrients } : null, plainCand, p.serving, p.name, p.ingredients ?? "");
      plain = m.plain; like = m.like;
      // The plain food's numbers are what is logged then, so each package has to count the same as those too, or be its own.
      const isIt = (one: InternalProduct) => {
        if (one.nameOnly && one.previous) one = { ...one, ...one.previous };
        const { per, nutrients } = productLabel(one);
        return countsAs({ per, nutrients: Object.fromEntries(Object.entries(nutrients).filter(([id]) => id !== m.dropNutrient)) }, PLAIN.get(plain!)!, one.serving ?? p.serving);
      };
      const odd = plain ? (p.labels ?? []).filter((one) => !isIt(one)) : [];
      if (odd.length) {
        // A departing package may have supplied the serving, ingredients or numbers.
        // Choose again from those that remain, with their own labels intact.
        const { name, shortName, brand } = p;
        const kept = p.labels!.filter((one) => !odd.includes(one));
        const together = kept.length > 1 && kept.some(tellsCalories) ? [mergeGroup(kept)] : kept;
        collapsed.push(...[...odd, ...together].map((one) => ({ ...one, name, shortName, brand, plainCand })));
        continue;
      }
      if (m.dropNutrient && nutrients) { nutrients = { ...nutrients }; delete nutrients[m.dropNutrient]; plainSubDropped++; }
      if (plain) { plainMatched++; if (m.twinSwapped) plainTwinSwapped++; }
      else if (like) plainLiked++;
    }
    const matches = nutrients && older.get(identity(p))?.flatMap(({ old, match }) => {
      if (match !== p || !old.previous) return [];
      if (plain) {
        if (old.plainCand && old.plainCand !== plain) return [];
        if (!countsAs(productLabel({ ...old, ...old.previous }), PLAIN.get(plain)!, old.previous.serving)) return [];
      }
      return [old];
    });
    if (matches?.length) {
      const list = [p, ...matches];
      p = { ...p, barcodes: list.flatMap((x) => x.barcodes).sort(), ...packageDetails(list) };
      for (const old of matches) attached.add(old);
      collapsedByName += matches.length;
    }
    let { serving } = p, size = parseServingCount(serving?.text);
    // "1 container" is a cup of yogurt on one package and says nothing of the tub it was joined with, so where they
    // differ, each package's weight is its own container.
    const containers = containersOf(p), one = size?.unit === "container" ? serving!.quantity / size.quantity : undefined;
    const mixedContainers = Boolean(
      (one || Object.keys(containers).length) &&
      !p.barcodes.every((bc) => one && Math.abs((containers[bc]?.grams ?? containers[bc]?.milliliters ?? 0) - one) <= 0.02 * one),
    );
    if (mixedContainers && one) {
      size = undefined;
      serving = { quantity: serving!.quantity, unit: serving!.unit };
    }
    const baseWeights = mixedContainers ? { ...p.packages, ...containers } : p.packages;
    const packages: NonNullable<Product["packages"]> = {};
    let ingredients = p.ingredients;
    for (const [bc, weight] of Object.entries(baseWeights)) packages[bc] = { ...weight };
    if (p.barcodes.length > 1) {
      const ownServings = servingsOf(p);
      if (p.barcodes.some((bc) => originals.get(bc)?.ingredients !== ingredients)) ingredients = undefined;
      for (const bc of p.barcodes) {
        const one = originals.get(bc);
        if (!ingredients && one?.ingredients) packages[bc] = { ...packages[bc], ingredients: one.ingredients };
        const raw = ownServings[bc];
        if (!raw || (!reviewed.has(bc) && referenceAmount(raw))) continue;
        const panel = reviewed.get(bc)?.panel ?? (one && nutrients && packagePanel(one, raw.quantity, per, nutrients, p.source));
        // A package with its own panel can be measured by volume even if a sibling is weighed.
        // Without a panel the server must scale the shared numbers, which needs matching units.
        if (raw.unit !== per.unit && !panel) continue;
        const own: ServingSpec = raw.text ? raw : { quantity: raw.quantity, unit: raw.unit };
        const ownSize = parseServingCount(own.text);
        const differs = !serving || own.unit !== serving.unit || !sameAmount(own.quantity, serving.quantity) || (ownSize !== undefined && !sameServingSize(ownSize, size));
        if (!differs && !panel) continue;
        // A multipack whose own serving counts containers keeps its pack weight beside `size: 1 container`, so a scan gets both.
        let weight = packages[bc];
        if (mixedContainers && ownSize?.unit === "container") {
          const pack = p.packages[bc], unit = own.unit === "mL" ? "milliliters" : "grams";
          if ((pack?.[unit] ?? 0) > (own.quantity / ownSize.quantity) * 1.02) weight = { ...weight, ...pack };
        }
        packages[bc] = { ...weight, serving: own, ...(ownSize && { size: ownSize }), ...(panel && { panel }) };
      }
    }
    const rec: Product = {
      barcodes: p.barcodes, name: p.name, ...(p.market && { market: p.market }),
      ...(p.shortName && p.shortName !== p.name && { shortName: p.shortName }),
      ...(p.brand && { brand: p.brand }),
      per, ...(nutrients && Object.keys(nutrients).length > 0 && { nutrients }),
      ...(serving && { serving }), ...(size && { size }),
      ...(Object.keys(packages).length > 0 && { packages }),
      ...(ingredients && { ingredients }),
      ...(plain && { plain }), ...(like && { like }),
      ...(p.parts?.length && { parts: p.parts }),
      source: p.source, ...(p.sourceUrl && { sourceUrl: p.sourceUrl }), ...(p.scans > 0 && { scans: p.scans }),
    };
    add(rec);
  }

  for (const p of collapsed) {
    if (!p.nameOnly || attached.has(p)) continue;
    const old = p.previous;
    const id = old && old.nutrients100.k !== undefined && hasMacros(old.nutrients100) && !NON_PLAIN_BRAND_RE.test(p.brand ?? "")
      ? p.plainCand ?? exactPlainId(p.name, p.brand, old.ingredients) : undefined;
    const food = id && PLAIN.get(id);
    const plain = food && old && countsAs(productLabel({ ...p, ...old }), food, old.serving) ? food.id : undefined;
    add({
      barcodes: p.barcodes, name: p.name, ...(p.brand && { brand: p.brand }), ...(p.market && { market: p.market }),
      per: { quantity: 100, unit: p.perUnit }, source: p.source, ...(plain && { plain }),
    });
  }

  finalRecords.sort((a, b) => b.scans - a.scans || Number(b.hasN) - Number(a.hasN) || a.barcode.localeCompare(b.barcode));
  return { finalRecords, collapsedByName, plainMatched, plainLiked, plainTwinSwapped, plainSubDropped, finalStrippedNutrients, curationCounts };
}

async function main() {
  // Fail early when required curation is missing or malformed before spending minutes reading work.sqlite.
  const curation = loadCuration();
  mkdirSync(OUT_DIR, { recursive: true });
  const db = new Database(WORK_DB, { readonly: true });
  if (!db.query("SELECT 1 FROM meta WHERE key = 'off_release'").get()) throw new Error("Rebuild the stage from the Open Food Facts JSONL export with bun scripts/food-db/ingest.ts");
  const dropped = openGzipWriter(`${STAGE_DIR}/dropped-stage.ndjson.gz`);
  const drops: Record<string, number> = {};
  const linked = new Set(curation.flatMap((c) => {
    if (c.same) return [c.barcode, c.same.target];
    return c.plain && PLAIN.has(c.plain) ? [c.barcode] : [];
  }));
  const corrected = new Set(curation.filter((c) => c.numbers).map((c) => c.barcode));
  const verified = new Set(curation.filter((c) => c.portion?.nutrients).map((c) => c.barcode));
  const drop = (reason: DropReason, row: Record<string, unknown>) => {
    drops[reason] = (drops[reason] ?? 0) + 1;
    dropped.write({ reason, ...row });
  };

  const offMap = new Map<string, OffRow>();
  for (const r of db.query<OffRow, []>("SELECT * FROM off_raw").iterate()) {
    if (r.barcode_kind === "invalid" || !r.barcode_id || menuId(r)) { drop("invalid_barcode", { source: "off", code: r.code, name: r.name }); continue; }
    const bc = r.barcode_kind === "store_packed" ? (r.market === "US" ? usStoreBarcode(r.item_code, r.brand, r.brand_owner, r.name) : null) : r.barcode_id;
    if (!bc) { drop("store_packed", { source: "off", code: r.code, name: r.name, brand: r.brand }); continue; }
    const prev = offMap.get(bc);
    if (prev?.market === "US" && r.market !== "US") continue;
    if (!prev || (r.market === "US" && prev.market !== "US") || r.scans > prev.scans || (r.scans === prev.scans && r.label_at > prev.label_at)) offMap.set(bc, r);
  }
  const usdaMap = new Map<string, UsdaRow[]>();
  const usdaDateOf = (r: UsdaRow) => r.modified_date || r.available_date || r.publication_date || "";
  for (const r of db.query<UsdaRow, []>("SELECT * FROM usda_raw ORDER BY barcode_id, rev_rank").iterate()) {
    if (r.barcode_kind === "invalid" || !r.barcode_id) { if (r.rev_rank === 0) drop("invalid_barcode", { source: "usda", code: r.gtin_raw, name: r.description }); continue; }
    const bc = r.barcode_kind === "store_packed" ? usStoreBarcode(r.item_code, r.brand_name, r.brand_owner, r.description) : r.barcode_id;
    if (!bc) { if (r.rev_rank === 0) drop("store_packed", { source: "usda", code: r.gtin_raw, name: r.description, brand: r.brand_name }); continue; }
    (usdaMap.get(bc) ?? usdaMap.set(bc, []).get(bc)!).push(r);
  }
  for (const revs of usdaMap.values()) {
    if (revs.length > 1) revs.sort((a, b) => usdaDateOf(b).localeCompare(usdaDateOf(a)) || a.rev_rank - b.rev_rank || b.fdc_id - a.fdc_id);
  }

  const completed = completedUPCs(usdaMap, offMap, curation);
  const allBarcodes = [...new Set([...offMap.keys(), ...usdaMap.keys()])].sort();
  const singleProducts = additionalPackages(curation, (bc) => offMap.has(bc) || usdaMap.has(bc));
  const fromLabels = singleProducts.length;

  for (const bc of allBarcodes) {
    const candidate = offMap.get(bc), usdaRevs = usdaMap.get(bc) ?? [], usda = usdaRevs[0] ?? null;
    // Each code is visited once. Release its source rows as the cleaned catalog grows.
    offMap.delete(bc);
    usdaMap.delete(bc);
    // USDA Branded is the US label. A Canadian or Mexican record with the same GTIN can be a different formula.
    const usdaDate = usda ? usdaDateOf(usda).slice(0, 10) : "";
    const off = candidate && (!usda || (candidate.market === "US" && !obsoleteCopy(candidate, usda.description, usdaDate))) ? candidate : null;
    const market = off?.market === "US" ? undefined : off?.market;
    const brand = cleanBrand(usda?.brand_name || usda?.subbrand_name || off?.brand || usda?.brand_owner || off?.brand_owner || "", usda?.brand_owner || off?.brand_owner || "") || null;
    const scans = off?.scans ?? 0, hasImage = Boolean(off?.has_image);
    let name = chooseBestName(off?.name ?? "", off?.generic_name ?? "", usda?.description ?? "", brand ?? "", off?.brand ?? "");
    if (off && !market && !usda && isForeignOffTaggedUs(bc, off.countries_tags, off.name || off.generic_name || name, brand ?? off.brand, off.ingredients, off.scans, off.serving_size, off.quantity)) { drop("not_us", { barcode: bc, name: off.name || name, brand }); continue; }
    const offDate = (off?.modified_at || off?.created_at || "").slice(0, 10);
    const lastChange = offDate >= usdaDate ? offDate : usdaDate;
    if (usda?.discontinued_date && (!off || off.label_at.slice(0, 10) <= usda.discontinued_date)) { drop("discontinued", { barcode: bc, name, brand }); continue; }
    const stale = isStaleProduct(scans, hasImage, lastChange, off && !usda ? { createdAt: off.created_at, modifiedAt: off.modified_at, modifiedBy: off.modified_by } : undefined);
    if (stale && !linked.has(bc) && !verified.has(bc)) { drop("stale", { barcode: bc, name, brand }); continue; }
    const community = off ? offToSource(off, brand ?? "") : null;
    const revisions = usda?.discontinued_date ? [] : usdaRevs.filter((r) => !r.discontinued_date).map((r) => usdaToSource(r, brand ?? ""));
    const merged = stale ? mergeNutrition(null, []) : currentNutrition(community, revisions, scans > 0 || hasImage);
    const nameOnly = !merged.date && !scans && !hasImage;
    if (!hasUsableName(name, brand ?? "") && scans > 0 && brand && Object.keys(merged.nutrients).length > 0 && hasUsableName(brand, brand)) {
      name = brand;
    }
    if (!hasUsableName(name, brand ?? "")) { drop("no_usable_name", { barcode: bc, rawName: off?.name || usda?.description }); continue; }
    if (isNonFood(name, brand ?? "", off?.categories ?? "", usda?.category ?? "", usda?.ingredients || off?.ingredients || "")) { drop("non_food", { barcode: bc, name, brand }); continue; }
    if (isSupplement(name, off?.categories ?? "", usda?.category ?? "", brand ?? "", merged.nutrients, merged.servingQty)) { drop("supplement", { barcode: bc, name, brand }); continue; }
    const ingredients = nameOnly ? undefined : pickCleanIngredients(off?.ingredients, usda?.ingredients);
    const fallbackServOk = merged.servingQty != null && (merged.primarySource === "off"
      ? (usda?.serving_size != null && Math.abs(usda.serving_size - merged.servingQty) <= 0.05 * merged.servingQty)
      : (off?.serving_quantity != null && Math.abs(off.serving_quantity - merged.servingQty) <= 0.05 * merged.servingQty));
    const rawServText = (merged.servingText || (merged.primarySource === "off"
      ? (off?.serving_size || (fallbackServOk ? usda?.household_serving : ""))
      : (usda?.household_serving || (fallbackServOk ? off?.serving_size : ""))))?.trim() || undefined;
    const by = ({ perUnit, nutrients, macrosRescaled = false, servingQty, source }: NonNullable<MergedNutrition["other"]>, text?: string): BySource => {
      const unit = perUnit === "mL" && isWeighed(text, servingQty, name, brand ?? "", off?.categories ?? usda?.category ?? "") ? "g" : perUnit;
      const servText = cleanServingText(text, servingQty, unit), pkg = pickPackage(source, off, usda, unit, servingQty);
      return {
        perUnit: unit, nutrients100: nutrients, macrosRescaled, source, packages: pkg ? { [bc]: pkg } : {},
        serving: servingQty ? { quantity: tidy(servingQty), unit, ...(servText && { text: servText }) } : null,
      };
    };
    const source = merged.primarySource === "off" || (merged.primarySource === "none" && !usda) ? "open_food_facts" : "usda";
    const taken = by({ ...merged, source }, rawServText);
    // A second panel can only replace an empty form or a label marked for correction.
    const other = merged.other && (!merged.nutrients.k || corrected.has(bc)) ? by(merged.other, merged.other.servingText?.trim()) : undefined;
    // How much a serving is, either source can say.
    if (other && !other.serving && taken.serving?.unit === other.perUnit) other.serving = taken.serving;
    const prior = nameOnly && (linked.has(bc) || revisions.length) ? mergeNutrition(community, revisions) : undefined;
    const previous = prior && {
      ...by({ ...prior, source: prior.primarySource === "off" ? "open_food_facts" : "usda" }, prior.servingText),
      ingredients: usda?.ingredients || off?.ingredients,
    };
    singleProducts.push({ barcodes: [bc], name, brand, market, ...taken, other, ingredients, scans, hasImage, date: merged.date, nameOnly, previous });
  }

  const { finalRecords, collapsedByName, plainMatched, plainLiked, plainTwinSwapped, plainSubDropped, finalStrippedNutrients, curationCounts } = buildProductLines(singleProducts, curation, drop, completed);

  await writeNdjson(join(OUT_DIR, "products.ndjson"), finalRecords);
  await dropped.close();
  const tmpDrop = join(OUT_DIR, "dropped.ndjson.gz.tmp");
  // Bun redirects at byte zero without truncating a longer, interrupted build.
  rmSync(tmpDrop, { force: true });
  const dropParts = [DROPPED_NOT_US_GZ, `${STAGE_DIR}/dropped-stage.ndjson.gz`].filter(existsSync);
  if ((await Bun.spawn(["cat", ...dropParts], { stdout: Bun.file(tmpDrop), stderr: "inherit" }).exited) !== 0) throw new Error("Failed writing dropped.ndjson.gz");
  renameSync(tmpDrop, join(OUT_DIR, "dropped.ndjson.gz"));
  db.close();
  console.log("[build] Complete:", JSON.stringify({
    uniqueBarcodes: allBarcodes.length + fromLabels, fromLabels, singleProducts: singleProducts.length, collapsedByName, finalProducts: finalRecords.length,
    scannedProducts: finalRecords.filter((r) => r.scans > 0).length, plainMatched, plainLiked, plainTwinSwapped, plainSubDropped,
    finalStrippedNutrients, drops, curation: curationCounts,
  }, null, 2));
}

if (import.meta.main) await main();
