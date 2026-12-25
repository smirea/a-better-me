import type { z } from "zod";
import { carry } from "../../../shared/food/carry";
import type { Nutrients } from "../../../shared/food/nutrients";
import type { Db, RowOf } from "../agent/db";
import type * as M from "../agent/models";
import { ApiError } from "../http";
import { entriesEating, foodReader, holding, kitchen, type Read } from "./reader";

export type Impact = z.output<typeof M.FoodImpact>;
export const NO_IMPACT: Impact = { entryCount: 0, dayCount: 0, days: [], foods: [], stuck: [] };
type Numbers = Impact["foods"][number]["before"];

const LISTED_DAYS = 50;

/** Equal but for the last bits a sum in another order leaves. */
const same = (a = 0, b = 0) => Math.abs(a - b) <= 1e-6 * Math.max(1e-3, Math.abs(a), Math.abs(b));

/** The nutrients on which two sets differ, each side holding only those. */
function moved(before: Nutrients, after: Nutrients) {
  const ids = [...new Set([...Object.keys(before), ...Object.keys(after)])].filter((id) => !same(before[id], after[id]));
  const only = (from: Nutrients) => Object.fromEntries(ids.map((id) => [id, from[id] ?? 0]));
  return ids.length ? { before: only(before), after: only(after) } : undefined;
}

/** The recipes that keep an old version of something, by food id. */
export const stuckFoods = (db: Db) => {
  const { foods, source } = kitchen(db);
  return carry(foods.values(), source).stuck.map((id) => ({ id, name: foods.get(id)?.name ?? id }));
};

/** What each food these versions are of holds now. */
function currentNumbers(db: Db, foodIds: string[]) {
  const reader = foodReader(db);
  const rows = db.byIds("foods", foodIds).filter((food) => food.versionId && !food.mergedInto);
  reader.load(rows.map((food) => food.versionId!));
  return new Map(rows.map((food) => [food.id, { name: food.name, numbers: reader.numbers(food.versionId!) }]));
}

type Touched = {
  /** Versions whose numbers, sizes, or components may change. Everything made with them is found from there. */
  versions: Iterable<string>;
  products?: string[];
  /** Entries the change makes, moves, or removes itself. */
  entries?: string[];
};

/**
 * Makes a change that may move what was logged, and says what it moves: every entry it could reach is added up before
 * and after. `days` is all of them, of which the impact lists the newest. It runs in the request's transaction, so
 * whoever throws on what it says undoes the change. One after which an entry, a food, a recipe, or a favorite can't be
 * added up any more is always refused.
 */
export function attempt(db: Db, touched: Touched, change: () => void): { impact: Impact; days: Impact["days"] } {
  const versions = holding(db, touched.versions, touched.products);
  const eaten = (rows: RowOf<"food_entries">[]) => {
    const reader = foodReader(db);
    reader.loadPortions(rows.map((row) => row.portion));
    return new Map<string, Eaten>(rows.map((row) => [row.id, { day: row.day, read: reader.read(row.portion) }]));
  };
  const before = eaten([...entriesEating(db, versions, touched.products), ...db.byIds("food_entries", touched.entries ?? [])]);
  const foodIds = [...new Set(db.byIds("food_versions", versions).map((row) => row.foodId))];
  const foodsBefore = currentNumbers(db, foodIds);
  const stuckBefore = new Set(stuckFoods(db).map((food) => food.id));
  const usable = loggable(db, foodIds);
  const favorites = db.all("food_favorites").map((row) => row.id);
  const usableBefore = new Map(usable(favorites).map((one) => [one.id, one.error]));

  change();
  const ids = new Set([...before.keys(), ...(touched.entries ?? [])]);
  const after = eaten(db.byIds("food_entries", ids));
  const days = new Map<string, Impact["days"][number]>();
  const tell = (day: string, change?: { before: Nutrients; after: Nutrients }) => {
    const sum = days.get(day) ?? { day, entryCount: 0, before: {}, after: {} };
    days.set(day, {
      day,
      entryCount: sum.entryCount + 1,
      before: plus(sum.before, change?.before),
      after: plus(sum.after, change?.after),
    });
  };
  let entryCount = 0;
  const broken: { entryId: string; day: string; error: string }[] = [];
  for (const id of ids) {
    const [was, now] = [before.get(id), after.get(id)];
    if (now?.read.error !== undefined) {
      if (was && was.read.error === undefined) broken.push({ entryId: id, day: now.day, error: now.read.error });
      continue;
    }
    if (was && now && was.day === now.day) {
      const change = moved(held(was), held(now));
      // One that couldn't be added up before and now can moves its day even when it holds nothing.
      if (!change && was.read.error === undefined) continue;
      tell(now.day, change);
    } else if (was || now) {
      if (was) tell(was.day, moved(held(was), {}));
      if (now) tell(now.day, moved({}, held(now)));
    } else continue;
    entryCount += 1;
  }
  const newest = [...days.values()].toSorted((a, b) => b.day.localeCompare(a.day));
  const impact: Impact = {
    entryCount,
    dayCount: newest.length,
    days: newest.slice(0, LISTED_DAYS),
    foods: [...currentNumbers(db, foodIds)].flatMap(([id, { name, numbers }]) => {
      const changed = numbersMoved(foodsBefore.get(id)?.numbers, numbers);
      return changed ? [{ id, name, ...changed }] : [];
    }),
    stuck: stuckFoods(db).filter((food) => !stuckBefore.has(food.id)),
  };
  if (broken.length)
    throw new ApiError(
      422,
      `${broken.length} logged ${broken.length === 1 ? "entry" : "entries"} could no longer be added up. On ${broken[0]!.day}: ${broken[0]!.error}`,
      { unresolved: broken.slice(0, LISTED_DAYS), impact },
    );
  const lost = usable(favorites).find((one) => one.error !== undefined && usableBefore.has(one.id) && usableBefore.get(one.id) === undefined);
  if (lost) throw new ApiError(422, `This would leave ${lost.name} impossible to add up: ${lost.error}`, { impact });
  return { impact, days: newest };
}

/** Finds what can be logged as it is: these foods and recipes, and favorites. Each `error` says why one can't be added up. */
const loggable = (db: Db, foodIds: string[]) => (favoriteIds: string[]) => {
  const reader = foodReader(db);
  const foods = db.byIds("foods", foodIds).filter((food) => food.versionId && !food.archived && !food.mergedInto);
  reader.load(foods.map((food) => food.versionId!));
  const favorites = db.byIds("food_favorites", favoriteIds);
  reader.loadPortions(favorites.map((row) => row.portion));
  return [
    ...foods.map((food) => ({ id: food.id, name: food.name, error: reader.problem(food.versionId!) })),
    ...favorites.map(({ id, portion }) => ({
      id,
      name: `the favorite of ${(portion && reader.foodOf(portion.version)?.name) ?? "an unknown food"}`,
      error: reader.read(portion && reader.current(portion)).error,
    })),
  ];
};

/** Each nutrient by itself: these are only the ones that moved, so net carbs can't be worked out from the others. */
function plus(sum: Nutrients, more: Nutrients = {}): Nutrients {
  const next = { ...sum };
  for (const [id, value] of Object.entries(more)) next[id] = (next[id] ?? 0) + value;
  return next;
}

type Eaten = { day: string; read: Read };
const held = ({ read }: Eaten): Nutrients => (read.error === undefined ? read.nutrients : {});

type Now = ReturnType<typeof currentNumbers> extends Map<string, { numbers: infer N }> ? N : never;
function numbersMoved(before: Now | undefined, after: Now): { before: Numbers; after: Numbers } | undefined {
  if (!before) return undefined;
  if ("error" in before || "error" in after) {
    const [was, now] = [before, after].map((one) => ("error" in one ? { error: one.error } : { per: one.per, nutrients: one.nutrients }));
    return "error" in before && "error" in after ? undefined : { before: was!, after: now! };
  }
  if (before.per.unit !== after.per.unit) return { before, after };
  const change = moved(before.nutrients, after.nutrients);
  return change && { before: { per: before.per, nutrients: change.before }, after: { per: after.per, nutrients: change.after } };
}

/** Refuses a change to foods that moves any logged entry, for the ones that only sort them. */
export function movesNothing(what: string, impact: Impact) {
  if (impact.stuck.length)
    throw new ApiError(422, `${what} would leave ${impact.stuck[0]!.name} impossible to add up`, { impact });
  if (impact.entryCount) throw new ApiError(422, `${what} would move ${counted(impact)}. It may not move any`, { impact });
}

export const counted = ({ entryCount, dayCount }: Pick<Impact, "entryCount" | "dayCount">) =>
  `${entryCount} logged ${entryCount === 1 ? "entry" : "entries"} on ${dayCount} ${dayCount === 1 ? "day" : "days"}`;
