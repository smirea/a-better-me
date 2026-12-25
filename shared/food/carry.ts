import { createHash } from "node:crypto";
import { foodMath, FoodError, type FoodSource, type VersionRow } from "./food";

/** What `carry` needs of every food: its current version, and where it went. */
export type CurrentFood = { id: string; versionId?: string | null; mergedInto?: string | null; archived?: boolean };
/** `version` takes the place of `replaces` as the food's current one. */
export type Carried = { version: VersionRow; replaces: string };

/**
 * The new versions that bring every food made of others up to its ingredients' current versions, innermost first.
 * Always new ones: a phone that is offline may have eaten the old one already. `stuck` are the foods it leaves as they
 * are, because they contain themselves or the new version can't be added up (an amount in a unit its ingredient no
 * longer has). The phone runs the same when a food changes (`Core/Nutrition/Model/FoodCarry`), so both must make the
 * same rows: the id follows from the version replaced and what is in the new one. `carry-cases.json` is run by both.
 */
export function carry(foods: Iterable<CurrentFood>, source: FoodSource): { carried: Carried[]; stuck: string[] } {
  const all = new Map([...foods].map((food) => [food.id, food]));
  const made = new Map<string, VersionRow>();
  const version = (id: string) => made.get(id) ?? source.version(id);
  const math = foodMath({ ...source, version });
  const settled = new Map<string, string>();
  const stuck = new Set<string>();
  const carried: Carried[] = [];

  /** The version this food is at, once everything it is made of is. */
  function current(id: string, path: string[]): string | undefined {
    const food = all.get(id);
    if (path.includes(id)) {
      for (const one of path.slice(path.indexOf(id))) stuck.add(one);
      return undefined;
    }
    if (food?.mergedInto) return current(food.mergedInto, [...path, id]);
    if (!food?.versionId || settled.has(id)) return settled.get(id);
    const old = version(food.versionId);
    const components = old?.components?.map((line) => {
      const of = version(line.version)?.foodId;
      const next = of && current(of, [...path, id]);
      return next && next !== line.version ? { ...line, version: next } : line;
    });
    let now = food.versionId;
    if (old && components?.some((line, index) => line !== old.components![index]) && !stuck.has(id)) {
      const next = { ...old, id: carriedId(old.id, components.map((line) => line.version)), components };
      made.set(next.id, next);
      if (addsUp(next.id)) {
        carried.push({ version: next, replaces: old.id });
        now = next.id;
      } else stuck.add(id);
    }
    settled.set(id, now);
    return now;
  }

  function addsUp(id: string) {
    try {
      math.whole(id);
      return true;
    } catch (error) {
      if (error instanceof FoodError) return false;
      throw error;
    }
  }

  for (const food of all.values()) if (!food.archived && !food.mergedInto) current(food.id, []);
  return { carried, stuck: [...stuck].toSorted() };
}

/** A lowercase UUID from the SHA-256 of `carry|<replaced>|<component versions in order>`. */
export const carriedId = (replaced: string, components: string[]) => derivedId("carry", replaced, ...components);

/** The lowercase UUID that follows from `parts`, for a row two devices would both make. */
export function derivedId(...parts: string[]): string {
  const hash = createHash("sha256").update(parts.join("|")).digest("hex");
  return [hash.slice(0, 8), hash.slice(8, 12), hash.slice(12, 16), hash.slice(16, 20), hash.slice(20, 32)].join("-");
}
