#!/usr/bin/env bun
/**
 * Regenerates the Starbucks US menu the food database searches, `server/src/food/starbucks-menu.json`:
 * `scripts/starbucks-menu.ts`. Each item and size becomes one branded food (`starbucks.ts` serves them beside Open
 * Food Facts). It reads the menu and each item's nutrition from starbucks.com's ordering API, one item every ten seconds
 * because the site blocks an address that asks faster, caching each under `.cache/starbucks/` so a rerun reads only
 * new items; delete the folder to read them all again. A full first read takes about 45 minutes.
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const BRAND = "Starbucks";
const SITE = "https://www.starbucks.com/apiproxy/v1/ordering";
const CACHE = join(import.meta.dir, "../.cache/starbucks");
export const OUT = join(import.meta.dir, "../server/src/food/starbucks-menu.json");
const ML_PER_FL_OZ = 29.5735295625;
/** starbucks.com refuses a plain fetch without a browser's user agent. */
const HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36",
  Accept: "application/json",
};

/** Label facts by Starbucks' id, as registry ids in the registry's units (both g and mg match). */
const NUTRIENTS: Record<string, string> = {
  totalFat: "f",
  saturatedFat: "606",
  transFat: "693",
  cholesterol: "601",
  sodium: "307",
  totalCarbs: "c",
  dietaryFiber: "291",
  sugars: "269",
  protein: "p",
  caffeine: "262",
};

type Fact = { id: string; value: number | null; unitOfMeasure: string; subfacts?: Fact[] };
type Ingredient = { name: string; children: Ingredient[] };
type Size = {
  sizeCode: string;
  nutrition?: {
    servingSize?: { displayValue: string };
    calories?: { displayValue: number | string | null };
    additionalFacts?: Fact[];
  };
  ingredients?: Ingredient[];
};
export type Product = {
  name: string;
  productNumber: number;
  formCode: string;
  productType: string;
  sizes: Size[];
};
type MenuCategory = { products?: { uri: string }[]; children?: MenuCategory[] };

/** The server's `BrandedFood`, which the phone caches under `off-<barcode>` when the owner logs it. */
export type MenuFood = {
  id: string;
  source: "open_food_facts";
  name: string;
  brand: string;
  barcode: string;
  ingredients?: string;
  nutrition: {
    nutrients: Record<string, number>;
    baseGrams?: number;
    baseMilliliters?: number;
    measures: { name: string; quantity: number; servings: number }[];
  };
};

const clean = (name: string) =>
  name
    .replace(/[®™]/g, "")
    .replace(/\s+/g, " ")
    .trim();

/** Starbucks' stand-in for an item it prints no ingredients for, such as bottled water. */
const NO_INGREDIENTS = /^not available for this item\.?$/i;

const statement = (items: Ingredient[]): string =>
  items
    .map((item) => {
      const name = item.name.trim().replace(/\.$/, "");
      return item.children.length ? `${name} (${statement(item.children)})` : name;
    })
    .join(", ");

function nutrients(size: Size): Record<string, number> | undefined {
  const printed = size.nutrition?.calories?.displayValue;
  const calories = Number(printed);
  if (printed == null || String(printed).trim() === "" || !Number.isFinite(calories) || calories < 0) return undefined;
  const amounts: Record<string, number> = { k: calories };
  const add = (fact: Fact) => {
    const id = NUTRIENTS[fact.id];
    if (id && typeof fact.value === "number") amounts[id] = fact.value;
    fact.subfacts?.forEach(add);
  };
  size.nutrition?.additionalFacts?.forEach(add);
  return amounts;
}

/**
 * A beverage size is its own food ("Caffè Latte, Grande"), because Starbucks' sizes do not scale: a Grande latte is
 * 190 kcal, not the 200 a Tall's 150 scaled to 16 fl oz would be. The size names the food's one measure, and its
 * printed volume or weight unlocks mL and g. A size Starbucks lists without nutrition is left out.
 */
export function foodsOf(product: Product): MenuFood[] {
  const sizes = product.sizes.flatMap((size) => {
    const amounts = nutrients(size);
    return amounts ? [{ size, amounts }] : [];
  });
  return sizes.map(({ size, amounts }) => {
    const serving = size.nutrition?.servingSize?.displayValue.trim() ?? "";
    const flOz = /^([\d.]+)\s*fl oz$/i.exec(serving);
    const grams = /^([\d.]+)\s*g$/i.exec(serving);
    const counted = /^(\d+)\s+(.+)$/.exec(size.sizeCode);
    // A bottle's size code is its volume ("11-Packaged" is 11 fl oz, "500-Packaged" 500 mL), and its label serving
    // is the bottle ("1 ct") or a part of it ("8 fl oz" of the 500 mL water).
    const bottle = /^([\d.]+)-Packaged$/.exec(size.sizeCode);
    const bottleMl = bottle && Number(bottle[1]) * (Number(bottle[1]) > 100 ? 1 : ML_PER_FL_OZ);
    let milliliters = flOz ? Number(flOz[1]) * ML_PER_FL_OZ : undefined;
    let measure = { name: size.sizeCode, quantity: 1, servings: 1 };
    if (counted) measure = { name: counted[2]!.toLowerCase(), quantity: Number(counted[1]), servings: 1 };
    // A Coffee Traveler is twelve 8 fl oz cups, and its label is one cup.
    const measures =
      size.sizeCode === "Traveler" ? [{ ...measure, servings: 12 }, { name: "cup", quantity: 1, servings: 1 }] : [measure];
    if (bottleMl) {
      milliliters ??= bottleMl;
      measures[0] = { name: "bottle", quantity: 1, servings: Math.round((bottleMl / milliliters) * 1000) / 1000 };
    }
    const ingredients = size.ingredients?.filter((item) => !NO_INGREDIENTS.test(item.name.trim())) ?? [];
    const name = clean(product.name);
    // Not a real barcode: a stable key, so a size logged twice caches to one row.
    const barcode = `starbucks-${product.productNumber}-${product.formCode}-${size.sizeCode}`.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    return {
      id: `off-${barcode}`,
      source: "open_food_facts",
      name: sizes.length > 1 ? `${name}, ${size.sizeCode}` : name,
      brand: BRAND,
      barcode,
      ...(ingredients.length && { ingredients: statement(ingredients) }),
      nutrition: {
        nutrients: amounts,
        ...(milliliters && { baseMilliliters: Math.round(milliliters * 10) / 10 }),
        ...(grams && { baseGrams: Number(grams[1]) }),
        measures,
      },
    };
  });
}

/**
 * A cached answer, else the site's. A refusal blocks the whole address for several minutes (the browser gets "Access
 * Denied" too), and four requests at once drew one after about fifty items, so reads are spaced and a refusal waits
 * minutes, not seconds. The menu is read again after a day, so a rerun sees new items.
 */
async function starbucks(path: string, file: string, maxAgeMs = Infinity): Promise<unknown> {
  const cached = Bun.file(join(CACHE, file));
  if ((await cached.exists()) && Date.now() - cached.lastModified < maxAgeMs) return cached.json();
  let wait = 2 * 60_000;
  for (let attempt = 0; ; attempt++) {
    const response = await fetch(`${SITE}/${path}`, { headers: HEADERS });
    if (response.ok) {
      const body = await response.json();
      await Bun.write(cached, JSON.stringify(body));
      await Bun.sleep(10_000);
      return body;
    }
    if (![403, 429].includes(response.status) || attempt === 5)
      throw new Error(`starbucks.com answered ${response.status} for ${path}`);
    console.error(`starbucks.com answered ${response.status} for ${path}; waiting ${wait / 60_000} min`);
    await Bun.sleep(wait);
    wait *= 2;
  }
}

async function menu(): Promise<Product[]> {
  mkdirSync(CACHE, { recursive: true });
  const uris = new Set<string>();
  const walk = (categories: MenuCategory[]) => {
    for (const category of categories) {
      for (const product of category.products ?? []) uris.add(product.uri);
      walk(category.children ?? []);
    }
  };
  walk(((await starbucks("menu", "menu.json", 24 * 60 * 60_000)) as { menus: MenuCategory[] }).menus);
  const products: Product[] = [];
  for (const uri of uris) {
    const [number, form] = uri.split("/").slice(-2);
    const item = (await starbucks(`${number}/${form}`, `${number}-${form}.json`)) as { products: Product[] };
    products.push(...item.products);
  }
  return products;
}

if (import.meta.main) {
  const products = await menu();
  const foods = products.flatMap(foodsOf);
  const repeated = [...Map.groupBy(foods, (food) => food.name.toLowerCase()).values()].filter((group) => group.length > 1);
  if (repeated.length)
    throw new Error(`Two menu items share a name: ${repeated.map((group) => group[0]!.name).join(", ")}`);
  const skipped = products.filter((product) => !foodsOf(product).length).map((product) => clean(product.name));
  await Bun.write(OUT, `${JSON.stringify(foods.toSorted((a, b) => a.name.localeCompare(b.name)), null, 1)}\n`);
  console.log(
    `Wrote ${foods.length} foods from ${products.length} menu items; ${skipped.length} without nutrition: ${skipped.join(", ")}`,
  );
}
