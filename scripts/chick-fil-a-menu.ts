#!/usr/bin/env bun
/**
 * Regenerates the Chick-fil-A US menu the food database searches, `server/src/food/chick-fil-a-menu.json`:
 * `scripts/chick-fil-a-menu.ts`. `server/src/food/menus.ts` serves it. The numbers are the site's nutrition table, and each
 * item's page has its ingredients and what it can be ordered with. The table leaves out about a third of the pages (floats,
 * chips, packaged meals), which print calories and macros only. Pages are cached under `.cache/chick-fil-a/`; delete the
 * folder to read them again. A full first read takes about ten minutes.
 *
 * Chick-fil-A prints each cheese, bun, filet, and dressing by itself, and most items as ordered with each ("w/ American",
 * "w/ No Cheese"). So an item is one food with those as its parts, and this fails when they don't add up to what is printed.
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { countsTheSame, type Label } from "../server/src/food/label";
import type { MenuItem, MenuPart } from "../server/src/food/menus";

const SITE = "https://www.chick-fil-a.com";
const CACHE = join(import.meta.dir, "../.cache/chick-fil-a");
const OUT = join(import.meta.dir, "../server/src/food/chick-fil-a-menu.json");
/** The site refuses a plain fetch without a browser's user agent. */
const HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36",
};

/** The table's columns as registry ids. */
const NUTRIENTS: Record<string, string> = {
  Calories: "k", "Fat (g)": "f", "Sat. Fat (g)": "606", "Trans Fat (g)": "693", "Cholesterol (mg)": "601", "Sodium (mg)": "307",
  "Carbohydrates (g)": "c", "Fiber (g)": "291", "Sugar (g)": "269", "Protein (g)": "p",
};
/** What the site lists only for what it goes on. */
const TOPPINGS = ["Buns", "Proteins", "Salad Toppings", "Sandwich Toppings"];

/** Pages for what the table has by another name. */
const SAME: Record<string, string> = {
  "Hot Coffee": "Hot Coffees", "Regular 96 oz Coffee": "Catering Coffee", "Mac & Cheese Side": "Mac & Cheese, Medium",
  "Small Chick-fil-A Chick-n-Minis Tray": "Chick-fil-A Chick-n-Minis", "Large Chick-fil-A Chick-n-Minis Tray": "Chick-fil-A Chick-n-Minis",
};
/** What a page offers that is no food of its own. */
const NO_FOOD = ["Kid's Meal Sides", "Extra Ice", "Lite Ice", "No Ice", "Wrapped in Lettuce"];

const CHEESES = ["American Cheese", "Colby Jack Cheese", "Pepper Jack Cheese"];
const BUNS = ["Buttery White Bun", "White Bun (Unbuttered)", "Multigrain Brioche Bun", "Gluten Free Bun"];
const DRESSINGS = [
  "Avocado Lime Ranch Dressing", "Creamy Salsa Dressing", "Garden Herb Ranch Dressing", "Zesty Apple Cider Vinaigrette Dressing",
  "Light Balsamic Vinaigrette Dressing", "Light Italian Dressing", "Fat-Free Honey Mustard Dressing",
];
const SPICY_GRILLED = "Spicy Grilled Filet (Cold)";
const CHICKEN = [
  "Grilled Filet", SPICY_GRILLED, "Grilled Nuggets, 8 ct", "Chick-fil-A Nuggets, 8 ct", "Chick-fil-A Chick-n-Strips, 3 ct",
  "Chick-fil-A Filet", "Spicy Filet",
];
/** What an item comes with, and what else can go on it. The first of a list is the usual one, and the others can take its place. */
type Build = { with?: string[][]; extra?: string[][]; protein?: string };
const others = (all: string[], first: string) => [first, ...all.filter((one) => one !== first)];
const sandwich = (bun: string, cheese: string | undefined, has: string[]): Build => {
  const loose = ["Lettuce", "Tomato", "Bacon"].filter((one) => !has.includes(one));
  return {
    with: [others(BUNS, bun), ...(cheese ? [others(CHEESES, cheese)] : []), ...has.map((one) => [one])],
    extra: [...(cheese ? [] : [CHEESES]), ...loose.map((one) => [one])],
  };
};
const breakfast = (cheese: boolean, meat?: string): Build => ({
  with: [...(meat ? [[meat]] : []), ...(cheese ? [CHEESES] : [])], extra: [...(cheese ? [] : [CHEESES]), ...(meat === "Bacon" ? [] : [["Bacon"]])],
});
/** From the items' descriptions and ingredients. The grilled sandwiches' numbers have their sauce in them: 60 kcal of the 390. */
const BUILDS: Record<string, Build> = {
  "Chick-fil-A Chicken Sandwich": sandwich("Buttery White Bun", undefined, []),
  "Spicy Chicken Sandwich": sandwich("Buttery White Bun", undefined, []),
  "Grilled Chicken Sandwich": sandwich("Multigrain Brioche Bun", undefined, ["Lettuce", "Tomato", "Honey Roasted BBQ Sauce"]),
  "Chick-fil-A Deluxe Sandwich": sandwich("Buttery White Bun", "American Cheese", ["Lettuce", "Tomato"]),
  "Spicy Deluxe Sandwich": sandwich("Buttery White Bun", "Pepper Jack Cheese", ["Lettuce", "Tomato"]),
  "Chick-fil-A Grilled Chicken Club Sandwich": sandwich("Multigrain Brioche Bun", "Colby Jack Cheese", ["Bacon", "Lettuce", "Tomato", "Honey Roasted BBQ Sauce"]),
  "Chick-fil-A Cool Wrap": { with: [DRESSINGS] },
  "Cobb Salad": { protein: "Chick-fil-A Nuggets, 8 ct", with: [DRESSINGS, ["Crispy Bell Peppers"]], extra: [["Blue Cheese Crumbles"]] },
  "Spicy Southwest Salad": { protein: SPICY_GRILLED, with: [others(DRESSINGS, "Creamy Salsa Dressing"), ["Chili Lime Pepitas"], ["Seasoned Tortilla Strips"]], extra: [["Blue Cheese Crumbles"]] },
  "Market Salad": { protein: "Grilled Filet", with: [others(DRESSINGS, "Zesty Apple Cider Vinaigrette Dressing"), ["Harvest Nut Granola"], ["Blue Cheese Crumbles"]] },
  "Side Salad": { with: [DRESSINGS, ["Crispy Bell Peppers"]] },
  "Hash Brown Scramble Burrito": { with: [["Hash Browns, Small"]], protein: "Chick-fil-A Nuggets, 8 ct" },
  "Hash Brown Scramble Bowl": { with: [["Hash Browns, Small"]], protein: "Chick-fil-A Nuggets, 8 ct" },
  "Chick-fil-A Chicken Biscuit": breakfast(false),
  "Spicy Chicken Biscuit": breakfast(false),
  "Egg White Grill": breakfast(true),
  ...Object.fromEntries(["Muffin", "Biscuit"].flatMap((bread) => [
    [`Sausage, Egg & Cheese ${bread}`, breakfast(true, "Sausage")], [`Bacon, Egg & Cheese ${bread}`, breakfast(true, "Bacon")], [`Chicken, Egg & Cheese ${bread}`, breakfast(true, "Chick-fil-A Breakfast Filet")],
  ])),
};
/** The item each "w/ …" is, for the chicken or meat of a salad or a scramble. A cold filet is the same filet. */
const PROTEINS: Record<string, string> = {
  "Nuggets": "Chick-fil-A Nuggets, 8 ct", "Grilled Nuggets": "Grilled Nuggets, 8 ct", "Chick-fil-A Chick-n-Strips": "Chick-fil-A Chick-n-Strips, 3 ct",
  "Grilled Filet": "Grilled Filet", [SPICY_GRILLED]: SPICY_GRILLED, "Sausage": "Sausage", "Spicy Chicken": "Spicy Breakfast Filet", "Bacon": "Bacon",
};

type Field = { label: string; value: string | number };
type Row = { title: string; link: string; fields: Field[]; sub_items?: Row[] };
type Offered = { title: string; calories?: string };
type Option = { title?: string; nutrition?: Field[]; ingredients?: string };
type Page = { activeOption?: Option; options?: Option[]; includes?: Offered[]; extras?: Offered[] };
type Category = { menu: string; items: Row[] };

/** A page, cached under its path. A few rows have no link, and the site sends one page in circles: those have none. */
async function page(link: string): Promise<string | undefined> {
  if (!link) return undefined;
  const file = Bun.file(join(CACHE, `${new URL(link).pathname.replace(/^\/|\/$/g, "").replaceAll("/", "__")}.html`));
  if (await file.exists()) return file.text();
  const response = await fetch(link, { headers: HEADERS }).catch((error: Error & { code?: string }) => {
    if (error.code === "TooManyRedirects") return undefined;
    throw error;
  });
  if (!response) return undefined;
  if (!response.ok) throw new Error(`${link} answered ${response.status}`);
  await Bun.write(file, await response.text());
  await Bun.sleep(1000);
  return file.text();
}

const statement = (text: string | undefined) => text?.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
/** The statement of what the page shows, which is in the JSON it is drawn from. */
function ingredientsOf(html: string | undefined) {
  const found = /"ingredients":("(?:[^"\\]|\\.)+")/.exec(html ?? "")?.[1];
  return found && statement(JSON.parse(found) as string);
}

/** The data a page is drawn from. */
const stateOf = (html: string | undefined) => JSON.parse(/<script[^>]*application\/json[^>]*>([\s\S]*?)<\/script>/.exec(html ?? "")?.[1] ?? "{}").state ?? {};

const clean = (title: string) => title.replace(/<[^>]+>|[®™​]/g, "").replace(/\s+/g, " ").replace(/w\/ +/, "w/ ").replace(/ Football-Shaped Tray$/, " Tray").replace(/Chick-fil-A(?=[A-Z])/, "Chick-fil-A ").trim();
/** Its size goes last ("Grilled Nuggets, 12 ct"), so an item's sizes list together. */
function named(title: string) {
  const [, size, item] = /^(\d+ ct|Small|Medium|Large) (.+)$/i.exec(clean(title)) ?? [];
  return size && !item!.endsWith(" Tray") ? `${item}, ${size}` : clean(title);
}
const codeOf = (name: string) => name.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-").replaceAll(/^-|-$/g, "");
const row = ({ fields }: Row) => {
  const value = (label: string) => fields.find((one) => one.label === label)?.value;
  const grams = Number(/^([\d.]+)\s*g$/.exec(String(value("Serving Size")))?.[1]);
  const nutrients = Object.fromEntries(Object.entries(NUTRIENTS).map(([label, id]) => [id, Number(value(label))]));
  return { grams, nutrients };
};
type Numbers = ReturnType<typeof row>;

const WORDS = [
  "sandwich", "biscuit", "muffin", "burrito", "wrap", "salad", "bowl", "cookie", "brownie", "cone", "milkshake", "float", "parfait", "bun", "filet",
  "nugget", "strip", "mini", "roll",
];
/** The one size: the cup's, or the word for one of it. */
function sizesOf(category: string, name: string, grams: number) {
  const weighs = (id: string, weight = grams) => ({ id, name: id, grams: Math.round(weight * 100) / 100 });
  const count = /(?:^|, )(\d+) ct(?:$| )/i.exec(name)?.[1];
  const words = name.toLowerCase().replaceAll("chick-n-strips", "strips").replaceAll("chick-n-minis", "minis").split(/[^a-z]+/).map((word) => word.replace(/s$/, ""));
  const piece = /Drinks|Coffee|Salad Toppings/.test(category) ? undefined : WORDS.findLast((word) => words.includes(word));
  if (count) {
    if (!piece) throw new Error(`${name} has no word for one of it`);
    return [weighs(piece, grams / Number(count))];
  }
  // A tray's numbers are for one piece, or for all of what has no pieces. A gallon's are for a serving of 12 fl oz. Never
  // "cup", which means 240 mL.
  if (name.endsWith(" Tray") && grams > 500) return [weighs("tray")];
  const size = /, (Small|Medium|Large)$/.exec(name)?.[1]?.toLowerCase();
  if (size) return [weighs(size)];
  if (/Sauces|Dressings/.test(category)) return [weighs("packet")];
  if (name.endsWith("Cheese") && category === "Sandwich Toppings") return [weighs("slice")];
  return [weighs(piece ?? "serving")];
}

mkdirSync(CACHE, { recursive: true });
const categories: Category[] = stateOf(await page(`${SITE}/nutrition-allergens`))["nutrition-allergens-table-store"].tableData.nutrition;

/** What is sold with several things is one item with them as parts. */
const sold = categories.flatMap(({ menu, items }) =>
  items.flatMap((item) => {
    const isBuilt = item.sub_items?.some((one) => /w\/ No /.test(clean(one.title)));
    return (isBuilt || !item.sub_items?.length ? [item] : item.sub_items).map((one) => ({ menu, row: one, variants: isBuilt ? item.sub_items! : [] }));
  }),
);
const items = new Map<string, MenuItem>();
const ordered = new Map<string, Row[]>();
const queue = [...sold];
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let one = queue.shift(); one; one = queue.shift()) {
    const ingredients = ingredientsOf(await page(one.variants[0]?.link ?? one.row.link));
    // The one listed under Drinks has cane syrup in it, and the one under Coffee does not.
    const name = one.row.link.endsWith("/iced-coffee-sm") ? "Iced Coffee, Sweetened" : named(one.row.title);
    const { grams, nutrients } = row(one.row);
    if (!grams || Object.values(nutrients).some(Number.isNaN)) throw new Error(`${name} has no weight or a number is missing`);
    const there = items.get(name);
    if (there) {
      // Listed under two headings.
      if (Bun.deepEquals([there.per.quantity, there.nutrients], [grams, nutrients])) continue;
      throw new Error(`Two items are called ${name}: ${there.per.quantity} g, ${there.nutrients.k} kcal and ${grams} g, ${nutrients.k} kcal`);
    }
    if (one.variants.length) ordered.set(name, one.variants);
    items.set(name, {
      code: codeOf(name), name, per: { quantity: grams, unit: "g" }, sizes: sizesOf(one.menu, name, grams), nutrients,
      ...(ingredients && { ingredients }), ...(TOPPINGS.includes(one.menu) && { topping: true }),
    });
  }
}));

const locations = async (link: string) => [...(await page(link))!.matchAll(/<loc>([^<]+)/g)].map(([, one]) => one!);
const links = (await Promise.all((await locations(`${SITE}/sitemap_index.xml`)).filter((one) => one.includes("/menu-item-sitemap")).map(locations))).flat()
  .filter((link) => /\.com\/(?:menu|catering)\/[^/]+\/./.test(link));
const inTable = new Set(categories.flatMap(({ items }) => items.flatMap((item) => [item, ...(item.sub_items ?? [])]).map(({ link }) => link.replace(/\/$/, ""))));
const extras = new Map<string, number>();
const aliases = new Map<string, Set<string>>();
const unprinted = new Set<string>();
// A packaged meal has a page with its dressing or sauce, and one each for the regular and the premium without it: the first is
// what is handed over.
const isPart = (link: string) => /packaged-meals\/(?:regular|premium)/.test(link);
for (const link of links.toSorted((a, b) => Number(isPart(a)) - Number(isPart(b)))) {
  const { activeOption, options = [], includes = [], extras: offered = [] }: Page = stateOf(await page(link))["cfa-pdp-store"] ?? {};
  for (const one of offered) extras.set(clean(one.title), Number.parseInt(one.calories ?? ""));
  if (inTable.has(link.replace(/\/$/, ""))) continue;
  const isMeal = link.includes("/packaged-meals/");
  for (const option of isMeal && options.length ? options : [activeOption]) {
    const value = (label: string) => String(option?.nutrition?.find((one) => one.label === label)?.value ?? "");
    // What isn't printed is missing, or "0" without its unit.
    if (!option?.title || !value("Fat").endsWith("g")) { unprinted.add(new URL(link).pathname); continue; }
    // "8 oz" is two words to a search.
    const name = named(option.title).replace(/^8oz (.+)$/, "$1, 8 oz Bottle");
    if (SAME[name]) { aliases.set(SAME[name], (aliases.get(SAME[name]) ?? new Set()).add(name)); continue; }
    if (NO_FOOD.includes(name) || ordered.has(name.split(" w/ ")[0]!.replace("Grilled Chicken Club", "Chick-fil-A Grilled Chicken Club Sandwich"))) continue;
    const nutrients = Object.fromEntries(Object.entries({ k: "Calories", f: "Fat", c: "Carbs", p: "Protein" }).map(([id, label]) => [id, Number.parseFloat(value(label))]));
    const there = items.get(name);
    if (there) {
      // The table is right: a family meal's page adds a dressing and crackers to the nuggets.
      if (!isPart(link) && Object.entries(nutrients).some(([id, amount]) => there.nutrients[id] !== amount)) console.log(`${link} has other numbers for ${name}: ${JSON.stringify(nutrients)}`);
      continue;
    }
    const ingredients = statement(option.ingredients);
    const bottle = name.endsWith(" Bottle") && { per: { quantity: 236.6, unit: "mL" as const }, sizes: [{ id: "bottle", name: "bottle", milliliters: 236.6 }], also: [clean(option.title)] };
    items.set(name, { code: codeOf(name), name, per: { quantity: 1, unit: "serving" }, sizes: [], ...bottle, nutrients, ...(ingredients && { ingredients }) });
    // The dressing or sauce in it, and what the page offers for it.
    const packet = isMeal && includes.find(({ calories }) => Number.parseInt(calories ?? "") > 0);
    if (packet) BUILDS[name] = { with: [[packet, ...offered].map(({ title }) => clean(title))] };
  }
}
// A packet of honey or an egg has only its calories printed, beside what it goes on.
for (const [name, k] of extras) {
  if (!items.has(name) && !NO_FOOD.includes(name) && !name.startsWith("8oz ") && !Number.isNaN(k)) items.set(name, { code: codeOf(name), name, per: { quantity: 1, unit: "serving" }, sizes: [], nutrients: { k }, topping: true });
}
console.log(`No numbers are printed for ${[...unprinted].join(", ")}`);

const problems: string[] = [];
/** Whether the item at this weight is what the published numbers say it added, give or take the rounding of all three. */
const agrees = (name: string, { grams, nutrients }: Numbers) => {
  const { per, nutrients: whole } = items.get(name)!;
  return Object.entries({ k: 15, f: 1.5, c: 1.5, p: 1.5 }).every(([id, most]) => Math.abs(whole[id]! * grams / per.quantity - nutrients[id]!) <= most);
};
const minus = (a: Numbers, b: Numbers): Numbers => ({
  grams: a.grams - b.grams, nutrients: Object.fromEntries(Object.entries(a.nutrients).map(([id, value]) => [id, Math.max(0, Math.round((value - b.nutrients[id]!) * 10) / 10)])),
});

/** The item, or one of its own where the published numbers say it is another here than by itself. */
function ownOr(name: string, on: string, numbers: Numbers) {
  if (agrees(name, numbers)) return { name, grams: numbers.grams };
  const own = `${name.replace(/, \d+ ct$/, "")} (${on})`;
  console.log(`${own} has its own numbers: ${numbers.nutrients.k} kcal and ${numbers.nutrients.p} g of protein in ${numbers.grams} g`);
  items.set(own, {
    code: codeOf(own), name: own, per: { quantity: numbers.grams, unit: "g" }, sizes: CHEESES.includes(name) ? sizesOf("Sandwich Toppings", name, numbers.grams) : [],
    nutrients: numbers.nutrients, within: true,
  });
  return { name: own, grams: numbers.grams };
}

/** What each published "w/ …" of an item adds to it without any, by the item it is. */
function proteinsOf(item: string): Map<string, Numbers> {
  const variants = ordered.get(item)!.map((one) => ({ title: clean(one.title), ...row(one) })).filter(({ title }) => !/no hash brown/.test(title));
  const none = variants.find(({ title }) => /w\/ No /.test(title))!;
  const adds = new Map<string, Numbers>();
  for (const variant of variants) {
    const word = variant.title.split("w/ ")[1]!;
    // Warm and cold weigh a gram apart.
    if (variant === none || word === "Grilled Filet (Cold)") continue;
    adds.set(item.includes("Scramble") && word === "Grilled Filet" ? "Grilled Breakfast Filet" : PROTEINS[word]!, minus(variant, none));
  }
  return adds;
}
// The one filet Chick-fil-A prints only as part of a salad.
items.set(SPICY_GRILLED, (({ grams, nutrients }) => ({
  code: codeOf(SPICY_GRILLED), name: SPICY_GRILLED, per: { quantity: grams, unit: "g" as const }, sizes: sizesOf("Proteins", SPICY_GRILLED, grams), nutrients, topping: true as const,
}))(proteinsOf("Market Salad").get(SPICY_GRILLED)!));

for (const [name, build] of Object.entries(BUILDS)) {
  const item = items.get(name);
  if (!item) { problems.push(`${name} is not on the menu any more`); continue; }
  const lines: { name: string; grams: number; optional: MenuPart["optional"]; instead?: string }[] = [];
  const add = (all: { name: string; grams: number }[], optional: MenuPart["optional"]) => {
    for (const [at, one] of all.entries()) lines.push({ ...one, optional: at ? "extra" : optional, ...(at && { instead: all[0]!.name }) });
  };
  const usual = (one: string) => ({ name: one, grams: items.get(one)?.per.quantity ?? (problems.push(`${name} is made with ${one}, which is not on the menu`), 1) });

  if (build.protein) {
    const adds = proteinsOf(name);
    const all = [...adds].map(([one, numbers]) => ownOr(one, name, numbers));
    // The salads can have these too, by the site's own list, and are not printed with them.
    if (name.endsWith("Salad")) all.push(...CHICKEN.filter((one) => !adds.has(one)).map(usual));
    const first = [...adds.keys()].indexOf(build.protein);
    add([all[first]!, ...all.toSpliced(first, 1)], "included");
  }
  for (const all of build.with ?? []) {
    // A scramble has less than a small order of hash browns.
    const scramble = all[0]!.startsWith("Hash Browns") && ordered.get(name)!.map((one) => ({ title: clean(one.title), ...row(one) }));
    if (scramble) {
      const [plain, without] = [false, true].map((no) => scramble.find(({ title }) => /w\/ No Meat/.test(title) && /no hash/.test(title) === no)!);
      const numbers = minus(plain!, without!);
      if (!agrees(all[0]!, numbers)) problems.push(`${name}'s hash browns are not ${all[0]}`);
      add([{ name: all[0]!, grams: numbers.grams }], "included");
    } else if (CHEESES.includes(all[0]!) && ordered.has(name)) {
      const variants = ordered.get(name)!.map((one) => ({ title: clean(one.title), ...row(one) }));
      const none = variants.find(({ title }) => title.endsWith("w/ No Cheese"))!;
      add(all.map((one) => ownOr(one, name, minus(variants.find(({ title }) => title.endsWith(`w/ ${one.replace(" Cheese", "")}`))!, none))), "included");
    } else add(all.map(usual), "included");
  }
  for (const all of build.extra ?? []) add(all.map(usual), "extra");

  for (const id of ["k", "f", "c", "p"]) {
    const held = lines.filter((line) => line.optional === "included").reduce((sum, line) => sum + items.get(line.name)!.nutrients[id]! * line.grams / items.get(line.name)!.per.quantity, 0);
    if (held > item.nutrients[id]! + 3) problems.push(`${name}'s parts hold ${held} of ${id}, and it has ${item.nutrients[id]}`);
  }
  const idOf = (part: string) => codeOf(part.replace(` (${name})`, ""));
  item.parts = lines.map(({ name: part, instead, ...line }) => ({ id: idOf(part), code: codeOf(part), ...line, ...(instead && { instead: idOf(instead) }) }));
}
if (problems.length) throw new Error(problems.join("\n"));

/** The piece an item is so many of: "Grilled Nuggets, 12 ct" and a tray of them are grilled nuggets. */
const kindOf = (name: string) =>
  name.replace(/, \d+ ct$/i, "").replace(/ Kid['’]s Meal$/, "").replace(/ Tray$/, "").replace(/ \(Cooked & Chilled for Later\)$/, "")
    .replace(/^(?:(?:\d+ ct|\d+ pack|Small|Medium|Large|Chilled) )+/i, "").replace(/^Chick-fil-A /, "");
const pieceOf = ({ sizes }: MenuItem) => sizes.find(({ id }) => WORDS.includes(id))?.grams;
const countOf = (item: MenuItem) => Math.round(item.per.quantity / pieceOf(item)!);
/** Whether two are more and fewer of one piece. Half a brownie on a tray is another. */
function isSame(one: MenuItem, other: MenuItem) {
  const [a, b] = [pieceOf(one)!, pieceOf(other)!];
  const [x, y] = [one, other].map((item) => ({ nutrients: item.nutrients, per: { quantity: countOf(item), unit: "serving" as const } })) as [Label, Label];
  return Math.abs(a - b) <= 0.1 * Math.max(a, b) && countsTheSame(x, y, Math.min(x.per.quantity, y.per.quantity));
}

// What is sold by several counts is one food, eaten by the piece. A small and a large are not: each has numbers of its own.
const foldedInto = new Map<string, string>();
const byKind = Object.groupBy([...items.values()].filter((item) => pieceOf(item) && !item.within), ({ name }) => kindOf(name));
for (const group of Object.values(byKind)) {
  const isPlain = ({ name }: MenuItem) => !/ Tray$|Kid['’]s Meal|^\d+ pack /.test(name);
  const foods: MenuItem[][] = [];
  for (const item of group!.toSorted((a, b) => Number(isPlain(b)) - Number(isPlain(a)))) {
    const same = foods.find((all) => all.every((one) => isSame(one, item)));
    if (same) same.push(item);
    else foods.push([item]);
  }
  for (const all of foods) {
    const name = all[0]!.name.replace(/, \d+ ct$/, "").replace(/^(?:Small|Medium|Large) (?=.* Tray$)/, "");
    if (all.length === 1 && name === all[0]!.name) continue;
    // The middle one by its calories, so the others are off by the least.
    const caloriesOf = (item: MenuItem) => item.nutrients.k! / countOf(item);
    const plain = all.filter((one) => isPlain(one) || !isPlain(all[0]!)).toSorted((a, b) => caloriesOf(a) - caloriesOf(b));
    const base = plain[Math.floor(plain.length / 2)]!;
    const ingredients = base.ingredients ?? all.find((one) => one.ingredients)?.ingredients;
    for (const one of all) { items.delete(one.name); foldedInto.set(one.code, codeOf(name)); }
    if (items.has(name)) throw new Error(`Two foods are called ${name}`);
    items.set(name, { ...base, code: codeOf(name), name, ...(ingredients && { ingredients }), also: all.map((one) => one.name).filter((one) => one !== name) });
    console.log(`${name} (as ${base.name}): ${all.map((one) => one.name).join("; ")}`);
  }
}
for (const item of items.values()) {
  const now = (code: string) => foldedInto.get(code) ?? code;
  if (item.parts) item.parts = item.parts.map((part) => ({ ...part, id: now(part.id), code: now(part.code), ...(part.instead && { instead: now(part.instead) }) }));
}

for (const [name, names] of aliases) {
  const item = items.get(name);
  if (!item) throw new Error(`${[...names].join(", ")} should be ${name}, which is not on the menu`);
  item.also = [...(item.also ?? []), ...names];
}

/** What a part is called on a sandwich's row and in "no pepper jack": the app's own two words make both Jacks "Jack Cheese". */
const shortOf = (name: string) => name.replace(/, Small$| \(.*\)$| Dressing$/g, "").replace(/^(\S+ \S+) Cheese$/, "$1").replace(/^Chick-fil-A (?!Sauce)/, "");
const used = new Set([...items.values()].flatMap((item) => (item.parts ?? []).map(({ code }) => code)));
for (const item of items.values()) if (used.has(item.code)) item.shortName = shortOf(item.name);

const all = [...items.values()].toSorted((a, b) => a.name.localeCompare(b.name));
if (new Set(all.map(({ code }) => code)).size < all.length) throw new Error("Two items share a code");
await Bun.write(OUT, `[\n${all.map((item) => JSON.stringify(item)).join(",\n")}\n]\n`);
console.log(`Wrote ${all.length} items, ${all.filter((item) => item.parts).length} with parts and ${all.filter((item) => !item.ingredients).length} without ingredients`);
