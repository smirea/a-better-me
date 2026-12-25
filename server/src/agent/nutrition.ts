import { z } from "zod";
import { nutrientID, SETTINGS_ID } from "../../../shared/db/schema";
import { FoodError, type Portion } from "../../../shared/food/food";
import { allShown, shown, total, type Nutrients } from "../../../shared/food/nutrients";
import { checked, comesBack, live, newFood, PLAIN, portionOf, withChanges } from "../food/find";
import { keepDays, keptDays, type DaySum } from "../food/lookup";
import { entriesEating, foodReader, holding, refs, versionsOf, type FoodReader } from "../food/reader";
import { newVersion, repointed } from "../food/rows";
import { ApiError } from "../http";
import { stableJson, type Change, type Db, type RowOf } from "./db";
import { countedKcal, planOn } from "./engine";
import * as M from "./models";
import { dayParam, dayRange, days, list, page, route, where, type Route } from "./route";

type Entry = RowOf<"food_entries">;
type EntryView = z.output<typeof M.FoodEntry>;
type Unresolved = z.output<typeof M.Unresolved>;

/** The app's cap, `FoodFavorite.limit`. */
const FAVORITES = 50;

/** The owner's meal sections, as the app reads them: the stored list, else the defaults. */
export function mealSections(db: Db) {
  const nutrition = db.get("settings", SETTINGS_ID)?.nutrition as
    | { mealSections?: unknown }
    | undefined;
  const parsed = M.MealSections.safeParse(nutrition?.mealSections);
  return parsed.success ? parsed.data : M.DEFAULT_MEAL_SECTIONS;
}

/** The section `minute` falls in, as `[MealSection].section(at:)`: the last started by then, and before the first
 * one's start the last, which runs on through midnight. */
const sectionAt = (sections: { id: string; start: number }[], minute: number) =>
  sections.findLast((section) => section.start <= minute) ?? sections.at(-1)!;

/** Where each section starts, which is all that decides the section a minute falls in. */
const timing = (sections: { id: string; start: number }[]) =>
  sections.map((section) => `${section.id}@${section.start}`).join();

/** Before the sections change, gives every entry without a section of its own the one its minute falls in now, so the
 * change moves no entry already logged; `LocalStore.updateMealSections` does the same. A rename moves nothing. */
export function stampSections(db: Db, next: { id: string; start: number }[]) {
  const sections = mealSections(db);
  if (timing(sections) === timing(next)) return [];
  const ids = sections.map((section) => section.id);
  return db
    .all(
      "food_entries",
      `section IS NULL OR section NOT IN (${ids.map(() => "?").join(", ")})`,
      ids,
    )
    .map((row) =>
      db.patch("food_entries", row.id, {
        section: sectionAt(sections, row.minute).id,
      }),
    );
}

/** The section an entry lands in: the one asked for, which must be one of the owner's, else the one `minute` falls in,
 * as `LocalStore.log` assigns it. */
function entrySection(db: Db, minute: number, asked: string | undefined) {
  const sections = mealSections(db);
  if (asked === undefined) return sectionAt(sections, minute).id;
  if (!sections.some((section) => section.id === asked)) {
    const ids = sections.map((section) => section.id).join(", ");
    throw new ApiError(422, `No meal section ${asked}; settings.nutrition.mealSections has ${ids}`);
  }
  return asked;
}

/** What a portion is of and holds, as entries and favorites answer it. */
function eaten(reader: FoodReader, portion: Portion | null) {
  const food = portion && reader.foodOf(portion.version);
  const read = reader.read(portion);
  return {
    food: food ? { id: food.id, kind: food.kind, name: food.name, brand: food.brand, icon: food.icon } : null,
    portion,
    ...(read.error === undefined
      ? { amounts: read.nutrients, grams: read.grams, milliliters: read.milliliters }
      : { amounts: null, error: read.error }),
  };
}

/** Logged entries with exactly what each holds, to add up. One that can't be has an `error` in place of its amounts. */
export function readEntries(db: Db, rows: Entry[]): EntryView[] {
  const reader = foodReader(db);
  reader.loadPortions(rows.map((row) => row.portion));
  return rows.map(({ portion, ...row }) => ({ ...row, ...eaten(reader, portion) }));
}

type Amounts = { amounts: Nutrients | null; grams?: number; milliliters?: number };
/** Rounded, as an answer shows it. */
export const shownAmounts = <T extends Amounts>(eaten: T): T => ({
  ...eaten,
  amounts: eaten.amounts && allShown(eaten.amounts),
  ...(eaten.grams !== undefined && { grams: shown(eaten.grams) }),
  ...(eaten.milliliters !== undefined && { milliliters: shown(eaten.milliliters) }),
});
const entryViews = (db: Db, rows: Entry[]) => readEntries(db, rows).map(shownAmounts);

/** What these entries hold together, with the ones that had to be left out. */
export const totals = (entries: EntryView[]): { totals: Nutrients; unresolved: Unresolved } => ({
  totals: total(entries.flatMap(({ amounts }) => (amounts ? [amounts] : []))),
  unresolved: entries.flatMap(({ id, day, error }) => (error === undefined ? [] : [{ entryId: id, day, error }])),
});

export function checkPlace(db: Db, id: string | null | undefined) {
  if (id && !db.get("places", id)) throw new ApiError(422, `No place with id ${id}`);
}

type QuickAdd = z.output<typeof M.QuickAdd>;
/** A quick add is a food of its own, with typed numbers for the one serving that was eaten. */
function quickAdd(db: Db, { name, nutrients }: QuickAdd, now: string): { portion: Portion; changes: Change[] } {
  const [id, versionId] = [M.newId(), M.newId()];
  return {
    portion: { version: versionId, amount: { quantity: 1, unit: "serving" } },
    changes: [
      db.put("foods", newFood({ id, kind: "quick_add", name, versionId }, now)),
      db.put("food_versions", newVersion({ id: versionId, foodId: id, contents: { per: { quantity: 1, unit: "serving" }, nutrients } }, now)),
    ],
  };
}

type Item = z.output<typeof M.FoodLogCreate>["items"][number];

/**
 * How an entry differs from what an item with its id asks for: nothing when it is the same request again. The food may
 * have a newer version by now, and is the same food, unless the request names a version itself.
 */
function differing(db: Db, old: Entry, asked: Omit<Entry, "portion">, item: Item, portion: Portion | undefined): string[] {
  const says = (key: string, was: unknown, now: unknown) => (stableJson(was) === stableJson(now) ? [] : [`\`${key}\` is ${stableJson(was)}, not ${stableJson(now)}`]);
  const found = (["day", "minute", "section", "placeId"] as const).flatMap((key) => says(key, old[key], asked[key]));
  const exact = new Set([item, ...(item.changes ?? [])].flatMap((ref) => ("version" in ref && ref.version ? [ref.version] : [])));
  const plainly = (all: Portion | null | undefined) =>
    all &&
    repointed(all, ({ version }) => {
      const row = version && !exact.has(version) ? db.get("food_versions", version) : undefined;
      return row && { version: live(db, row.foodId).id };
    });
  const [was, now] = [plainly(old.portion), plainly(portion)];
  if (!item.quickAdd)
    return [
      ...found,
      ...(was?.version === now!.version ? [] : ["it is another food or version"]),
      ...says("barcode", was?.product ?? null, now!.product ?? null),
      ...says("amount", was?.amount, now!.amount),
      ...(stableJson(was?.changes ?? []) === stableJson(now!.changes ?? []) ? [] : ["its `changes` are others"]),
    ];
  const version = old.portion ? db.get("food_versions", old.portion.version) : undefined;
  const food = version && db.get("foods", version.foodId);
  if (food?.kind !== "quick_add") return [...found, "it is a food, not a quick add"];
  return [
    ...found,
    ...says("quickAdd.name", food.name, item.quickAdd.name),
    ...says("quickAdd.nutrients", version!.contents.nutrients, item.quickAdd.nutrients),
    ...says("amount", old.portion!.amount, { quantity: 1, unit: "serving" }),
    ...(old.portion!.changes ? ["it has `changes`"] : []),
  ];
}

/** `POST /food-entries`: every item as an entry of one meal, all or none. */
function log(db: Db, body: z.output<typeof M.FoodLogCreate>, now: string): Entry[] {
  const { day, minute, items } = body;
  checkPlace(db, body.placeId);
  const section = entrySection(db, minute, body.section);
  const changes: Change[] = [];
  const rows = items.map((item): Entry => {
    const old = item.id ? db.get("food_entries", item.id) : undefined;
    const portion = item.quickAdd ? undefined : portionOf(db, item, now, old?.portion);
    const food = portion && live(db, db.get("food_versions", portion.version)!.foodId);
    const asked = {
      id: item.id ?? M.newId(),
      day,
      minute,
      section,
      placeId: body.placeId === undefined ? (food?.placeId ?? null) : body.placeId,
      createdAt: now,
      updatedAt: now,
    };
    if (old) {
      const differs = differing(db, old, asked, item, portion);
      if (!differs.length) return old;
      throw new ApiError(409, `Entry ${old.id} is already logged and isn't this one: ${differs.join("; ")}. PATCH it, or log this one under another \`id\``, { differs });
    }
    if (food) comesBack(db, food, now);
    const quick = item.quickAdd && quickAdd(db, item.quickAdd, now);
    const row: Entry = { ...asked, portion: portion ?? quick!.portion };
    changes.push(...(quick?.changes ?? []), db.put("food_entries", row));
    return row;
  });
  db.commit(...changes);
  return rows;
}

/** The portion at another amount, what was measured in it growing along. */
function rescaled(reader: FoodReader, portion: Portion, amount: Portion["amount"]): Portion {
  reader.loadPortions([portion]);
  try {
    return checked(reader, reader.math.rescaled(portion, amount), portion);
  } catch (error) {
    if (!(error instanceof FoodError)) throw error;
    // Said better by what is wrong with the new amount alone, when something is.
    checked(reader, { ...portion, amount }, portion);
    throw new ApiError(422, `The amount can't change to ${amount.unit}, since what was measured in \`changes\` can't follow. Send \`changes\` too`);
  }
}

/** Whether a version is in more than one entry, or in a recipe or a favorite. */
const isShared = (db: Db, version: string) =>
  holding(db, [version]).size > 1 ||
  entriesEating(db, new Set([version])).length > 1 ||
  db.all("food_favorites").some(({ portion }) => portion && refs(portion).some((ref) => ref.version === version));

/** The portion an edit asks for, with the rows a quick add needs. */
function editedPortion(
  db: Db,
  current: Entry,
  { foodId, version, barcode, quickAdd: quick, amount, changes }: z.output<typeof M.FoodEntryPatch>,
  now: string,
): { portion?: Portion; changes: Change[] } {
  const row = current.portion && db.get("food_versions", current.portion.version);
  if (quick) {
    const food = row && db.get("foods", row.foodId);
    // Edited in place, unless something else is made with it or logs it too.
    if (food?.kind !== "quick_add" || isShared(db, row!.id)) return quickAdd(db, quick, now);
    return {
      changes: [
        db.patch("foods", food.id, { name: quick.name, updatedAt: now }),
        db.patch("food_versions", row!.id, { contents: { per: { quantity: 1, unit: "serving" }, nutrients: quick.nutrients }, updatedAt: now }),
      ],
      portion: { version: row!.id, amount: { quantity: 1, unit: "serving" } },
    };
  }
  if (foodId || version || barcode) {
    const portion = portionOf(db, { foodId, version, barcode, amount, changes }, now, current.portion);
    comesBack(db, live(db, db.get("food_versions", portion.version)!.foodId), now);
    return { portion, changes: [] };
  }
  if (!amount && !changes) return { changes: [] };
  if (!current.portion) throw new ApiError(422, "This entry has no portion. Say which food it is, too");
  if (!changes) return { portion: rescaled(foodReader(db), current.portion, amount!), changes: [] };
  return { portion: withChanges(db, { ...current.portion, ...(amount && { amount }) }, changes, now), changes: [] };
}

type Plans = RowOf<"nutrition_plans">[];

/** A day as the Dashboard reads it (`NutritionLogDay`), with the target of the plan in force. */
function logSummary(
  day: string,
  { entryCount, totals: sum, unresolved }: DaySum,
  row: RowOf<"nutrition_days"> | undefined,
  plans: Plans,
) {
  // A day none of whose entries can be added up says nothing about what was eaten.
  const known = entryCount > unresolved.length;
  const status = row?.status ?? "none";
  const override = (row?.override as Nutrients | null | undefined) ?? null;
  const placed = planOn(plans, day);
  return {
    day,
    status,
    override,
    entryCount,
    totals: sum,
    consumed: override ? { ...sum, ...override } : sum,
    countedKcal: countedKcal(known ? (sum.k ?? 0) : null, status, override),
    planId: placed?.plan.id ?? null,
    target: placed?.target ?? null,
    unresolved,
  };
}

/** The same, rounded, and with what counts as eaten only where that isn't what was logged. */
const shownDay = ({ consumed, totals: sum, countedKcal: kcal, ...day }: ReturnType<typeof logSummary>) => ({
  ...day,
  totals: allShown(sum),
  ...(day.override && { consumed: allShown(consumed) }),
  countedKcal: kcal === null ? null : shown(kcal),
});

const summed = (entries: EntryView[]): DaySum => ({ entryCount: entries.length, ...totals(entries) });
const byDay = (db: Db, rows: Entry[]) =>
  new Map([...Map.groupBy(readEntries(db, rows), (entry) => entry.day)].map(([day, entries]) => [day, summed(entries)]));

/** Every day in the range with entries or a day row, oldest first. */
export const logDays = (db: Db, range: { from: string; to?: string }) =>
  summaries(db, byDay(db, db.all("food_entries", ...where(dayRange("day", range)))), range);

/** The words are what the index matches. */
export const ON_DAYS = "day IN (SELECT value FROM json_each(?))";
/**
 * Every day of the whole log, with only its energy and protein: what expenditure is worked out from. A day is added up
 * again only once something it holds has changed, so this doesn't read every entry each time.
 */
export function wholeLog(db: Db, plans?: Plans) {
  const kept = keptDays(db);
  const stale = Object.entries(kept ?? {}).flatMap(([day, sum]) => (sum ? [] : [day]));
  if (!kept || stale.length) {
    const fresh = byDay(db, kept ? db.all("food_entries", ON_DAYS, [JSON.stringify(stale)]) : db.all("food_entries"));
    const small = [...fresh].map(([day, { totals: { k, p }, ...sum }]) => [day, { ...sum, totals: { ...(k !== undefined && { k }), ...(p !== undefined && { p }) } }]);
    const known = Object.entries(kept ?? {}).filter(([, sum]) => sum);
    keepDays(db, Object.fromEntries([...known, ...small]));
  }
  return summaries(db, new Map(Object.entries(keptDays(db)!) as [string, DaySum][]), {}, plans);
}

function summaries(db: Db, entries: Map<string, DaySum>, range: { from?: string; to?: string }, plans = db.all("nutrition_plans")) {
  const rows = new Map(
    list(db, "nutrition_days", dayRange("id", range), "id").map((row) => [row.id, row]),
  );
  const none: DaySum = { entryCount: 0, totals: {}, unresolved: [] };
  return [...new Set([...entries.keys(), ...rows.keys()])]
    .toSorted()
    .map((day) => logSummary(day, entries.get(day) ?? none, rows.get(day), plans));
}

const favoriteViews = (db: Db, rows: RowOf<"food_favorites">[]) => {
  const reader = foodReader(db);
  reader.loadNow(rows.map((row) => row.portion));
  return rows.map(({ id, createdAt, portion }) => {
    const { portion: now, error } = portion ? reader.now(portion) : { portion, error: undefined };
    return { id, ...shownAmounts(eaten(reader, now)), ...(error !== undefined && { amounts: null, error }), createdAt };
  });
};

export const nutritionRoutes: Route[] = [
  route({
    method: "GET",
    path: "/food-log/{day}",
    tag: "Food log",
    summary: "A day of the food log: its entries, totals, and what the owner said about it",
    response: M.FoodLogDay,
    run({ db, params }) {
      const day = dayParam(params);
      const entries = readEntries(db, db.all("food_entries", "day = ? ORDER BY minute, created_at, id", [day]));
      const { entryCount: _, ...summary } = shownDay(logSummary(day, summed(entries), db.get("nutrition_days", day), db.all("nutrition_plans")));
      return { ...summary, entries: entries.map(shownAmounts) };
    },
  }),
  route({
    method: "GET",
    path: "/food-log",
    tag: "Food log",
    summary: "Each day of a range with its totals, status, and target, without the entries",
    description:
      "One call for intake against targets over weeks or months. A day missing from the list has no entries and no day row: nothing was logged.",
    query: days.extend({ from: M.day.meta({ description: "The first day, inclusive." }) }),
    response: z.array(M.FoodLogSummary),
    run: ({ db, query }) => logDays(db, query).map(shownDay),
  }),
  route({
    method: "GET",
    path: "/food-entries",
    tag: "Food log",
    summary: "List logged foods, oldest first",
    query: days.extend({
      foodId: M.foodRef.optional().meta({
        description: "Only entries of this food, in any version of it, or that added it to another. Foods made with it don't count.",
      }),
      placeId: M.ref.optional().meta({ description: "Only entries eaten at this place." }),
      ...page,
    }),
    response: z.object({
      more: z.boolean().meta({ description: "Whether there are more after these: ask again with a higher `offset`, or a later `from`." }),
      items: z.array(M.FoodEntry),
    }),
    run({ db, query }) {
      const conditions = dayRange("day", query);
      if (query.placeId) conditions.push(["place_id = ?", query.placeId]);
      if (query.foodId) {
        // A plain food nobody used has no row, and no entry either.
        const id = PLAIN.has(query.foodId) && !db.get("foods", query.foodId) ? query.foodId : live(db, query.foodId).id;
        const ids = entriesEating(db, new Set(versionsOf(db, [id]).map((row) => row.id))).map((row) => row.id);
        conditions.push(["id IN (SELECT value FROM json_each(?))", JSON.stringify(ids)]);
      }
      const [sql, params] = where(conditions);
      const rows = db.all("food_entries", `${sql ?? "1"} ORDER BY day, minute, created_at, id LIMIT ? OFFSET ?`, [...params, query.limit + 1, query.offset]);
      return { more: rows.length > query.limit, items: entryViews(db, rows.slice(0, query.limit)) };
    },
  }),
  route({
    method: "GET",
    path: "/food-entries/{id}",
    tag: "Food log",
    summary: "Get a logged food",
    response: M.FoodEntry,
    run: ({ db, params }) => entryViews(db, [db.find("food_entries", params.id!, "food entry")])[0],
  }),
  route({
    method: "POST",
    path: "/food-entries",
    tag: "Food log",
    summary: "Log what was eaten: one or more foods at one time",
    description:
      "Name each food by `foodId`, `version`, or `barcode` with an `amount` in any unit it takes, or type its numbers as a `quickAdd`. `changes` says what was different: `{ \"id\": \"dressing\", \"part\": 0 }` left it out, and `{ \"foodId\", \"amount\" }` added a food. `lastPortion` of a food is an item that logs it as it was last eaten. All items are logged or none.",
    body: M.FoodLogCreate,
    response: M.FoodLogged,
    atomic: true,
    run({ db, body, now }) {
      const entries = entryViews(db, log(db, body, now));
      return { change: db.change(), entries };
    },
  }),
  route({
    method: "PATCH",
    path: "/food-entries/{id}",
    tag: "Food log",
    summary: "Move a logged food, or change its amount, what was different, or which food it was",
    body: M.FoodEntryPatch,
    response: M.FoodEntryEdited,
    atomic: true,
    run({ db, params, body, now }) {
      const current = db.find("food_entries", params.id!, "food entry");
      const { day, minute, section, placeId } = body;
      checkPlace(db, placeId);
      const moved = section !== undefined || (minute !== undefined && minute !== current.minute);
      const { portion, changes } = editedPortion(db, current, body, now);
      db.commit(
        ...changes,
        db.patch("food_entries", current.id, {
          ...(day && { day }),
          ...(minute !== undefined && { minute }),
          ...(moved && { section: entrySection(db, minute ?? current.minute, section) }),
          ...(placeId !== undefined && { placeId }),
          ...(portion && { portion }),
          updatedAt: now,
        }),
      );
      return { change: db.change(), entry: entryViews(db, [db.find("food_entries", current.id, "food entry")])[0] };
    },
  }),
  route({
    method: "DELETE",
    path: "/food-entries/{id}",
    tag: "Food log",
    summary: "Delete a logged food",
    description: "`POST /food-changes/{id}/undo` brings it back.",
    response: M.FoodDeleted,
    run({ db, params }) {
      const id = db.find("food_entries", params.id!, "food entry").id;
      db.commit(db.delete("food_entries", id));
      return { deleted: id, change: db.change() };
    },
  }),

  route({
    method: "GET",
    path: "/nutrition-days",
    tag: "Food log",
    summary: "List the days the owner marked fasted or partial, or whose totals they set",
    query: days,
    response: z.array(M.NutritionDay),
    run: ({ db, query }) => list(db, "nutrition_days", dayRange("id", query), "id"),
  }),
  route({
    method: "PUT",
    path: "/nutrition-days/{day}",
    tag: "Food log",
    summary: "Mark a day fasted or partial, or set the totals that replace its log's",
    description:
      "MacroFactor's Nutrition Data Manager. A partial day is skipped by the expenditure algorithm; an empty fasted day counts as zero. An `override` counts in place of the entries.",
    body: M.NutritionDayPut,
    response: M.NutritionDay,
    run({ db, params, body }) {
      const row: RowOf<"nutrition_days"> = { id: dayParam(params), ...body };
      db.commit(db.put("nutrition_days", row));
      return row;
    },
  }),
  route({
    method: "DELETE",
    path: "/nutrition-days/{day}",
    tag: "Food log",
    summary: "Make a day a plain logged day again",
    response: M.Deleted,
    run({ db, params }) {
      const id = db.find("nutrition_days", dayParam(params), "nutrition day").id;
      db.commit(db.delete("nutrition_days", id));
      return { deleted: id };
    },
  }),

  route({
    method: "GET",
    path: "/food-favorites",
    tag: "Foods",
    summary: "List favorites, oldest first",
    response: z.array(M.FoodFavorite),
    run: ({ db }) => favoriteViews(db, db.all("food_favorites", "1 ORDER BY created_at, id")),
  }),
  route({
    method: "POST",
    path: "/food-favorites",
    tag: "Foods",
    summary: "Save a food at an amount as a favorite",
    description: `The same food at the same amount answers the favorite there is. At ${FAVORITES} favorites, saving another deletes the oldest, as the app does.`,
    body: M.FoodFavoriteCreate,
    response: M.FoodFavoriteSaved,
    atomic: true,
    run({ db, body, now }) {
      const { id, reason: _, ...input } = body;
      const portion = portionOf(db, input, now);
      const existing = db.all("food_favorites", "1 ORDER BY created_at, id");
      const views = favoriteViews(db, existing);
      const food = foodReader(db);
      food.load([portion.version]);
      const same = views.find(
        (one) =>
          one.food?.id === food.foodOf(portion.version)?.id &&
          stableJson({ ...one.portion, version: "" }) === stableJson({ ...portion, version: "" }),
      );
      if (same) return { change: db.change(), favorite: same };
      if (id && existing.some((row) => row.id === id)) throw new ApiError(409, `food_favorites ${id} already exists with something else in it`);
      const row = { id: id ?? M.newId(), portion, createdAt: now };
      const evicted = existing.slice(0, Math.max(0, existing.length - FAVORITES + 1));
      db.commit(...evicted.map((old) => db.delete("food_favorites", old.id)), db.put("food_favorites", row));
      return { change: db.change(), favorite: favoriteViews(db, [row])[0] };
    },
  }),
  route({
    method: "DELETE",
    path: "/food-favorites/{id}",
    tag: "Foods",
    summary: "Delete a favorite",
    response: M.FoodDeleted,
    run({ db, params }) {
      const id = db.find("food_favorites", params.id!, "favorite").id;
      db.commit(db.delete("food_favorites", id));
      return { deleted: id, change: db.change() };
    },
  }),

  route({
    method: "GET",
    path: "/nutrition-plans",
    tag: "Strategy",
    summary: "List nutrition plans, oldest first: goal history and check-in history",
    response: z.array(M.NutritionPlan),
    run: ({ db }) => db.all("nutrition_plans", "1 ORDER BY id"),
  }),
  route({
    method: "GET",
    path: "/nutrition-plans/on/{day}",
    tag: "Strategy",
    summary: "The plan in force on a day, with that day's target",
    description: "The latest plan that starts on or before the day.",
    response: z.object({ plan: M.NutritionPlan, target: M.DayTarget }),
    run({ db, params }) {
      const day = dayParam(params);
      const placed = planOn(db.all("nutrition_plans"), day);
      if (!placed) throw new ApiError(404, `No nutrition plan is in force on ${day}`);
      return placed;
    },
  }),
  route({
    method: "GET",
    path: "/nutrition-plans/{day}",
    tag: "Strategy",
    summary: "Get the plan that starts on a day",
    response: M.NutritionPlan,
    run: ({ db, params }) => db.find("nutrition_plans", dayParam(params), "plan"),
  }),
  route({
    method: "PUT",
    path: "/nutrition-plans/{day}",
    tag: "Strategy",
    summary: "Set the goal, program, and targets from a day on",
    description:
      "Replaces a plan that starts the same day. Past days keep the plan in force on them.",
    body: M.NutritionPlanPut,
    response: M.NutritionPlan,
    run({ db, params, body, now }) {
      const id = dayParam(params);
      const row: RowOf<"nutrition_plans"> = {
        id,
        ...body,
        createdAt: db.get("nutrition_plans", id)?.createdAt ?? now,
      };
      db.commit(db.put("nutrition_plans", row));
      return row;
    },
  }),
  route({
    method: "DELETE",
    path: "/nutrition-plans/{day}",
    tag: "Strategy",
    summary: "Delete the plan that starts on a day",
    response: M.Deleted,
    run({ db, params }) {
      const id = db.find("nutrition_plans", dayParam(params), "plan").id;
      db.commit(db.delete("nutrition_plans", id));
      return { deleted: id };
    },
  }),

  route({
    method: "GET",
    path: "/nutrient-goals",
    tag: "Strategy",
    summary: "List per-nutrient goals, oldest first",
    query: z.object({ nutrient: nutrientID.optional() }),
    response: z.array(M.NutrientGoal),
    run: ({ db, query }) =>
      list(
        db,
        "nutrient_goals",
        query.nutrient ? [["nutrient = ?", query.nutrient]] : [],
        "starts_on, nutrient",
      ),
  }),
  route({
    method: "PUT",
    path: "/nutrient-goals/{day}/{nutrient}",
    tag: "Strategy",
    summary: "Set a nutrient's floor, target, and ceiling from a day on",
    body: M.NutrientGoalPut,
    response: M.NutrientGoal,
    run({ db, params, body }) {
      const startsOn = dayParam(params);
      const nutrient = nutrientID.parse(params.nutrient);
      const bounds = body.mode === "custom" ? body : { floor: null, target: null, ceiling: null };
      const row: RowOf<"nutrient_goals"> = {
        id: `${startsOn}/${nutrient}`,
        nutrient,
        startsOn,
        ...bounds,
        mode: body.mode,
      };
      db.commit(db.put("nutrient_goals", row));
      return row;
    },
  }),
  route({
    method: "DELETE",
    path: "/nutrient-goals/{day}/{nutrient}",
    tag: "Strategy",
    summary: "Delete a per-nutrient goal",
    response: M.Deleted,
    run({ db, params }) {
      const id = db.find(
        "nutrient_goals",
        `${dayParam(params)}/${params.nutrient}`,
        "nutrient goal",
      ).id;
      db.commit(db.delete("nutrient_goals", id));
      return { deleted: id };
    },
  }),
];
