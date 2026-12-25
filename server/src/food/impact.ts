import type { z } from "zod";
import { carry } from "../../../shared/food/carry";
import { allShown, netCarbs, sugarAlcohols, type Nutrients } from "../../../shared/food/nutrients";
import type { Db, RowOf } from "../agent/db";
import type * as M from "../agent/models";
import { ApiError } from "../http";
import { entriesEating, foodReader, holding, kitchen, refs, versionsOf, type FoodReader, type Read } from "./reader";

export type Impact = z.output<typeof M.FoodImpact>;
export const NO_IMPACT: Impact = { entryCount: 0, dayCount: 0, days: [], foods: [], stuck: [] };
type Numbers = Impact["foods"][number]["before"];

const LISTED_DAYS = 50;
const MACROS = ["k", "p", "f", "c"];

/** Equal but for the last bits a sum in another order leaves. */
const same = (a = 0, b = 0) => Math.abs(a - b) <= 1e-6 * Math.max(1e-3, Math.abs(a), Math.abs(b));

/** With net carbs and sugar alcohols as every total counts them: reported, or worked out from the others. */
const counts = (nutrients: Nutrients): Nutrients => {
  const [nc, sa] = [netCarbs(nutrients), sugarAlcohols(nutrients)];
  return { ...nutrients, ...(nc !== undefined && { nc }), ...(sa !== undefined && { sa }) };
};

/** The nutrients on which two sets differ, each side holding only those. */
function moved(was: Nutrients, is: Nutrients) {
  const [before, after] = [counts(was), counts(is)];
  const ids = [...new Set([...Object.keys(before), ...Object.keys(after)])].filter((id) => !same(before[id], after[id]));
  const only = (from: Nutrients) => Object.fromEntries(ids.map((id) => [id, from[id] ?? 0]));
  return ids.length ? { before: only(before), after: only(after) } : undefined;
}

/** A day as an answer lists it: its energy and macros, or what else moved when none of those did. */
function listedDay({ before, after, ...day }: Impact["days"][number]) {
  const ids = MACROS.filter((id) => id in before || id in after);
  const only = (from: Nutrients) => allShown(ids.length ? Object.fromEntries(ids.map((id) => [id, from[id] ?? 0])) : from);
  return { ...day, before: only(before), after: only(after) };
}

/** Which of these foods made of others, or of all, keep an old version of something. */
export const stuckFoods = (db: Db, foodIds?: Iterable<string>, reader?: FoodReader) => {
  const { foods, source } = kitchen(db, foodIds, reader);
  return carry(foods.values(), source).stuck.map((id) => ({ id, name: foods.get(id)?.name ?? id }));
};

type Touched = {
  /** Versions whose numbers, sizes, or components may change. Everything made with them is found from there. */
  versions: Iterable<string>;
  products?: string[];
  /** Entries the change makes, moves, or removes itself. */
  entries?: string[];
  /** It makes a new version and leaves the old ones as they are, so no logged entry can move and none is added up. */
  forward?: boolean;
};

/**
 * Makes a change that may move what was logged, and says what it moves: every entry it could reach is added up before
 * and after. `days` is all of them, of which the impact lists the newest. It runs in the request's transaction, so
 * whoever throws on what it says undoes the change. One after which an entry, a food, a recipe, or a favorite can't be
 * added up any more is always refused.
 */
export function attempt(db: Db, touched: Touched, change: () => void): { impact: Impact; days: Impact["days"] } {
  const versions = holding(db, touched.versions, touched.products);
  const foodIds = [...new Set(db.byIds("food_versions", versions).map((row) => row.foodId))];
  const names = new Set([...versionsOf(db, foodIds).map((row) => row.id), ...(touched.products ?? [])]);
  const favorites = db.all("food_favorites").flatMap(({ id, portion }) =>
    portion && refs(portion).some((ref) => names.has(ref.version ?? "") || names.has(ref.product ?? "")) ? [id] : [],
  );
  /** Everything it could reach, as it is now. */
  const look = (entries: RowOf<"food_entries">[]) => {
    const reader = foodReader(db);
    reader.loadPortions(entries.map((row) => row.portion));
    return {
      eaten: new Map<string, Eaten>(entries.map((row) => [row.id, { day: row.day, read: reader.read(row.portion) }])),
      stuck: stuckFoods(db, foodIds, reader),
      numbers: currentNumbers(db, reader, foodIds),
      usable: loggable(reader, db.byIds("foods", foodIds), db.byIds("food_favorites", favorites)),
    };
  };
  const was = look(touched.forward ? [] : [...entriesEating(db, versions, touched.products), ...db.byIds("food_entries", touched.entries ?? [])]);

  change();
  const ids = new Set([...was.eaten.keys(), ...(touched.entries ?? [])]);
  const is = look(db.byIds("food_entries", ids));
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
    const [before, now] = [was.eaten.get(id), is.eaten.get(id)];
    if (now?.read.error !== undefined) {
      if (before && before.read.error === undefined) broken.push({ entryId: id, day: now.day, error: now.read.error });
      continue;
    }
    if (before && now && before.day === now.day) {
      const change = moved(held(before), held(now));
      // One that couldn't be added up before and now can moves its day even when it holds nothing.
      if (!change && before.read.error === undefined) continue;
      tell(now.day, change);
    } else if (before || now) {
      if (before) tell(before.day, moved(held(before), {}));
      if (now) tell(now.day, moved({}, held(now)));
    } else continue;
    entryCount += 1;
  }
  const newest = [...days.values()].toSorted((a, b) => b.day.localeCompare(a.day));
  const impact: Impact = {
    entryCount,
    dayCount: newest.length,
    days: newest.slice(0, LISTED_DAYS).map(listedDay),
    foods: [...is.numbers].flatMap(([id, { name, numbers }]) => {
      const changed = numbersMoved(was.numbers.get(id)?.numbers, numbers);
      return changed ? [{ id, name, ...changed }] : [];
    }),
    stuck: is.stuck.filter((food) => !was.stuck.some((one) => one.id === food.id)),
  };
  if (broken.length)
    throw new ApiError(
      422,
      `${broken.length} logged ${broken.length === 1 ? "entry" : "entries"} could no longer be added up. On ${broken[0]!.day}: ${broken[0]!.error}`,
      { unresolved: broken.slice(0, LISTED_DAYS), impact },
    );
  const lost = is.usable.find((one) => one.error !== undefined && was.usable.some((old) => old.id === one.id && old.error === undefined));
  if (lost) throw new ApiError(422, `This would leave ${lost.name} impossible to add up: ${lost.error}`, { impact });
  return { impact, days: newest };
}

/** What each of these foods holds at its current version. */
function currentNumbers(db: Db, reader: FoodReader, foodIds: string[]) {
  const rows = db.byIds("foods", foodIds).filter((food) => food.versionId && !food.mergedInto);
  reader.load(rows.map((food) => food.versionId!));
  return new Map(rows.map((food) => [food.id, { name: food.name, numbers: reader.numbers(food.versionId!) }]));
}

/** These foods and favorites, each with why it can't be logged, if it can't. */
export function loggable(reader: FoodReader, foods: RowOf<"foods">[], favorites: RowOf<"food_favorites">[]) {
  const offered = foods.filter((food) => !food.archived && !food.mergedInto);
  reader.load(offered.flatMap((food) => food.versionId ?? []));
  reader.loadNow(favorites.map((row) => row.portion));
  return [
    ...offered.map((food) => ({ id: food.id, name: food.name, food, error: reader.problem(food) })),
    ...favorites.map(({ id, portion }) => {
      const food = portion ? reader.foodOf(portion.version) : undefined;
      const { error, lost } = portion ? reader.now(portion) : { error: "it has no portion", lost: undefined };
      return { id, name: `the favorite of ${food?.name ?? "an unknown food"}`, food, error: error ?? lost };
    }),
  ];
}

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
  return change && { before: { per: before.per, nutrients: allShown(change.before) }, after: { per: after.per, nutrients: allShown(change.after) } };
}

/** Refuses a change to foods that moves any logged entry, for the ones that only sort them. */
export function movesNothing(what: string, impact: Impact) {
  if (impact.stuck.length)
    throw new ApiError(422, `${what} would leave ${impact.stuck[0]!.name} behind: an amount in it is in a unit the food can't be measured in afterwards. Give the food a size that weighs the same first`, { impact });
  if (impact.entryCount) throw new ApiError(422, `${what} would move ${counted(impact)}. It may not move any`, { impact });
}

export const counted = ({ entryCount, dayCount }: Pick<Impact, "entryCount" | "dayCount">) =>
  `${entryCount} logged ${entryCount === 1 ? "entry" : "entries"} on ${dayCount} ${dayCount === 1 ? "day" : "days"}`;
