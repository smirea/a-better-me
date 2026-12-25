import { ApiError } from "../http";
import { nameKey } from "./find";
import type { Printed } from "./identify";
import type { Label } from "./label";

/** Open Food Facts asks every client to name itself, and blocks anonymous scrapers. */
const USER_AGENT = "ABetterMe/1.0 (+https://github.com/smirea/a-better-me)";
const PRODUCT_URL = "https://world.openfoodfacts.org/api/v2/product";
/** Search-a-licious: the product API's own search has no full-text query, and the legacy `cgi/search.pl` is retired. */
const SEARCH_URL = "https://search.openfoodfacts.org/search";
const FIELDS = [
  "code",
  "product_name",
  "product_name_en",
  "generic_name",
  "generic_name_en",
  "categories_tags",
  "brands",
  "nutriments",
  "nutrition_data_per",
  "serving_quantity",
  "serving_quantity_unit",
  "serving_size",
  "product_quantity_unit",
  "quantity",
  "ingredients_text",
  "ingredients_text_en",
].join(",");
const TIMEOUT_MS = 8000;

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
  product_name_en?: string;
  generic_name?: string;
  generic_name_en?: string;
  /** From the widest to the narrowest: `en:spreads`, `en:nut-butters`, `en:peanut-butters`. */
  categories_tags?: string[];
  brands?: string | string[];
  nutriments?: Record<string, unknown>;
  nutrition_data_per?: string;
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

/** What every US label prints. A zero for anything else is a form nobody filled in, not a food without magnesium. */
const PANEL = new Set(["f", "606", "693", "601", "307", "c", "291", "269", "539", "p", "328", "301", "303", "306"]);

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
    if (value || (value === 0 && PANEL.has(id))) amounts[id] = tidy(value * scale);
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
 * What one package holds from its quantity as printed, or undefined: "3 x 28 oz" is one 28 oz can, which is what "a can"
 * means, and "12 oz (340 g)" is 340 g. A drink's bare "oz" is US labels' fluid ounce ("12 oz" of beer).
 */
function packageSize(quantity = "", unit: "g" | "mL"): number | undefined {
  // "1 lb 4 oz" is one weight, unlike "1 lb 16 oz", which says it twice.
  const text = quantity.replace(/(\d+)\s*lbs?\.?,?\s*(\d+(?:\.\d+)?)\s*oz\b/gi, (both, pounds, ounces) => (ounces < 16 ? `${Number(pounds) + ounces / 16} lb` : both));
  const sizes = [...text.matchAll(/(\d+(?:[.,]\d+)?)\s*(fl\.?\s*oz|kg|g|lbs?|oz|ml|cl|dl|l)\b/gi)].flatMap((match) => {
    const said = match[2]!.toLowerCase().replace(/^fl\.?\s*oz$/, "fl oz");
    const [kind, size] = PACKAGE_UNITS[said === "oz" && unit === "mL" ? "fl oz" : said]!;
    const amount = Number(match[1]!.replace(",", ".")) * size;
    return kind === unit && amount > 0 ? [{ amount, metric: Number.isInteger(size) }] : [];
  });
  const size = sizes.find((one) => one.metric) ?? sizes[0];
  return size && Number(size.amount.toPrecision(4));
}

const CONTAINER = /\b(can|bottle|container|package|pack|packet|pouch|bag|bar|box|carton|tub|jar)s?\b/i;

/** Barcodes of the US and Canada, whose labels print a serving. Everyone else's print 100 g or 100 mL. */
const PRINTS_SERVINGS = /^0(0|1[0-3])/;
/** A label's number for one serving, which Open Food Facts keeps scaled to 100 g, without the noise of scaling it back. */
const printed = (value: number) => Number(value.toPrecision(value >= 100 ? Math.trunc(value).toString().length : value >= 1 ? 3 : 2));

/** What a product's page says of it, or undefined without a name. */
function read(product: Product, barcode: string): Printed | undefined {
  const name = [product.product_name_en, product.product_name, product.generic_name_en, product.generic_name].find((text) => text?.trim());
  if (!name) return undefined;
  const text = product.serving_size?.trim();
  const said = (product.serving_quantity_unit ?? "").toLowerCase();
  // The page's own "per 100 ml" is often wrong for a food weighed in grams, so the serving's unit counts first.
  const drink = said ? said === "ml" : product.nutrition_data_per === "100ml" || product.product_quantity_unit?.toLowerCase() === "ml";
  const unit = drink ? "mL" : "g";
  const weight = Number(product.serving_quantity);
  const serving = weight > 0 ? { quantity: tidy(weight), unit } as const : undefined;
  const per: Label["per"] = serving && PRINTS_SERVINGS.test(barcode) ? serving : { quantity: 100, unit };
  const amounts = nutrients(product.nutriments ?? {});
  const net = packageSize(product.quantity, unit);
  // Many pages have the serving here too ("5 g" of mustard), so that is only a package when its words say so: "1 can".
  const single = net !== undefined && net <= weight * 1.02;
  const whole = !single ? net : net >= weight * 0.98 && CONTAINER.test(`${product.quantity} ${text}`) ? serving?.quantity : undefined;
  const brands = Array.isArray(product.brands) ? product.brands : (product.brands?.split(",") ?? []);
  return {
    barcode,
    name: name.trim(),
    // Search-a-licious gives the brand taxonomy's language prefix ("xx:Club House") that the product API omits.
    brand: brands.map((brand) => brand.trim().replace(/^[a-z]{2}:/, "")).find(Boolean),
    about: [product.generic_name_en ?? product.generic_name, ...(product.categories_tags ?? []).slice(-4).map((tag) => tag.replace(/^[a-z]{2}:/, "").replaceAll("-", " "))]
      .filter(Boolean)
      .join(", "),
    quantity: product.quantity?.trim(),
    servingText: text,
    serving,
    whole: whole ? (drink ? { milliliters: whole } : { grams: whole }) : {},
    ingredients: (product.ingredients_text_en || product.ingredients_text)?.trim() || undefined,
    label: Object.keys(amounts).length
      ? { per, nutrients: Object.fromEntries(Object.entries(amounts).map(([id, value]) => [id, per === serving ? printed((value * per.quantity) / 100) : value])) }
      : undefined,
    source: "open_food_facts",
    sourceUrl: `https://world.openfoodfacts.org/product/${product.code || barcode}`,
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

/** Undefined when Open Food Facts does not know the barcode, given as 14 digits. */
export async function lookupBarcode(barcode: string): Promise<Printed | undefined> {
  const url = new URL(`${PRODUCT_URL}/${barcode}`);
  url.searchParams.set("fields", FIELDS);
  const response = await get(url);
  if (response.status === 404) return undefined;
  if (!response.ok) throw new ApiError(502, `Open Food Facts answered ${response.status}`);
  const body = (await response.json()) as { status?: number; product?: Product };
  return body.status === 1 && body.product ? read(body.product, barcode) : undefined;
}

/** Search drops products without energy and duplicates, so it asks for more to still fill `limit`. */
const SEARCH_OVERFETCH = 2;

/**
 * Products for a typed name, in Open Food Facts' order, each name and brand once: stores list one spice under a dozen
 * barcodes, often without a brand. The first, the most popular, stays.
 */
export async function searchProducts(query: string, limit: number): Promise<Printed[]> {
  const url = new URL(SEARCH_URL);
  url.searchParams.set("q", query);
  url.searchParams.set("page_size", String(Math.min(limit * SEARCH_OVERFETCH, 100)));
  url.searchParams.set("fields", FIELDS);
  const response = await get(url);
  if (!response.ok) throw new ApiError(502, `Open Food Facts answered ${response.status}`);
  const { hits = [] } = (await response.json()) as { hits?: Product[] };
  const found = new Map<string, Printed>();
  for (const product of hits) {
    if (!/^\d{6,14}$/.test(product.code ?? "")) continue;
    const one = read(product, product.code!.padStart(14, "0"));
    if (one?.label?.nutrients.k === undefined) continue;
    const key = nameKey(one.name, one.brand);
    if (!found.has(key)) found.set(key, one);
  }
  return [...found.values()].slice(0, limit);
}
