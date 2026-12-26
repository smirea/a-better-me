import { derivedId } from "../../../shared/food/carry";
import type { FoodComponent, FoodSize } from "../../../shared/food/food";
import type { Nutrients } from "../../../shared/food/nutrients";
import type { Db } from "../agent/db";
import chickFilA from "./chick-fil-a-menu.json";
import { live, nameKey, newFood } from "./find";
import { known, type FoundFood } from "./found";
import type { Label } from "./label";
import { foodNames } from "./lookup";
import starbucks from "./starbucks-menu.json";
import { asked, searchWords, words } from "./words";

/** What can be left out of an item, added to it, or eaten in it instead: another item of the menu, by its code. */
export type MenuPart = { id: string; code: string; grams: number; optional: "included" | "extra"; instead?: string };
export type MenuItem = {
  code: string; name: string; shortName?: string; per: Label["per"]; sizes: FoodSize[]; nutrients: Nutrients; ingredients?: string;
  parts?: MenuPart[];
  /** Only ordered on something else (a bun, a slice of cheese), so it is found only when the chain is named. */
  topping?: true;
};
type Menu = {
  /** What the ids of its foods are made from, so it never changes. */
  key: string;
  brand: string;
  url: string;
  /** Other words the chain is searched by. */
  aliases?: string[];
  /** How much of the chain's name, as one word, says it is meant: "chick" is still chicken. */
  named: number;
  items: MenuItem[];
};

/** Chains whose published menu a branded search finds. `scripts/<key>-menu.ts` writes each file. */
const MENUS: Menu[] = [
  { key: "starbucks", brand: "Starbucks", url: "https://www.starbucks.com/menu", named: 5, items: starbucks as unknown as MenuItem[] },
  {
    key: "chick-fil-a", brand: "Chick-fil-A", url: "https://www.chick-fil-a.com/nutrition-allergens", aliases: ["chickfila", "cfa"], named: 8,
    items: chickFilA as unknown as MenuItem[],
  },
];

/** The size suffixes the menu scripts add to an item sold in several, smallest first. A count ("12 ct") goes by its number. */
const SIZES = ["kids", "short", "tall", "grande", "venti", "trenta", "single", "double", "triple", "quad", "small", "medium", "large"];
function sized(name: string) {
  // Only a size suffix is split off: "Bacon, Gouda & Egg Sandwich" is one item, sold in one size.
  const [, item = name, suffix = ""] = /^(.*), ([^,]+)$/.exec(name) ?? [];
  const count = /^(\d+) ct$/.exec(suffix);
  const size = count ? Number(count[1]) : SIZES.indexOf(suffix.toLowerCase());
  return size >= 0 ? { item, size } : { item: name, size };
}

const compact = (text: string) => words(text).join("");
const indexed = MENUS.flatMap((menu) =>
  menu.items.map((food) => {
    const own = searchWords(`${food.name} ${menu.brand}`);
    return { menu, food, id: derivedId(menu.key, food.code), own, words: [...own, ...(menu.aliases ?? [])], ...sized(food.name) };
  }),
);
const byId = new Map(indexed.map((entry) => [entry.id, entry]));
const byCode = new Map(indexed.map((entry) => [`${entry.menu.key}/${entry.food.code}`, entry]));

/** The chain the query names, which lets its menu fill every result. Its name can be spaced as anyone likes, and unfinished. */
export function namedChain(query: string): string | undefined {
  const said = words(query);
  return MENUS.find(({ brand, aliases = [], named }) =>
    said.some((word, at) => aliases.includes(word) || said.slice(at).some((_, end) => {
      const start = said.slice(at, at + end + 1).join("");
      return start.length >= named && compact(brand).startsWith(start);
    })),
  )?.brand;
}

/**
 * The menu items whose name or brand has every query word, or a word it starts. More whole-word matches first, then the
 * shorter item name, so "latte" lists the plain latte before a Pistachio Latte, and an item's sizes smallest first. Those
 * logged before are left out, since whoever asks finds them among their own foods by the same words, but not by another
 * name of the chain ("cfa"): then they are here, as they are saved. A dish the owner made with an item's name stands in for it until the chain is named,
 * since it has none of the item's choices. What only goes on something else comes after everything else.
 */
export function searchMenus(db: Db, query: string, limit: number, now: string): FoundFood[] {
  const readings = asked(query);
  if (!readings.length) return [];
  const chain = namedChain(query);
  const homes = new Map(MENUS.map((menu) => {
    const place = placeOf(db, menu);
    const there = foodNames(db).filter((food) => food.kind === "dish" && (!food.archived || food.mergedInto) && (food.brand === menu.brand || (place && food.placeId === place)));
    return [menu, { place, ids: new Set(there.map((food) => food.id)), names: new Set(there.map((food) => nameKey(food.name, null))) }];
  }));
  return indexed
    .flatMap((entry) => {
      const fitting = readings.filter((terms) => terms.every((term) => entry.words.some((word) => word.startsWith(term))));
      if (!fitting.length || (entry.food.topping && entry.menu.brand !== chain)) return [];
      const { ids, names } = homes.get(entry.menu)!;
      const isKnown = ids.has(entry.id);
      const isTheirs = readings.some((terms) => terms.every((term) => entry.own.some((word) => word.startsWith(term))));
      if (isKnown ? isTheirs : entry.menu.brand !== chain && names.has(nameKey(entry.food.name, null))) return [];
      return [{ ...entry, isKnown, whole: Math.max(...fitting.map((terms) => terms.filter((term) => entry.words.includes(term)).length)) }];
    })
    .toSorted(
      (a, b) =>
        Number(b.menu.brand === chain) - Number(a.menu.brand === chain) || Number(a.food.topping ?? false) - Number(b.food.topping ?? false) || b.whole - a.whole || a.item.length - b.item.length ||
        a.item.localeCompare(b.item) || a.size - b.size,
    )
    .slice(0, limit)
    .map((entry) => (entry.isKnown ? known(db, live(db, entry.id)) : found(db, entry, homes.get(entry.menu)!.place, now)));
}

/** The menu item with this food id, for an agent that names one a search found. */
export function menuItem(db: Db, id: string, now: string): FoundFood | undefined {
  const entry = byId.get(id);
  return entry && found(db, entry, placeOf(db, entry.menu), now);
}

const placeOf = (db: Db, { brand }: Menu) => db.all("places").find(({ name }) => compact(name).startsWith(compact(brand)))?.id ?? null;

type Entry = (typeof indexed)[number];
/** A menu item as the dish it is saved as, with what it can be ordered with. */
function found(db: Db, entry: Entry, place: string | null, now: string): FoundFood {
  const lines = (entry.food.parts ?? []).map((line) => ({ line, part: saved(db, byCode.get(`${entry.menu.key}/${line.code}`)!, place, now) }));
  const components = lines.map(({ line, part }): FoodComponent => ({
    id: line.id, version: part.version.id, amount: { quantity: line.grams, unit: "g" }, optional: line.optional, ...(line.instead && { instead: line.instead }),
  }));
  const { food, version } = dish(entry, place, now);
  return {
    food,
    version: { ...version, contents: { ...version.contents, ...(components.length && { components }) } },
    parts: lines.map(({ line, part }) => ({ id: line.id, ...part })),
  };
}

/**
 * A part as it is saved already, corrections and all, else as it would be: archived, since nobody ate it by itself. That
 * keeps it out of the library and the place's menu until it is logged, which brings an archived food back. An item with
 * parts of its own (nuggets and their sauces) is another food on a salad, one without them: the row the item itself is
 * saved as has to have them.
 */
function saved(db: Db, item: Entry, place: string | null, now: string) {
  const code = `${item.food.code}|part`;
  const entry = item.food.parts ? { ...item, id: derivedId(item.menu.key, code), food: { ...item.food, code } } : item;
  const food = db.get("foods", entry.id) && live(db, entry.id);
  const version = food?.versionId ? db.get("food_versions", food.versionId) : undefined;
  return food && version ? { food: { ...food, saved: true }, version: { ...version, saved: true } } : dish(entry, place, now, true);
}

/** Its ids follow from its code, so logging it on two devices makes one. */
function dish({ menu, food: { code, name, shortName, per, sizes, nutrients, ingredients }, id }: Entry, placeId: string | null, now: string, archived = false) {
  const versionId = derivedId(menu.key, code, "v1");
  return {
    food: { ...newFood({ id, kind: "dish", name, shortName: shortName ?? null, brand: menu.brand, placeId, sizes, versionId, archived }, now), saved: false },
    version: {
      id: versionId, foodId: id, contents: { per, nutrients }, ingredients: ingredients ?? null, source: "published" as const,
      sourceUrl: menu.url, sourceNote: null, createdAt: now, updatedAt: now, saved: false,
    },
  };
}
