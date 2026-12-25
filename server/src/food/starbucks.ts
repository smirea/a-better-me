import { derivedId } from "../../../shared/food/carry";
import type { FoodSize } from "../../../shared/food/food";
import type { Nutrients } from "../../../shared/food/nutrients";
import type { Db } from "../agent/db";
import { nameKey, newFood } from "./find";
import type { FoundFood } from "./found";
import type { Label } from "./label";
import menu from "./starbucks-menu.json";
import { words } from "./words";

export type MenuItem = { code: string; name: string; per: Label["per"]; sizes: FoodSize[]; nutrients: Nutrients; ingredients?: string };
const BRAND = "Starbucks";

/** The size suffixes `scripts/starbucks-menu.ts` adds to an item sold in several, smallest first. */
const SIZES = ["kids", "short", "tall", "grande", "venti", "trenta", "single", "double", "triple", "quad"];

const indexed = (menu as unknown as MenuItem[]).map((food) => {
  // Only a size suffix is split off: "Bacon, Gouda & Egg Sandwich" is one item, sold in one size.
  const suffix = /^(.*), ([^,]+)$/.exec(food.name);
  const size = suffix ? SIZES.indexOf(suffix[2]!.toLowerCase()) : -1;
  return { food, words: words(`${food.name} ${BRAND}`), item: size >= 0 ? suffix![1]! : food.name, size };
});

/** Whether the query names the chain, which lets the menu fill every result. */
export const namesStarbucks = (query: string) => words(query).some((word) => "starbucks".startsWith(word) && word.length >= 5);

/**
 * The menu items (`scripts/starbucks-menu.ts`) whose name or brand has every query word, or a word it starts, with
 * a plural also matching its singular ("lattes"). More whole-word matches first, then the shorter item name, so "latte"
 * lists the plain latte before a Pistachio Latte, and an item's sizes smallest first. Those logged before are left out.
 */
export function searchStarbucks(db: Db, query: string, limit: number, now: string): FoundFood[] {
  const terms = words(query);
  if (!terms.length) return [];
  const matches = (term: string, word: string) =>
    word.startsWith(term) || (term.length > 3 && term.endsWith("s") && word.startsWith(term.slice(0, -1)));
  const place = db.all("places").find(({ name }) => words(name)[0] === "starbucks")?.id ?? null;
  const there = db.all("foods", "kind = 'dish'").filter((food) => food.brand === BRAND || (place && food.placeId === place));
  const known = new Set(there.flatMap((food) => [food.id, nameKey(food.name, null)]));
  return indexed
    .flatMap((entry) => {
      if (!terms.every((term) => entry.words.some((word) => matches(term, word)))) return [];
      return [{ ...entry, whole: terms.filter((term) => entry.words.includes(term)).length }];
    })
    .toSorted(
      (a, b) =>
        b.whole - a.whole || a.item.length - b.item.length || a.item.localeCompare(b.item) || a.size - b.size,
    )
    .map(({ food }) => dish(food, place, now))
    .filter(({ food }) => !known.has(food.id) && !known.has(nameKey(food.name, null)))
    .slice(0, limit);
}

/** A menu item as the dish it is saved as. Its ids follow from its code, so logging it on two devices makes one. */
function dish({ code, name, per, sizes, nutrients, ingredients }: MenuItem, placeId: string | null, now: string): FoundFood {
  const id = derivedId("starbucks", code);
  const versionId = derivedId("starbucks", code, "v1");
  return {
    food: { ...newFood({ id, kind: "dish", name, brand: BRAND, placeId, sizes, versionId }, now), saved: false },
    version: {
      id: versionId, foodId: id, contents: { per, nutrients }, ingredients: ingredients ?? null, source: "published",
      sourceUrl: "https://www.starbucks.com/menu", sourceNote: null, createdAt: now, updatedAt: now, saved: false,
    },
    parts: [],
  };
}
