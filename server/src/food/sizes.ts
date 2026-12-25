import { density, volume, type FoodSize, type VersionRow } from "../../../shared/food/food";
import { ApiError } from "../http";
import { slug, stem, words } from "./words";

const close = (a = 0, b = 0) => Math.abs(a - b) <= 1e-6 * Math.max(a, b);
const sameWeight = (a: FoodSize, b: FoodSize) => close(a.grams, b.grams) && close(a.milliliters, b.milliliters);

/** What a spoon or cup says a milliliter weighs decides every other one too, so it must agree with those there. */
function densityDiffers(size: FoodSize, from: FoodSize[], to: FoodSize[]) {
  const spoon = size.grams ? volume(size.id) : undefined;
  if (!spoon) return false;
  const there = density(to, spoon.state);
  return there !== undefined && !close(there, density(from, spoon.state));
}

/**
 * The sizes a version is measured in: its own before its food's. They become the food's when it is the current one, which
 * has none of its own, or changing the food's would do nothing.
 */
export const sizesIn = ({ sizes: own = [] }: Pick<VersionRow, "sizes">, food: FoodSize[]): FoodSize[] =>
  own.length ? [...own, ...food.filter((size) => !own.some((one) => one.id === size.id))] : food;

/**
 * `contents` for a version whose food had the sizes `from` and has `to`: it keeps to itself the ones that aren't there or
 * weigh something else, so an amount in an old scoop still means what it did.
 */
export function ownSizes<C extends Pick<VersionRow, "sizes">>(contents: C, from: FoodSize[], to: FoodSize[]): C {
  const { sizes: old = [], ...rest } = contents;
  const all = sizesIn(contents, from);
  const own = all.filter((size) => {
    const spoon = volume(size.id);
    // Of a spoon or cup only its density counts, and the first one says it for all.
    if (spoon) return size.grams && !close(density(all, spoon.state), density(to, spoon.state));
    const there = to.find((one) => one.id === size.id);
    return !there || !sameWeight(there, size);
  });
  if (own.length === old.length && own.every((size, index) => size === old[index])) return contents;
  return { ...rest, ...(own.length && { sizes: own }) } as C;
}

/** `to` with the sizes of a food merged into it that mean nothing else there, hidden when it already has that weight. */
export function joinedSizes(from: FoodSize[], to: FoodSize[]): FoodSize[] {
  const joined = [...to];
  for (const size of from) {
    if (joined.some((one) => one.id === size.id) || densityDiffers(size, from, joined)) continue;
    const known = joined.some((one) => !one.hidden && sameWeight(one, size));
    joined.push(known ? { ...size, hidden: true } : size);
  }
  return joined;
}

/** What a size weighs, for a sentence. */
export const weight = ({ grams, milliliters }: FoodSize) => (grams ? `${grams} g` : `${milliliters} mL`);

type SizeInput = Omit<FoodSize, "id" | "hidden"> & { id?: string };
const idOf = ({ id, name }: SizeInput) => id ?? slug(name);

/**
 * The food's sizes once `asked` is its visible list. One left out is hidden, not removed, since past amounts name it.
 * From now on, a changed weight is a size of its own beside the old one: `scoop-2`, then `scoop-3`. So is a hidden one's
 * that comes back, also as a fix, since what was logged in it was another scoop. `FoodSize.settled` is the same in Swift,
 * and `again-cases.json` is run by both.
 */
export function editedSizes(now: FoodSize[], asked: SizeInput[], fromNowOn: boolean): FoodSize[] {
  const next: FoodSize[] = [];
  for (const size of asked) {
    const { id: _, ...input } = size;
    let id = idOf(size);
    const old = now.find((size) => size.id === id);
    const isMeasure = Boolean(volume(id));
    const isOther = old && !sameWeight(old, { id, ...input });
    if (isOther && isMeasure && fromNowOn) throw new ApiError(422, `"${id}" is a measure, so its weight can only be corrected: send \`apply: "fix"\``);
    if (isOther && !isMeasure && (fromNowOn || old.hidden)) {
      const taken = new Set([...now.map((size) => size.id), ...asked.map(idOf), ...next.map((size) => size.id)]);
      const first = id.replace(/-\d+$/, "");
      if (taken.has(first)) id = first;
      let number = 2;
      while (taken.has(`${id}-${number}`)) number += 1;
      id = `${id}-${number}`;
    }
    if (next.some((size) => size.id === id)) throw new ApiError(422, `Two sizes would have the id "${id}"`);
    next.push({ id, ...input });
  }
  // A hidden one stays right after the one it came after: the first spoon or cup says what a milliliter weighs.
  const sizes = [...next];
  for (const [index, size] of now.entries())
    if (!next.some((one) => one.id === size.id)) sizes.splice(index && sizes.findIndex((one) => one.id === now[index - 1]!.id) + 1, 0, { ...size, hidden: true });
  return sizes;
}

/** What a label's serving is counted in: "2 Tbsp (32 g)" is 2 `tbsp`. */
export type Serving = { quantity: number; unit: string };
export type Weighed = { grams?: number; milliliters?: number };
// The last four are how Open Food Facts' imported US labels write oz, fl oz, g, and mL.
const GENERIC = new Set(["serving", "portion", "ea", "each", "unit", "item", "g", "gram", "milliliter", "ml", "oz", "fl oz", "ounce", "fluid ounce", "pound", "lb", "kilogram", "kg", "onz", "oza", "grm", "mlt"]);
const SPOONS: Record<string, string> = { teaspoon: "tsp", tablespoon: "tbsp", tbs: "tbsp" };

/**
 * The sizes a label gives its food: what is usually eaten of it, one piece, and the container. `per` is what its serving
 * weighs, and `serving` what it counts, as far as it says.
 */
export function labelSizes(per: { quantity: number; unit: string } | undefined, serving: Serving | undefined, whole: Weighed): FoodSize[] {
  if (!per)
    return whole.grams || whole.milliliters ? [{ id: "container", name: "container", ...whole }] : [];
  const key = per.unit === "g" ? "grams" : "milliliters";
  const size = (word: string, amount: number): FoodSize => ({ id: slug(word), name: word, [key]: Number(amount.toPrecision(4)) });
  const full = whole[key];
  const isWhole = full !== undefined && close(full, per.quantity);
  const said = words(serving?.unit ?? "").slice(-2);
  const word = [...said.slice(0, -1), stem(said.at(-1) ?? "")].join(" ");
  const unit = SPOONS[word] ?? word;
  // Four containers of yogurt come in a package.
  const container = full && !isWhole ? [size(unit === "container" ? "package" : "container", full)] : [];
  const usual = size("serving", per.quantity);
  if (!serving) return [usual, ...container];
  const one = per.quantity / serving.quantity;
  const single = close(serving.quantity, 1);
  if (!unit || GENERIC.has(unit)) return [usual, ...container];
  if (volume(slug(unit))) {
    // What a spoon or cup of a liquid holds is no news, and nobody eats a serving of a spice.
    if (key === "milliliters") return [usual, ...container];
    return single || unit === "tsp" ? [size(unit, one), ...container] : [usual, size(unit, one), ...container];
  }
  if (full && !isWhole && close(one, full)) return [usual, size(unit, one)];
  return single ? [size(unit, one), ...container] : [usual, size(unit, one), ...container];
}
