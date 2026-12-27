#!/usr/bin/env bun
/**
 * Regenerates the menus of what two grocers cook, `server/src/food/<key>-menu.json`: `scripts/grocery-menus.ts`.
 * `server/src/food/menus.ts` serves them.
 *
 * Whole Foods is its site's prepared-foods category, each item with the label on its page. Pages are cached under
 * `.cache/whole-foods/`; delete the folder to read them again, which takes about two minutes. The list is one store's, so an
 * item that is in the file already stays while it has a page.
 *
 * H-E-B's site refuses to be read, so its items are the Meal Simple labels in our own food database: those H-E-B files with
 * USDA, and Open Food Facts' photos of packages. `scripts/food-db` builds that first.
 *
 * Only a label's numbers are taken. The names in the files are reviewed by hand and stay, and so do `id`s, which are of
 * foods saved before the menus were for everyone. An item new to a file has its site's name, to be written as the others are.
 */
import { join } from "node:path";
import type { Product } from "../server/src/food/database";
import { contradiction, countsTheSame, MACROS } from "../server/src/food/label";
import type { MenuItem } from "../server/src/food/menus";
import { labelSizes, type Weighed } from "../server/src/food/sizes";
import { OUT_DIR } from "./food-db/lib";

const CACHE = join(import.meta.dir, "../.cache/whole-foods");
const SITE = "https://www.wholefoodsmarket.com";
/** The site's own default store, in Austin. */
const STORE = 10145;
const HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36",
};
const GRAMS_PER_OZ = 28.349523125;
const ML_PER_FL_OZ = 29.5735295625;

/** The rows of a Whole Foods label as registry ids. It prints a zero for most others, whether it knows them or not. */
const NUTRIENTS: Record<string, string> = {
  "Total Fat": "f", "Saturated Fat": "606", "Trans Fat": "693", Cholesterol: "601", Sodium: "307", "Total Carbohydrate": "c",
  "Dietary Fiber": "291", Sugars: "269", "Added Sugars": "539", Protein: "p", Calcium: "301", Iron: "303",
};

/** Labels that are wrong in a way no rule sees, mostly a whole bowl's numbers entered as those of 100 g or half of it. */
const WRONG = new Set([
  // Whole Foods: large chicken pot pie, pulled rotisserie chicken.
  "b08gmxrcby", "b07fz3gr6v",
  // H-E-B: beef birria, garden vegetable soup, turkey croissant, tonkotsu ramen, garlic aioli salmon, salmon empanadas, a burrito.
  "00197870145044", "00197870073415", "00000001004090", "00197870223735", "00197870157030", "00041220281503", "00197870074078",
  // No food is named.
  "00000009095115", "00041220211258", "h-e-b-241045",
]);
/** A food that is in the menu already, listed again under another name. */
const REPEATED = new Set([
  "b0cyc6tp2r", "b08mdfmymw", "b07y3ch564", "b0f5qtvq12", "b07y3cwqly", "b07d76hfzg", "b0b74yns3m", "b0fnd46j8k", "b0fnd3w8m1", "b09prfrbyr",
  "00097870144993", "h-e-b-262451", "00025145126028", "26589400650163", "00024156621007", "00024123600674", "h-e-b-266720", "00097870067117", "00001244455663",
]);

const tenth = (value: number) => Math.round(value * 10) / 10;

/** A site's name without its brand and weight: "Meal Simple Chicken Breast With Rice, 12 OZ" is "Chicken Breast With Rice". */
const tidyName = (name: string) =>
  name
    .replace(/[®™]/g, "").replace(/\s*\|.*$/, "").replace(/’/g, "'")
    .replace(/\b(h-?e-?b,?|meal simple|by h-?e-?b|simply cook|whole foods market( kitchens)?,?|prepared foods|kikka sushi|kikka)\b/gi, " ")
    .replace(/[,\s]*\(?\b[\d.]+\s*-?(oz|fz|fl oz|ounce|lb|g|ct)\b( (container|pack))?\)?/gi, " ").replace(/, 1 each$/i, "")
    .replace(/\band\b/gi, "&").replace(/\s+,/g, ",").replace(/\s+/g, " ").replace(/^(by\b|[\s,-])+|[\s,-]+$/gi, "");

type Read = Pick<MenuItem, "code" | "name" | "per" | "sizes" | "nutrients" | "ingredients" | "source" | "url">;

type Page = {
  name: string; ingredients: string | null;
  nutritionFacts: { caloriesAmount: string; servingSize: string; macronutrients: { name: string; amount: string }[]; vitaminsAndMinerals: { name: string; amount: string }[] } | null;
};
/** A fraction, a decimal, or a whole number. */
const NUMBER = String.raw`(\d+\s*\/\s*\d+|[\d.]+)`;
const amount = (text: string) => text.split("/").map(Number).reduce((a, b) => a / b);

/** "1/7 quiche (130g)": what it weighs and what it counts. A serving that is only a number says nothing. */
function servingOf(text: string): { per: MenuItem["per"]; count?: { quantity: number; unit: string } } | undefined {
  const said = text.replace(/^(per|about)\s+/i, "").trim();
  const [, quantity, unit] = new RegExp(`^${NUMBER}\\s*([a-z][a-z .]*)`, "i").exec(said) ?? [];
  if (!quantity || !unit) return undefined;
  const count = { quantity: amount(quantity), unit: unit.trim().toLowerCase().replace(/\.$/, "") };
  const weight = new RegExp(`\\(${NUMBER}\\s*(g|ml)\\b`, "i").exec(said);
  const per = (value: number, measure: string) => ({ quantity: tenth(value), unit: measure === "g" ? ("g" as const) : ("mL" as const) });
  if (weight) return { per: per(amount(weight[1]!), weight[2]!.toLowerCase()), count };
  if (count.unit.startsWith("fl oz")) return { per: per(count.quantity * ML_PER_FL_OZ, "mL") };
  if (/^(oz|ounces?)/.test(count.unit)) return { per: per(count.quantity * GRAMS_PER_OZ, "g") };
  if (count.unit === "g") return { per: per(count.quantity, "g") };
  return { per: { quantity: 1, unit: "serving" } };
}

async function wholeFoods(known: string[]): Promise<Read[]> {
  const json = async (path: string) => {
    const response = await fetch(SITE + path, { headers: HEADERS });
    if (!response.ok) throw new Error(`wholefoodsmarket.com answered ${response.status} for ${path}`);
    return response.json();
  };
  const names = new Map<string, string>();
  // Its pages shift between requests, so one time through misses some.
  for (let before = -1; before < names.size; ) {
    before = names.size;
    for (let offset = 0, total = 1; offset < total; offset += 60) {
      const page = (await json(`/api/products/category/prepared-foods?leafCategory=prepared-foods&store=${STORE}&limit=60&offset=${offset}`)) as {
        results: { slug: string; name: string }[]; meta: { total: { value: number } };
      };
      total = page.meta.total.value;
      for (const { slug, name } of page.results) names.set(slug.slice(-10), name);
    }
  }
  const queue = [...new Set([...names.keys(), ...known])];
  const reads: Read[] = [];
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let code = queue.shift(); code; code = queue.shift()) {
      const url = `${SITE}/grocery/product/${code}`;
      const cached = Bun.file(join(CACHE, `${code}.json`));
      if (!(await cached.exists())) {
        const response = await fetch(url, { headers: HEADERS });
        if (response.status === 404) continue;
        const data = /<script id="__NEXT_DATA__"[^>]*>(.*?)<\/script>/s.exec(await response.text());
        if (!response.ok || !data) throw new Error(`wholefoodsmarket.com answered ${response.status} for ${url}`);
        await Bun.write(cached, JSON.stringify(JSON.parse(data[1]!).props.pageProps.aapiData));
        await Bun.sleep(200);
      }
      const page = (await cached.json()) as Page;
      const facts = page.nutritionFacts;
      const serving = facts?.caloriesAmount ? servingOf(facts.servingSize ?? "") : undefined;
      if (!facts || !serving) continue;
      const listed = names.get(code) ?? page.name;
      const [, size, unit] = /([\d.]+)\s*(OZ|FZ|Ounce)\b/i.exec(listed) ?? [];
      const whole: Weighed = !size ? {} : /fz/i.test(unit!) ? { milliliters: tenth(Number(size) * ML_PER_FL_OZ) } : { grams: tenth(Number(size) * GRAMS_PER_OZ) };
      reads.push({
        code, name: listed, per: serving.per,
        // Printed ounces and grams of one package differ by rounding.
        sizes: serving.per.unit === "serving" ? [] : labelSizes(serving.per, serving.count, near(whole, serving.per.quantity) ? {} : whole),
        nutrients: {
          k: Number(facts.caloriesAmount),
          ...Object.fromEntries([...facts.macronutrients, ...facts.vitaminsAndMinerals].flatMap(({ name, amount }) => (NUTRIENTS[name] ? [[NUTRIENTS[name], Number.parseFloat(amount)]] : []))),
        },
        ...(page.ingredients && { ingredients: page.ingredients.trim() }),
        url,
      });
    }
  }));
  return reads;
}
const near = ({ grams, milliliters }: Weighed, quantity: number) => Math.abs((grams ?? milliliters ?? 0) - quantity) < 0.05 * quantity;

async function heb(known: string[]): Promise<Read[]> {
  const file = join(OUT_DIR, "products.ndjson");
  const reads: Read[] = [];
  const kept = new Set(known);
  for (const line of (await Bun.file(file).text()).split("\n")) {
    if (!/meal simple|h-e-b/i.test(line)) continue;
    const product = JSON.parse(line) as Product;
    const code = product.barcodes.find((barcode) => kept.has(barcode)) ?? product.barcodes[0]!;
    // Without a serving nobody can tell a package's numbers entered as those of 100 g.
    if (!product.nutrients || (!kept.has(code) && (!product.serving || !/meal simple/i.test(`${product.brand} ${product.name}`)))) continue;
    const digits = /^\d+$/.test(code) && code.replace(/^0+/, "").padStart(12, "0");
    reads.push({
      code, name: product.name, per: product.per,
      sizes: labelSizes(product.serving, product.size, product.packages?.[code] ?? {}),
      nutrients: product.nutrients,
      ...(product.ingredients && { ingredients: product.ingredients }),
      source: product.source,
      url: product.source === "usda" ? `https://fdc.nal.usda.gov/food-search?type=Branded&query=${digits}` : digits ? `https://world.openfoodfacts.org/product/${code}` : undefined,
    });
  }
  return reads;
}

/** Writes a menu: what was in its file first, then the rest, each food once. */
async function write(key: string, read: (known: string[]) => Promise<Read[]>) {
  const path = join(import.meta.dir, `../server/src/food/${key}-menu.json`);
  const old = new Map(((await Bun.file(path).json()) as MenuItem[]).map((item) => [item.code, item]));
  const reads = (await read([...old.keys()])).toSorted((a, b) => Number(old.has(b.code)) - Number(old.has(a.code)) || Number(Boolean(b.ingredients)) - Number(Boolean(a.ingredients)) || a.code.localeCompare(b.code));
  const named = new Map<string, Read>();
  const skipped: string[] = [];
  const items = reads.flatMap((one): MenuItem[] => {
    const was = old.get(one.code);
    const name = was?.name ?? tidyName(one.name);
    const macros = MACROS.map((id) => one.nutrients[id]);
    const wrong = WRONG.has(one.code) ? "wrong label" : macros.some((value) => value === undefined) || !macros.some(Boolean) ? "no macros" : name.length < 3 ? "no name" : contradiction(one);
    if (REPEATED.has(one.code)) return [];
    if (wrong) return skipped.push(`${one.code} ${name}: ${wrong}`), [];
    const twin = named.get(name.toLowerCase());
    if (twin) {
      const amount = one.per.unit === "serving" ? 1 : 100;
      if (!countsTheSame(twin, one, amount)) skipped.push(`${one.code} ${name}: other numbers than ${twin.code} of that name. Add it to the file with a name of its own`);
      return [];
    }
    named.set(name.toLowerCase(), one);
    return [{ ...(was?.id && { id: was.id }), ...one, name, ...(was?.shortName && { shortName: was.shortName }) }];
  });
  for (const code of old.keys()) if (!items.some((item) => item.code === code)) skipped.push(`${code} ${old.get(code)!.name}: was in the file`);
  const lines = items.toSorted((a, b) => a.name.localeCompare(b.name)).map((item) => JSON.stringify(item));
  await Bun.write(path, `[\n${lines.join(",\n")}\n]\n`);
  console.log(`${key}: ${items.length} foods, ${items.filter(({ code }) => !old.has(code)).length} new. Left out:\n  ${skipped.join("\n  ")}`);
}

if (import.meta.main) await Promise.all([write("whole-foods", wholeFoods), write("h-e-b", heb)]);
