/** Lowercase words without accents or punctuation, which is how names are compared, searched, and made into ids. */
export const words = (text: string): string[] =>
  text
    .normalize("NFKD")
    .replaceAll(/[\u0300-\u036f'’]/g, "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

/** A word as search and matching read it, so "eggs" finds "Egg" and "berries" finds "Berry". */
export const stem = (word: string) =>
  word.length > 4 && word.endsWith("ies")
    ? `${word.slice(0, -3)}y`
    : word.length > 3 && word.endsWith("s") && !word.endsWith("ss")
      ? word.slice(0, -1)
      : word;

export const stems = (text: string | null | undefined) => words(text ?? "").map(stem);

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
