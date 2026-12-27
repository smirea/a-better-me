import { derivedId } from "../../../shared/food/carry";
import type { FoodComponent, FoodSize } from "../../../shared/food/food";
import type { Nutrients } from "../../../shared/food/nutrients";
import type { Db, RowOf } from "../agent/db";
import chickFilA from "./chick-fil-a-menu.json";
import heb from "./h-e-b-menu.json";
import { lives, nameKey, newFood } from "./find";
import { knownAll, type FoundFood, type Saved } from "./found";
import type { Label } from "./label";
import { foodNames } from "./lookup";
import starbucks from "./starbucks-menu.json";
import wholeFoods from "./whole-foods-menu.json";
import { asked, searchWords, words } from "./words";

/** What can be left out of an item, added to it, or eaten in it instead: another item of the menu, by its code. */
export type MenuPart = { id: string; code: string; grams: number; optional: "included" | "extra"; instead?: string };
export type MenuItem = {
  /** The food's id, where it was saved before the menu had it. Any other follows from its code. */
  id?: string;
  code: string; name: string; shortName?: string; per: Label["per"]; sizes: FoodSize[]; nutrients: Nutrients; ingredients?: string;
  parts?: MenuPart[];
  /** What else the chain sells it as, which a search finds it by: "Grilled Nuggets, 12 ct" for the nuggets. */
  also?: string[];
  /** Only ordered on something else (a bun, a slice of cheese), so it is found only when the chain is named. */
  topping?: true;
  /** Where its numbers are from, when that isn't the chain. */
  source?: RowOf<"food_versions">["source"];
  /** The page they are on, when that isn't the menu's. */
  url?: string;
  /** What a part adds to one item, where that is other numbers than the part's by itself. Never found by a search. */
  within?: true;
};
type Menu = {
  /** What the ids of its foods are made from, so it never changes. */
  key: string;
  brand: string;
  /** What the place is called, when its brand is on other foods than these too. */
  name?: string;
  kind: RowOf<"places">["kind"];
  /** Its website, and the page of it that its numbers are from, unless each item has its own. */
  site: string;
  url?: string;
  /** Other words the chain is searched by. */
  aliases?: string[];
  /** How much of the chain's name, as one word, says it is meant: "chick" is still chicken. A grocer's name never does: it is on its shelves' products too. */
  named?: number;
  items: MenuItem[];
};

/** Chains whose published menu a branded search finds, each a place too (`globalPlaces`). `scripts/<key>-menu.ts` writes each file, and `scripts/grocery-menus.ts` the grocers'. */
const MENUS: Menu[] = [
  { key: "starbucks", brand: "Starbucks", kind: "cafe", site: "https://www.starbucks.com", url: "https://www.starbucks.com/menu", named: 5, items: starbucks as unknown as MenuItem[] },
  {
    key: "chick-fil-a", brand: "Chick-fil-A", kind: "fast_food", site: "https://www.chick-fil-a.com", url: "https://www.chick-fil-a.com/nutrition-allergens",
    aliases: ["chickfila", "cfa"], named: 8,
    items: chickFilA as unknown as MenuItem[],
  },
  {
    key: "whole-foods", brand: "Whole Foods", name: "Whole Foods Prepared Foods", kind: "market", site: "https://www.wholefoodsmarket.com/products/prepared-foods",
    items: wholeFoods as unknown as MenuItem[],
  },
  {
    key: "h-e-b", brand: "H-E-B", name: "H-E-B Prepared Meals", kind: "market", site: "https://www.heb.com/category/shop/prepared-foods/meal-simple/490020/490089",
    items: heb as unknown as MenuItem[],
  },
];

/** The size suffixes the menu scripts add to an item sold in several, smallest first. */
const SIZES = ["kids", "short", "tall", "grande", "venti", "trenta", "single", "double", "triple", "quad", "small", "medium", "large"];
function sized(name: string) {
  // Only a size suffix is split off: "Bacon, Gouda & Egg Sandwich" is one item, sold in one size.
  const [, item = name, suffix = ""] = /^(.*), ([^,]+)$/.exec(name) ?? [];
  const size = SIZES.indexOf(suffix.toLowerCase());
  return size >= 0 ? { item, size } : { item: name, size };
}

const compact = (text: string) => words(text).join("");
const indexed = MENUS.flatMap((menu) =>
  menu.items.map((food) => {
    const own = searchWords(`${food.name} ${menu.brand}`);
    const brand = searchWords(menu.brand);
    const { item, size } = sized(food.name);
    // What tells it from the rest of the menu.
    const named = searchWords(item).filter((word) => !brand.includes(word));
    return { menu, food, id: food.id ?? derivedId(menu.key, food.code), own, words: [...own, ...(menu.aliases ?? []), ...searchWords((food.also ?? []).join(" "))], named, item, size };
  }),
);
const byId = new Map(indexed.map((entry) => [entry.id, entry]));
const byCode = new Map(indexed.map((entry) => [`${entry.menu.key}/${entry.food.code}`, entry]));

/** How the id of every chain starts, and no random one, so that a phone tells a chain without asking (`Place.isChain`). */
const CHAIN = "00000000-";
export const isChain = (id: string) => id.startsWith(CHAIN);
/** The id of the place a chain is, which follows from its key as those of its foods do. */
const placeId = (menu: Menu) => CHAIN + derivedId(menu.key, "place").slice(CHAIN.length);

/** How many items each chain sells, by its place id. */
export const menuSizes = new Map(MENUS.map((menu) => [placeId(menu), menu.items.filter(({ within }) => !within).length]));

/** The chains as the places they are, for everyone. Like a menu item, one is the owner's only once they use it (`placeRow`). */
export const globalPlaces = (now: string): RowOf<"places">[] =>
  MENUS.map((menu) => ({
    id: placeId(menu), name: menu.name ?? menu.brand, kind: menu.kind, icon: null, image: null, mapsUrl: null, url: menu.site, notes: "", archived: false, createdAt: now, updatedAt: now,
  }));
export const globalPlace = (id: string, now: string) => globalPlaces(now).find((place) => place.id === id);

/** Everything the chain with this place id sells, by name, a size at a time, and what only goes on something else last. */
export function placeMenu(db: Db, id: string, now: string): FoundFood[] {
  const items = indexed.filter(({ menu, food }) => placeId(menu) === id && !food.within);
  return listed(db, items.toSorted((a, b) => Number(a.food.topping ?? false) - Number(b.food.topping ?? false) || a.item.localeCompare(b.item) || a.size - b.size), items, items.length, now);
}

/** The chain the query names, which lets its menu fill every result. Its name can be spaced as anyone likes, and unfinished. */
export function namedChain(query: string): string | undefined {
  const said = words(query);
  return MENUS.find(({ brand, aliases = [], named = Infinity }) =>
    said.some((word, at) => aliases.includes(word) || said.slice(at).some((_, end) => {
      const start = said.slice(at, at + end + 1).join("");
      return start.length >= named && compact(brand).startsWith(start);
    })),
  )?.brand;
}

/**
 * The menu items whose name or brand has every query word, or a word it starts. More whole-word matches first, then
 * the fewest words that weren't asked for, so "Chick-fil-A nuggets" is not the grilled ones, then the shorter item name, so
 * "latte" lists the plain latte before a Pistachio Latte, and an item's sizes smallest first. Those
 * logged before are left out, since whoever asks finds them among their own foods by the same words, but not by another
 * name of the chain ("cfa"): then they are here, as they are saved. A dish the owner made with an item's name stands in for it until the chain is named,
 * since it has none of the item's choices. What only goes on something else comes after everything else, unless it is just what was named.
 */
export function searchMenus(db: Db, query: string, limit: number, now: string): FoundFood[] {
  const readings = asked(query);
  if (!readings.length) return [];
  const chain = namedChain(query);
  const homes = new Map(MENUS.map((menu) => {
    const place = placeId(menu);
    const there = foodNames(db).filter((food) => food.kind === "dish" && (!food.archived || food.mergedInto) && (food.brand === menu.brand || food.placeId === place));
    return [menu, { ids: new Set(there.map((food) => food.id)), names: new Set(there.map((food) => nameKey(food.name, null))) }];
  }));
  const matching = indexed
    .flatMap((entry) => {
      const fitting = readings.filter((terms) => terms.every((term) => entry.words.some((word) => word.startsWith(term))));
      if (!fitting.length || entry.food.within || (entry.food.topping && entry.menu.brand !== chain)) return [];
      const { ids, names } = homes.get(entry.menu)!;
      const isKnown = ids.has(entry.id);
      const isTheirs = readings.some((terms) => terms.every((term) => entry.own.some((word) => word.startsWith(term))));
      if (isKnown ? isTheirs : entry.menu.brand !== chain && names.has(nameKey(entry.food.name, null))) return [];
      const more = Math.min(...fitting.map((terms) => entry.named.filter((word) => !terms.some((term) => word.startsWith(term))).length));
      // "Chick-fil-A" begins "filet" too, so only whole words name a topping.
      const isBeside = entry.food.topping === true && !fitting.some((terms) => entry.named.every((word) => terms.includes(word)));
      return [{ ...entry, isKnown, isBeside, more, whole: Math.max(...fitting.map((terms) => terms.filter((term) => entry.words.includes(term)).length)) }];
    })
    .toSorted(
      (a, b) =>
        Number(b.menu.brand === chain) - Number(a.menu.brand === chain) || Number(a.isBeside) - Number(b.isBeside) || b.whole - a.whole || a.more - b.more || a.item.length - b.item.length ||
        a.item.localeCompare(b.item) || a.size - b.size,
    );
  return listed(db, matching, matching.filter(({ isKnown }) => isKnown), limit, now);
}

/** The first of these, those of `mayBeSaved` as they are saved, corrections and all, and the rest as they would be. */
function listed(db: Db, entries: Entry[], mayBeSaved: Entry[], limit: number, now: string): FoundFood[] {
  const foods = lives(db, mayBeSaved.map(({ id }) => id));
  // Two that were merged are one.
  const seen = new Set<string>();
  const first = entries.filter(({ id }) => seen.size < seen.add(foods.get(id)?.id ?? id).size).slice(0, limit);
  const saved = knownAll(db, first.flatMap(({ id }) => foods.get(id) ?? []));
  const items = found(db, first.filter(({ id }) => !foods.has(id)), now);
  return first.map(({ id }) => (foods.has(id) ? saved : items).shift()!);
}

/** The menu item with this food id, for an agent that names one a search found. */
export function menuItem(db: Db, id: string, now: string): FoundFood | undefined {
  const entry = byId.get(id);
  return entry && found(db, [entry], now)[0];
}

/** The item a barcode is of: H-E-B's codes are those on its packages. */
const packaged = (barcode: string) => byCode.get(`h-e-b/${barcode}`);
export const isMenuPackage = (barcode: string) => packaged(barcode) !== undefined;
export function menuPackage(db: Db, barcode: string, now: string): FoundFood | undefined {
  const entry = packaged(barcode);
  return entry && listed(db, [entry], [entry], 1, now)[0];
}

type Entry = (typeof indexed)[number];
/** Menu items as the dishes they are saved as, with what each can be ordered with, as that is saved already, corrections and all. */
function found(db: Db, items: Entry[], now: string): FoundFood[] {
  // As every chain starts, even when the owner wrote on it: a phone that lacks it saves this, and the server takes what
  // is different for typed there (`admit` in keeper.ts).
  const places = new Map([...new Set(items.map(({ menu }) => placeId(menu)))].map((id): [string, Saved<RowOf<"places">>] =>
    [id, { ...globalPlace(id, now)!, saved: db.get("places", id) !== undefined }]));
  const lines = items.map(({ menu, food }) => (food.parts ?? []).map((line) => ({ line, part: byCode.get(`${menu.key}/${line.code}`)! })));
  // Read once for all of them: every sandwich has the same buns.
  const foods = lives(db, lines.flat().map(({ part }) => part.id));
  const versions = new Map(db.byIds("food_versions", [...foods.values()].flatMap(({ versionId }) => versionId ?? [])).map((version) => [version.id, version]));
  return items.map((entry, at) => {
    const place = places.get(placeId(entry.menu))!;
    const parts = lines[at]!.map(({ line, part }) => {
      const food = foods.get(part.id);
      const version = food?.versionId ? versions.get(food.versionId) : undefined;
      return { id: line.id, ...(food && version ? { food: { ...food, saved: true }, version: { ...version, saved: true } } : dish(part, now, true)) };
    });
    const components = lines[at]!.map(({ line }, index): FoodComponent => ({
      id: line.id, version: parts[index]!.version.id, amount: { quantity: line.grams, unit: "g" }, optional: line.optional, ...(line.instead && { instead: line.instead }),
    }));
    const { food, version } = dish(entry, now);
    return { food, version: { ...version, contents: { ...version.contents, ...(components.length && { components }) } }, place, parts };
  });
}

/**
 * Its ids follow from its code, so logging it on two devices makes one. A part is archived, since nobody ate it by itself.
 * That keeps it out of the library and the place's menu until it is logged, which brings an archived food back.
 */
function dish({ menu, food: { code, name, shortName, per, sizes, nutrients, ingredients, source, url }, id }: Entry, now: string, archived = false) {
  const versionId = derivedId(menu.key, code, "v1");
  return {
    food: { ...newFood({ id, kind: "dish", name, shortName: shortName ?? null, brand: menu.brand, placeId: placeId(menu), sizes, versionId, archived }, now), saved: false },
    version: {
      id: versionId, foodId: id, contents: { per, nutrients }, ingredients: ingredients ?? null, source: source ?? ("published" as const),
      sourceUrl: url ?? menu.url ?? null, sourceNote: null, createdAt: now, updatedAt: now, saved: false,
    },
  };
}
