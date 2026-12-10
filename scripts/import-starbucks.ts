#!/usr/bin/env bun
/**
 * Imports Starbucks' US menu as custom foods branded "Starbucks", one per item and size:
 *
 *     env-manager run --env prod -- scripts/import-starbucks.ts [--dry-run]
 *
 * It reads the menu and each item's nutrition from starbucks.com's ordering API, one item every ten seconds because the
 * site blocks an address that asks faster, caching each under `.cache/starbucks/` so a rerun reads only new items;
 * delete the folder to read them all again. A full first read takes about 45 minutes.
 * Foods go through `POST /api/foods` on `API_URL` with `OWNER_TOKEN`, under ids hashed from the item and size, and a food
 * the server already holds is left as it is, so a second run adds only new items and never overwrites an edit made in
 * the app. Why a menu is custom foods: docs/decisions/nutrition.md, "A restaurant's menu is custom foods".
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { hashedId } from "./lib";

const BRAND = "Starbucks";
const SITE = "https://www.starbucks.com/apiproxy/v1/ordering";
const CACHE = join(import.meta.dir, "../.cache/starbucks");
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

export type FoodCreate = {
  id: string;
  source: "custom";
  name: string;
  brand: string;
  ingredients: string | null;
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
export function foodsOf(product: Product): FoodCreate[] {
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
    return {
      id: hashedId("starbucks", product.productNumber, product.formCode, size.sizeCode),
      source: "custom",
      name: sizes.length > 1 ? `${name}, ${size.sizeCode}` : name,
      brand: BRAND,
      ingredients: ingredients.length ? statement(ingredients) : null,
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

async function importMenu(options: { server: string; token: string; dryRun: boolean }) {
  const request = async (path: string, body?: unknown) => {
    const response = await fetch(`${options.server}/api${path}`, {
      method: body ? "POST" : "GET",
      headers: { authorization: `Bearer ${options.token}`, "content-type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!response.ok)
      throw new Error(`${path} answered ${response.status}: ${(await response.text()).slice(0, 300)}`);
    return response.json();
  };
  // Every custom food, not only those branded Starbucks: the owner may have renamed or rebranded an imported one, which
  // must still count as held, or posting its id again answers 409.
  const customIds = async () => {
    const ids = new Set<string>();
    for (let total = Infinity; ids.size < total; ) {
      const page = (await request(`/foods?source=custom&limit=5000&offset=${ids.size}`)) as {
        total: number;
        items: { id: string }[];
      };
      total = page.total;
      if (!page.items.length) break;
      for (const food of page.items) ids.add(food.id);
    }
    return ids;
  };

  const products = await menu();
  const foods = products.flatMap(foodsOf);
  const names = Map.groupBy(foods, (food) => food.name.toLowerCase());
  const repeated = [...names.values()].filter((group) => group.length > 1);
  if (repeated.length)
    throw new Error(`Two menu items share a name: ${repeated.map((group) => group[0]!.name).join(", ")}`);
  const skipped = products.filter((product) => !foodsOf(product).length).map((product) => clean(product.name));

  const heldIds = await customIds();
  const fresh = foods.filter((food) => !heldIds.has(food.id));
  console.log(
    `${products.length} menu items: ${foods.length} foods (${foods.length - fresh.length} already there), ` +
      `${skipped.length} items without nutrition${skipped.length ? `: ${skipped.join(", ")}` : ""}`,
  );
  if (options.dryRun) {
    for (const food of fresh) console.log(`  ${food.name}: ${food.nutrition.nutrients.k} kcal`);
    return console.log("Dry run: nothing was written.");
  }
  for (const food of fresh) await request("/foods", food);

  const storedIds = await customIds();
  const missing = foods.filter((food) => !storedIds.has(food.id));
  if (missing.length)
    throw new Error(`Written, but these did not read back: ${missing.map((food) => food.name).join(", ")}`);
  console.log(`Wrote ${fresh.length} foods; all ${foods.length} read back.`);
}

if (import.meta.main) {
  const { values } = parseArgs({ options: { "dry-run": { type: "boolean", default: false } } });
  const { API_URL, OWNER_TOKEN } = process.env;
  if (!API_URL || !OWNER_TOKEN) {
    console.error("Usage: env-manager run --env prod -- scripts/import-starbucks.ts [--dry-run]");
    process.exit(2);
  }
  await importMenu({ server: API_URL.replace(/\/$/, ""), token: OWNER_TOKEN, dryRun: values["dry-run"] });
}
