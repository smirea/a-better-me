import { z } from "zod";
import { foodNutrition } from "../../../shared/db/schema";
import { ApiError } from "../http";

/** Open Food Facts asks every client to name itself, and blocks anonymous scrapers. */
const USER_AGENT = "ABetterMe/1.0 (+https://github.com/smirea/a-better-me)";
const PRODUCT_URL = "https://world.openfoodfacts.org/api/v2/product";
/** Search-a-licious: the product API's own search has no full-text query, and the legacy `cgi/search.pl` is retired. */
const SEARCH_URL = "https://search.openfoodfacts.org/search";
const FIELDS = [
  "code",
  "product_name",
  "brands",
  "nutriments",
  "serving_quantity",
  "serving_quantity_unit",
  "serving_size",
  "product_quantity_unit",
  "quantity",
  "ingredients_text",
  "ingredients_text_en",
].join(",");
const TIMEOUT_MS = 8000;

/** The app's `Food` as JSON: the row a phone caches with `LocalStore.saveFood` under `off-<barcode>`. */
export const BrandedFood = z
  .object({
    id: z.string(),
    source: z.literal("open_food_facts"),
    name: z.string().min(1),
    brand: z.string().optional(),
    barcode: z.string(),
    ingredients: z.string().optional(),
    nutrition: foodNutrition,
  })
  .meta({ id: "BrandedFood" });
export type BrandedFood = z.output<typeof BrandedFood>;

/**
 * Open Food Facts nutriment keys to registry ids. Its `<key>_100g` values are per 100 g or 100 mL in grams (kcal for
 * energy, percent by volume for alcohol), so `scale` converts grams to the registry's unit.
 */
const NUTRIMENTS: [key: string, id: string, scale: number][] = [
  ["proteins", "p", 1],
  ["fat", "f", 1],
  ["carbohydrates", "c", 1],
  ["fiber", "291", 1],
  ["sugars", "269", 1],
  ["added-sugars", "539", 1],
  ["starch", "209", 1],
  ["polyols", "sa", 1],
  ["erythritol", "er", 1],
  ["xylitol", "xy", 1],
  ["maltitol", "ma", 1],
  ["sorbitol", "so", 1],
  ["saturated-fat", "606", 1],
  ["monounsaturated-fat", "645", 1],
  ["polyunsaturated-fat", "646", 1],
  ["trans-fat", "693", 1],
  ["omega-3-fat", "901", 1],
  ["alpha-linolenic-acid", "851", 1],
  ["eicosapentaenoic-acid", "629", 1],
  ["docosahexaenoic-acid", "621", 1],
  ["omega-6-fat", "902", 1],
  ["cholesterol", "601", 1e3],
  ["caffeine", "262", 1e3],
  ["sodium", "307", 1e3],
  ["vitamin-a", "320", 1e6],
  ["vitamin-d", "328", 1e6],
  ["vitamin-e", "323", 1e3],
  ["vitamin-k", "430", 1e6],
  ["vitamin-c", "401", 1e3],
  ["vitamin-b1", "404", 1e3],
  ["vitamin-b2", "405", 1e3],
  ["vitamin-pp", "406", 1e3],
  ["pantothenic-acid", "410", 1e3],
  ["vitamin-b6", "415", 1e3],
  ["vitamin-b9", "417", 1e6],
  ["vitamin-b12", "418", 1e6],
  ["choline", "421", 1e3],
  ["calcium", "301", 1e3],
  ["copper", "312", 1e3],
  ["iron", "303", 1e3],
  ["magnesium", "304", 1e3],
  ["manganese", "315", 1e3],
  ["phosphorus", "305", 1e3],
  ["potassium", "306", 1e3],
  ["selenium", "317", 1e6],
  ["zinc", "309", 1e3],
];
const KJ_PER_KCAL = 4.184;
/** Sodium is 40% of salt by weight; many European labels give only salt. */
const SODIUM_PER_SALT = 0.4;
/** Grams of ethanol in a milliliter, to turn percent by volume into grams per 100 mL. */
const ETHANOL_DENSITY = 0.789;

type Product = {
  code?: string;
  product_name?: string;
  brands?: string | string[];
  nutriments?: Record<string, unknown>;
  serving_quantity?: number | string;
  serving_quantity_unit?: string;
  /** The serving as printed: "1/4 tsp (0.7 g)", "2 Tbsp (32 g)". */
  serving_size?: string;
  product_quantity_unit?: string;
  /** The label's net quantity as printed: "28 oz", "3 x 28 oz", "500 ml". The search index has no parsed field. */
  quantity?: string;
  /** In the product's main language; `ingredients_text_en` is the English one when contributors gave it. */
  ingredients_text?: string;
  ingredients_text_en?: string;
};

/** Six significant digits are more than any label has, and they hide float noise from the unit conversions. */
const tidy = (value: number) => Number(value.toPrecision(6));

function nutrients(nutriments: Record<string, unknown>): Record<string, number> {
  const per100 = (key: string) => {
    const raw = nutriments[`${key}_100g`];
    const value = Number(raw);
    return raw !== undefined && raw !== null && raw !== "" && Number.isFinite(value) && value >= 0
      ? value
      : undefined;
  };
  const amounts: Record<string, number> = {};
  const kj = per100("energy-kj") ?? per100("energy");
  const kcal = per100("energy-kcal") ?? (kj === undefined ? undefined : kj / KJ_PER_KCAL);
  if (kcal !== undefined) amounts.k = tidy(kcal);
  for (const [key, id, scale] of NUTRIMENTS) {
    const value = per100(key);
    if (value !== undefined) amounts[id] = tidy(value * scale);
  }
  const salt = per100("salt");
  if (amounts["307"] === undefined && salt !== undefined)
    amounts["307"] = tidy(salt * SODIUM_PER_SALT * 1e3);
  const alcohol = per100("alcohol");
  if (alcohol !== undefined) amounts["221"] = tidy(alcohol * ETHANOL_DENSITY);
  return amounts;
}

const PACKAGE_UNITS: Record<string, [kind: "g" | "mL", size: number]> = {
  g: ["g", 1],
  kg: ["g", 1000],
  oz: ["g", 28.349523125],
  lb: ["g", 453.59237],
  lbs: ["g", 453.59237],
  ml: ["mL", 1],
  cl: ["mL", 10],
  dl: ["mL", 100],
  l: ["mL", 1000],
  "fl oz": ["mL", 29.5735295625],
};

/**
 * One package's grams or milliliters from the label's quantity, in the food's base unit, or undefined: "3 x 28 oz" is
 * one 28 oz can, which is what "a can" means. A drink's bare "oz" is US labels' fluid ounce ("12 oz" of beer).
 */
function packageSize(quantity: string | undefined, kind: "g" | "mL"): number | undefined {
  const match = quantity?.match(/(\d+(?:[.,]\d+)?)\s*(fl\.?\s*oz|kg|g|lbs?|oz|ml|cl|dl|l)\b/i);
  if (!match) return undefined;
  const said = match[2]!.toLowerCase().replace(/^fl\.?\s*oz$/, "fl oz");
  const unit = said === "oz" && kind === "mL" ? "fl oz" : said;
  const [unitKind, size] = PACKAGE_UNITS[unit]!;
  const amount = Number(match[1]!.replace(",", ".")) * size;
  return unitKind === kind && amount > 0 ? amount : undefined;
}

const SPOONS: Record<string, "tsp" | "tbsp"> = {
  tsp: "tsp",
  teaspoon: "tsp",
  teaspoons: "tsp",
  tbsp: "tbsp",
  tbs: "tbsp",
  tablespoon: "tbsp",
  tablespoons: "tbsp",
};

/**
 * One spoon of the label's serving when the label states it in spoons ("1/4 tsp (0.7 g)", "0.5 g (0.25 tsp)",
 * "1 1/2 Tbsp (21 g)"), in base servings. The app adds the other spoon from it, so a spice logs by the teaspoon.
 */
function spoon(servingSize: string | undefined, serving: number) {
  const match = servingSize?.match(
    /(\d+\s+\d+\s*\/\s*\d+|\d+\s*\/\s*\d+|\d+(?:[.,]\d+)?)\s*(teaspoons?|tablespoons?|tsp|tbsp|tbs)\b/i,
  );
  if (!match || !(serving > 0)) return undefined;
  const amount = match[1]!
    .replace(",", ".")
    .split(/\s+(?=\d+\s*\/)/)
    .reduce((sum, part) => {
      const [top, bottom] = part.split("/").map(Number);
      return sum + (bottom === undefined ? top! : top! / bottom);
    }, 0);
  if (!(amount > 0)) return undefined;
  return { name: SPOONS[match[2]!.toLowerCase()]!, quantity: 1, servings: tidy(serving / amount / 100) };
}

/**
 * A product as the app's food: nutrients per 100 g, or per 100 mL for a product sold by volume, and the label's
 * serving first when it has one, so a new entry defaults to one serving as MacroFactor's does, then its spoon, and the
 * package last, for a spoken "1 can". Null without a name; a product without energy comes back without `k`, which
 * search drops and a scan passes on, since the app logs a scanned spice jar as its generic spice.
 */
export function normalize(product: Product): BrandedFood | null {
  const name = product.product_name?.trim();
  const barcode = product.code?.trim();
  const amounts = nutrients(product.nutriments ?? {});
  if (!name || !barcode) return null;
  const byVolume = [product.serving_quantity_unit, product.product_quantity_unit].some(
    (unit) => unit?.toLowerCase() === "ml",
  );
  const serving = Number(product.serving_quantity);
  const spoonMeasure = spoon(product.serving_size, serving);
  const pack = packageSize(product.quantity, byVolume ? "mL" : "g");
  // Search-a-licious gives the brand taxonomy's language prefix ("xx:Club House") that the product API omits.
  const brand = (
    Array.isArray(product.brands) ? product.brands : (product.brands?.split(",") ?? [])
  )
    .map((text) => text.trim().replace(/^[a-z]{2}:/, ""))
    .find(Boolean);
  const ingredients = (product.ingredients_text_en || product.ingredients_text)?.trim();
  return {
    id: `off-${barcode}`,
    source: "open_food_facts",
    name,
    ...(brand && { brand }),
    barcode,
    ...(ingredients && { ingredients }),
    nutrition: {
      nutrients: amounts,
      ...(byVolume ? { baseMilliliters: 100 } : { baseGrams: 100 }),
      measures: [
        ...(serving > 0 ? [{ name: "serving", quantity: 1, servings: tidy(serving / 100) }] : []),
        ...(spoonMeasure ? [spoonMeasure] : []),
        { name: byVolume ? "mL" : "g", quantity: 100, servings: 1 },
        ...(pack ? [{ name: "package", quantity: 1, servings: tidy(pack / 100) }] : []),
      ],
    },
  };
}

async function get(url: URL): Promise<Response> {
  try {
    return await fetch(url, {
      headers: { "User-Agent": USER_AGENT },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new ApiError(502, "Open Food Facts did not answer");
  }
}

/** Null when Open Food Facts does not know the barcode. */
export async function lookupBarcode(barcode: string): Promise<BrandedFood | null> {
  const url = new URL(`${PRODUCT_URL}/${encodeURIComponent(barcode)}`);
  url.searchParams.set("fields", FIELDS);
  const response = await get(url);
  if (response.status === 404) return null;
  if (!response.ok) throw new ApiError(502, `Open Food Facts answered ${response.status}`);
  const body = (await response.json()) as { status?: number; product?: Product };
  if (body.status !== 1 || !body.product) return null;
  return normalize({ ...body.product, code: body.product.code ?? barcode });
}

/**
 * US labels print a serving under 5 kcal as 0, and Open Food Facts scales that 0 up to 100 g, so a spice's 0.7 g
 * serving reads as a food with no energy (chili powder has 282 kcal per 100 g). Below this serving a zero says nothing;
 * a diet soda's 355 mL zero still does.
 */
const ROUNDED_ZERO_SERVING = 30;
/** Search drops products as rounded zeros and duplicates, so it asks for more to still fill `limit`. */
const SEARCH_OVERFETCH = 3;

/** Whether search can offer the product: it has energy, and not a label's rounded zero. */
function loggable(product: Product, food: BrandedFood): boolean {
  const serving = Number(product.serving_quantity);
  const energy = food.nutrition.nutrients.k;
  return energy !== undefined && !(energy === 0 && serving > 0 && serving < ROUNDED_ZERO_SERVING);
}

/**
 * Branded foods for a typed name, in Open Food Facts' order, each name and brand once: stores list one spice under a
 * dozen barcodes, often without a brand, and the owner cannot tell those rows apart. The first, the most popular, stays.
 */
export async function searchProducts(query: string, limit: number): Promise<BrandedFood[]> {
  const url = new URL(SEARCH_URL);
  url.searchParams.set("q", query);
  url.searchParams.set("page_size", String(Math.min(limit * SEARCH_OVERFETCH, 100)));
  url.searchParams.set("fields", FIELDS);
  const response = await get(url);
  if (!response.ok) throw new ApiError(502, `Open Food Facts answered ${response.status}`);
  const { hits = [] } = (await response.json()) as { hits?: Product[] };
  const seen = new Set<string>();
  const foods: BrandedFood[] = [];
  for (const product of hits) {
    const food = normalize(product);
    if (!food || !loggable(product, food)) continue;
    const key = [food.name, food.brand ?? ""].map((text) => text.toLowerCase().replace(/\s+/g, " ")).join("|");
    if (seen.has(key)) continue;
    seen.add(key);
    foods.push(food);
    if (foods.length === limit) break;
  }
  return foods;
}
