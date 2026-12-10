import type { BrandedFood } from "./openFoodFacts";
import menu from "./starbucks-menu.json";

/** Lowercase words without accents, so "caffe" finds "Caffè" and "gruyere" finds "Gruyère". */
const words = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

/** The size suffixes `scripts/starbucks-menu.ts` adds to an item sold in several, smallest first. */
const SIZES = ["kids", "short", "tall", "grande", "venti", "trenta", "single", "double", "triple", "quad"];

const indexed = (menu as BrandedFood[]).map((food) => {
  // Only a size suffix is split off: "Bacon, Gouda & Egg Sandwich" is one item, sold in one size.
  const suffix = /^(.*), ([^,]+)$/.exec(food.name);
  const size = suffix ? SIZES.indexOf(suffix[2]!.toLowerCase()) : -1;
  return { food, words: words(`${food.name} ${food.brand ?? ""}`), item: size >= 0 ? suffix![1]! : food.name, size };
});

/** Whether the query names the chain, which lets the menu fill every result. */
export const namesStarbucks = (query: string) => words(query).some((word) => "starbucks".startsWith(word) && word.length >= 5);

/**
 * The menu items (`scripts/starbucks-menu.ts`) whose name or brand has every query word, or a word it starts, with
 * a plural also matching its singular ("lattes"). More whole-word matches first, then the shorter item name, so "latte"
 * lists the plain latte before a Pistachio Latte, and an item's sizes smallest first.
 */
export function searchStarbucks(query: string, limit: number): BrandedFood[] {
  const terms = words(query);
  if (!terms.length) return [];
  const matches = (term: string, word: string) =>
    word.startsWith(term) || (term.length > 3 && term.endsWith("s") && word.startsWith(term.slice(0, -1)));
  return indexed
    .flatMap((entry) => {
      if (!terms.every((term) => entry.words.some((word) => matches(term, word)))) return [];
      return [{ ...entry, whole: terms.filter((term) => entry.words.includes(term)).length }];
    })
    .toSorted(
      (a, b) =>
        b.whole - a.whole || a.item.length - b.item.length || a.item.localeCompare(b.item) || a.size - b.size,
    )
    .slice(0, limit)
    .map(({ food }) => food);
}
