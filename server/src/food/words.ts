/**
 * Lowercase words without accents or punctuation, which is how names are compared, searched, and made into ids. A release of
 * the food database holds them as they come out here, so a change needs a new one.
 */
export const words = (text: string): string[] =>
  text
    .normalize("NFKD")
    .replaceAll(/[\u0300-\u036f'’]/g, "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

/** The first that fits a plural makes it one: the words whose own "e" the others would take come before them. */
const PLURALS: [RegExp, string][] = [
  [/(cook|brown|smooth|vegg|hoag|calor)ies$/, "$1ie"],
  [/(qui|cevi|brio)ches$/, "$1che"],
  [/(..)ies$/, "$1y"],
  [/(o|ch|sh|x|ss)es$/, "$1"],
  [/([^s])s$/, "$1"],
];
/** A word in the singular, which is how names are matched and sizes are called: "eggs" is "egg", "boxes" is "box". */
export function stem(word: string): string {
  const plural = word.length > 3 && PLURALS.find(([ending]) => ending.test(word));
  return plural ? word.replace(...plural) : word;
}

export const stems = (text: string | null | undefined) => words(text ?? "").map(stem);

/** Search has a few spellings that are interchangeable on a package. Keep them out of the words that form saved ids.
 * In particular, treating M&M's as two one-letter prefixes would match nearly every item on a coffee menu. */
export function searchWords(text: string) {
  const normalized = text
    .replace(/\bm\s*(?:&|and)\s*m(?:['’]?s)?\b/gi, "mms")
    .replace(/\ba\s*(?:&|and)\s*w\b/gi, "aw")
    .replace(/\bh[ -]e[ -]b\b/gi, "heb")
    .replace(/\b7[ -]+up\b/gi, "7up")
    .replace(/\bcoke\b|\bcocacola\b/gi, "coca cola")
    .replace(/\bcoca[ -]cola\s+classic\b/gi, "coca cola original")
    .replace(/\btj['’]?s\b/gi, "trader joes")
    .replace(/\b(\d+)\s+percent\b/gi, "$1%")
    .replace(/\b(\d+)\s+g\b/gi, "$1g");
  return stems(normalized).filter((word) => word !== "and");
}

/**
 * What a search asks for, as its words can be read: as they are, and with the last as the plural it may be on the way to.
 * "Blueberri" and "peache" begin "blueberries" and "peaches", which `stem` makes "blueberry" and "peach", and "frie" begins
 * "fries" as well as "fried".
 */
export function asked(query: string): string[][] {
  const plural = query.replace(/([^aeiou\W]i)e?$/i, "$1es").replace(/(\w{4}e)$/i, "$1s");
  const variants = [query, plural];
  // 7UP renamed Diet to Zero Sugar. Other brands sell both as different formulas.
  if (/\b7[ -]*up\b/i.test(query)) variants.push(query.replace(/\bdiet\b|\bsugar[ -]+free\b/i, "zero sugar"));
  // Keep the city name literal for cheesesteaks and other Philly dishes.
  if (/\bphilly\b/i.test(query) && /\bcream[ -]+(che|chee|chees|cheese)\b/i.test(query))
    variants.push(query.replace(/\bphilly\b/i, "philadelphia"));
  return [...new Set(variants.map((text) => searchWords(text).join(" ")))].filter(Boolean).map((text) => text.split(" "));
}

/** A readable id out of a name: "Olive Oil, extra virgin" is `olive-oil-extra-virgin`. */
export const slug = (name: string) => words(name).slice(0, 5).join("-") || "item";

/** `slug`, with a number behind it when it is taken. */
export function freeSlug(name: string, taken: ReadonlySet<string>) {
  const base = slug(name);
  for (let number = 1; ; number += 1) {
    const id = number === 1 ? base : `${base}-${number}`;
    if (!taken.has(id)) return id;
  }
}
