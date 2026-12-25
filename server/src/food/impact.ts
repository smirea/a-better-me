import type { z } from "zod";
import { carry } from "../../../shared/food/carry";
import { add, type Nutrients } from "../../../shared/food/nutrients";
import type { Db, RowOf } from "../agent/db";
import type * as M from "../agent/models";
import { ApiError } from "../http";
import { entriesEating, foodReader, holding, kitchen, type Read } from "./reader";

export type Impact = z.output<typeof M.FoodImpact>;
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
};

/**
 * Makes a change that may move what was logged, and says what it moves: every entry it could reach is added up before
 * and after. `judge` refuses it by throwing, which undoes it whole, as `dryRun` does in the end. A change after which an
 * entry can't be added up any more is always refused.
 */
export function attempt<T>(
  db: Db,
  touched: Touched,
  dryRun: boolean,
  change: () => void,
  judge: (impact: Impact) => void,
  answer: (impact: Impact) => T,
): T {
  const versions = holding(db, touched.versions, touched.products);
  const entries = entriesEating(db, versions, touched.products);
  const eaten = (rows: RowOf<"food_entries">[]) => {
    const reader = foodReader(db);
    reader.loadPortions(rows.map((row) => row.portion));
    return new Map<string, Read>(rows.map((row) => [row.id, reader.read(row.portion)]));
  };
  const before = eaten(entries);
  const foodIds = [...new Set(db.byIds("food_versions", versions).map((row) => row.foodId))];
  const foodsBefore = currentNumbers(db, foodIds);
  const stuckBefore = new Set(stuckFoods(db).map((food) => food.id));

  return db.transaction(() => {
    change();
    const after = eaten(db.byIds("food_entries", before.keys()));
    const days = new Map<string, Impact["days"][number]>();
    const broken: { entryId: string; day: string; error: string }[] = [];
    for (const { id, day } of entries) {
      const [was, now] = [before.get(id)!, after.get(id)!];
      if (now.error !== undefined) {
        if (was.error === undefined) broken.push({ entryId: id, day, error: now.error });
        continue;
      }
      const change = moved(was.error === undefined ? was.nutrients : {}, now.nutrients);
      // One that couldn't be added up before and now can moves its day even when it holds nothing.
      if (!change && was.error === undefined) continue;
      const sum = days.get(day) ?? { day, entryCount: 0, before: {}, after: {} };
      days.set(day, {
        day,
        entryCount: sum.entryCount + 1,
        before: add(sum.before, change?.before ?? {}),
        after: add(sum.after, change?.after ?? {}),
      });
    }
    const newest = [...days.values()].toSorted((a, b) => b.day.localeCompare(a.day));
    const foodsAfter = currentNumbers(db, foodIds);
    const impact: Impact = {
      entryCount: newest.reduce((sum, day) => sum + day.entryCount, 0),
      dayCount: newest.length,
      days: newest.slice(0, LISTED_DAYS),
      largest: largest(newest),
      foods: [...foodsAfter].flatMap(([id, { name, numbers }]) => {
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
    judge(impact);
    return answer(impact);
  }, !dryRun);
}

/** The one number that moves most: a day's energy when any does, else whatever changes by the greatest share. */
function largest(days: Impact["days"]): Impact["largest"] {
  const all = days.flatMap(({ day, before, after }) =>
    Object.keys(after).map((nutrient) => {
      const [was, now] = [before[nutrient]!, after[nutrient]!];
      const by = Math.abs(now - was);
      return { day, nutrient, before: was, after: now, energy: nutrient === "k", by: nutrient === "k" ? by : by / Math.max(was, now) };
    }),
  );
  const top = all.toSorted((a, b) => Number(b.energy) - Number(a.energy) || b.by - a.by)[0];
  return top ? { day: top.day, nutrient: top.nutrient, before: top.before, after: top.after } : null;
}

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

/** Refuses a change to foods that would move any logged entry, for the ones that only sort them. */
export function movesNothing(what: string) {
  return (impact: Impact) => {
    if (impact.stuck.length)
      throw new ApiError(422, `${what} would leave ${impact.stuck[0]!.name} impossible to add up`, { impact });
    if (impact.entryCount)
      throw new ApiError(422, `${what} would move ${counted(impact)}. It may not move any`, { impact });
  };
}

export const counted = ({ entryCount, dayCount }: Impact) =>
  `${entryCount} logged ${entryCount === 1 ? "entry" : "entries"} on ${dayCount} ${dayCount === 1 ? "day" : "days"}`;
