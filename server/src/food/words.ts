import terms from "./search-terms.json";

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

// Apply the longest spelling first so "Coke Classic" gets one substitution. Names used for ids keep their original words.
const spellings: Record<string, string> = terms.spellings;
const spelling = new RegExp("\\b(?:" + Object.keys(spellings).sort((a, b) => b.length - a.length).map(RegExp.escape).join("|") + ")\\b", "g");

export function searchWords(text: string) {
  const normalized = words(text.replaceAll("&", " and ")
    .replace(/\b(\d+)\s+percent\b/gi, "$1%")
    .replace(/\b(\d+)\s+g\b/gi, "$1g")).join(" ");
  return normalized.replace(spelling, (match) => spellings[match]!).split(" ").map(stem).filter((word) => word && word !== "and");
}

/** A phrase can end in an unfinished word, as in "cream che", but never a different word like "cheesesteak". */
function hasPhrase(terms: string[], phrase: string) {
  const words = phrase.split(" ");
  return terms.some((_, start) => words.every((word, i) => {
    const typed = terms[start + i];
    return typed === word || (i === words.length - 1 && typed && typed.length >= 3 && word.startsWith(typed));
  }));
}

/**
 * What a search asks for, as its words can be read: as they are, and with the last as the plural it may be on the way to.
 * "Blueberri" and "peache" begin "blueberries" and "peaches", which `stem` makes "blueberry" and "peach", and "frie" begins
 * "fries" as well as "fried".
 */
export function asked(query: string): string[][] {
  const plural = query.replace(/([^aeiou\W]i)e?$/i, "$1es").replace(/(\w{4}e)$/i, "$1s");
  const literal = searchWords(query);
  const text = literal.join(" ");
  const variants = new Set([text, searchWords(plural).join(" ")]);
  // A former product name can still be the name of a different formula under another brand.
  const phrase = " " + text + " ";
  for (const { with: context, from, to } of terms.alternatives) {
    const part = " " + from + " ";
    if (phrase.includes(part) && hasPhrase(literal, context)) variants.add(phrase.replace(part, " " + to + " ").trim());
  }
  return [...variants].filter(Boolean).map((text) => text.split(" "));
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
