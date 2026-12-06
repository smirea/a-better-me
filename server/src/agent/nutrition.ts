import { z } from "zod";
import { nutrientID, SETTINGS_ID } from "../../../shared/db/schema";
import { ApiError } from "../http";
import type { Db, RowOf } from "./db";
import * as M from "./models";
import { countedKcal, planOn } from "./engine";
import {
  dayRange,
  days,
  fresh,
  list,
  page,
  paged,
  pagedList,
  route,
  dayParam,
  type Condition,
  type Route,
} from "./route";

type Amounts = Record<string, number>;
type Snapshot = z.output<typeof M.FoodSnapshot>;
type Serving = z.output<typeof M.Serving>;
type Nutrition = z.output<typeof M.FoodNutrition>;
type Portion = { food?: Snapshot; foodId?: string; recipeId?: string; serving?: Serving };

/** The app's cap, `FoodFavorite.limit`. */
const FAVORITES = 50;

/** `Serving.servings`: the base servings eaten, the one factor every amount scales by. */
const servings = (serving: Serving) =>
  (serving.measure.servings * serving.quantity) / serving.measure.quantity;
const scaled = (amounts: Amounts, factor: number) =>
  Object.fromEntries(Object.entries(amounts).map(([key, value]) => [key, value * factor]));
/** `NutrientAmounts.sugarAlcoholTotal`: the total, else the single sugar alcohols listed summed. */
const sugarAlcohols = (amounts: Amounts) => {
  if (amounts.sa !== undefined) return amounts.sa;
  const listed = ["er", "xy", "ma", "so"].flatMap((id) => amounts[id] ?? []);
  return listed.length ? listed.reduce((sum, value) => sum + value, 0) : undefined;
};
/** `NutrientAmounts.amount(of: .netCarbs)`: carbs less fiber, sugar alcohols, and allulose. */
const netCarbs = (amounts: Amounts) => {
  if (amounts.nc !== undefined) return amounts.nc;
  if (amounts.c === undefined) return undefined;
  return Math.max(
    0,
    amounts.c - (amounts["291"] ?? 0) - (sugarAlcohols(amounts) ?? 0) - (amounts.au ?? 0),
  );
};

/** `NutrientAmounts +`: once either side reports net carbs, the sum carries them, the other side's derived. */
function add(left: Amounts, right: Amounts): Amounts {
  const sum = { ...left };
  for (const [key, value] of Object.entries(right)) sum[key] = (sum[key] ?? 0) + value;
  if (left.nc !== undefined || right.nc !== undefined)
    sum.nc = (netCarbs(left) ?? 0) + (netCarbs(right) ?? 0);
  if (sugarAlcohols(left) !== undefined || sugarAlcohols(right) !== undefined)
    sum.sa = (sugarAlcohols(left) ?? 0) + (sugarAlcohols(right) ?? 0);
  return sum;
}

const amounts = (food: Snapshot, serving: Serving) =>
  scaled(food.nutrition.nutrients, servings(serving));
const total = (portions: { food: Snapshot; serving: Serving }[]) =>
  portions.reduce<Amounts>((sum, eaten) => add(sum, amounts(eaten.food, eaten.serving)), {});

/** `Recipe.nutrition`: per serving of the yield, weighable when the cooked weight is known. */
function recipeNutrition(row: RowOf<"recipes">): Nutrition {
  const ingredients = row.ingredients as z.output<typeof M.RecipeIngredient>[];
  return {
    nutrients: scaled(total(ingredients), 1 / row.servings),
    ...(row.cookedGrams && { baseGrams: row.cookedGrams / row.servings }),
    measures: [{ name: "serving", quantity: 1, servings: 1 }],
  };
}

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

const recipe = (row: RowOf<"recipes">) => ({ ...row, nutrition: recipeNutrition(row) });
const entry = (row: RowOf<"food_entries">) => ({
  ...row,
  amounts: amounts(row.food as Snapshot, row.serving as Serving),
});

/** Snapshots leave out absent strings: the validators take a missing `brand`, not a null one. */
function snapshot(
  foodID: string,
  source: Snapshot["source"],
  name: string,
  nutrition: Nutrition,
  extra: object,
) {
  const optional = Object.entries(extra).filter(
    ([, value]) => value !== null && value !== undefined,
  );
  return { foodID, source, name, nutrition, ...Object.fromEntries(optional) } as Snapshot;
}

/** A portion input as stored: the given snapshot or one taken from a stored food or recipe, at its default serving. */
function portion(db: Db, input: Portion) {
  let food = input.food;
  if (input.foodId) {
    const row = db.find("foods", input.foodId, "food");
    food = snapshot(row.id, row.source, row.name, row.nutrition as Nutrition, {
      brand: row.brand,
      icon: row.icon,
    });
  }
  if (input.recipeId) {
    const row = db.find("recipes", input.recipeId, "recipe");
    food = snapshot(row.id, "recipe", row.name, recipeNutrition(row), { icon: row.icon });
  }
  const [first] = food!.nutrition.measures;
  return { food: food!, serving: input.serving ?? { measure: first!, quantity: first!.quantity } };
}

/** A recipe ingredient input as stored, its section ids kept. */
function storedIngredient(
  db: Db,
  { id, section, group, ...input }: Portion & { id: string; section?: string; group?: string },
) {
  return { id, ...portion(db, input), ...(section && { section }), ...(group && { group }) };
}

const FOOD_IDS: Record<RowOf<"foods">["source"], [RegExp, string]> = {
  custom: [/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/, "a UUID"],
  usda: [/^usda-\d+$/, "`usda-<fdcId>`"],
  open_food_facts: [/^off-\S+$/, "`off-<barcode>`"],
};

type Plans = RowOf<"nutrition_plans">[];

/** A day as the Dashboard reads it (`NutritionLogDay`), with the target of the plan in force. */
function logSummary(
  day: string,
  entries: ReturnType<typeof entry>[],
  row: RowOf<"nutrition_days"> | undefined,
  plans: Plans,
) {
  const totals = total(entries as { food: Snapshot; serving: Serving }[]);
  const status = row?.status ?? "none";
  const override = (row?.override as Amounts | null | undefined) ?? null;
  const placed = planOn(plans, day);
  return {
    day,
    status,
    override,
    entryCount: entries.length,
    totals,
    consumed: override ? { ...totals, ...override } : totals,
    countedKcal: countedKcal(entries.length ? (totals.k ?? 0) : null, status, override),
    planId: placed?.plan.id ?? null,
    target: placed?.target ?? null,
  };
}

/** Every day in the range with entries or a day row, oldest first. */
export function logDays(
  db: Db,
  range: { from?: string; to?: string },
  preloaded?: { plans?: Plans },
) {
  const entries = Map.groupBy(
    list(db, "food_entries", dayRange("day", range), "day").map(entry),
    (e) => e.day,
  );
  const rows = new Map(
    list(db, "nutrition_days", dayRange("id", range), "id").map((row) => [row.id, row]),
  );
  const plans = preloaded?.plans ?? db.all("nutrition_plans");
  return [...new Set([...entries.keys(), ...rows.keys()])]
    .toSorted()
    .map((day) => logSummary(day, entries.get(day) ?? [], rows.get(day), plans));
}

export const nutritionRoutes: Route[] = [
  route({
    method: "GET",
    path: "/foods",
    tag: "Foods",
    summary: "List the owner's custom foods and the cached USDA and Open Food Facts foods",
    query: z.object({
      q: z
        .string()
        .optional()
        .meta({ description: "Matches the name or brand, case-insensitively." }),
      source: z.enum(["custom", "usda", "open_food_facts"]).optional(),
      archived: z.stringbool().optional(),
      ...page,
    }),
    response: paged(M.Food),
    run({ db, query }) {
      const conditions: Condition[] = [];
      if (query.q)
        conditions.push([
          "(instr(lower(name), ?) > 0 OR instr(lower(brand), ?) > 0)",
          ...Array(2).fill(query.q.toLowerCase()),
        ]);
      if (query.source) conditions.push(["source = ?", query.source]);
      if (query.archived !== undefined) conditions.push(["archived = ?", query.archived ? 1 : 0]);
      return pagedList(db, "foods", conditions, "name, id", query);
    },
  }),
  route({
    method: "GET",
    path: "/foods/{id}",
    tag: "Foods",
    summary: "Get a food",
    response: M.Food,
    run: ({ db, params }) => db.find("foods", params.id!, "food"),
  }),
  route({
    method: "POST",
    path: "/foods",
    tag: "Foods",
    summary: "Create a custom food, or cache a USDA or Open Food Facts one",
    description: "Logging it is a separate POST /food-entries with `foodId`.",
    body: M.FoodCreate,
    response: M.Food,
    run({ db, body, now }) {
      const [pattern, shape] = FOOD_IDS[body.source];
      if (body.id && !pattern.test(body.id))
        throw new ApiError(400, `A ${body.source} food's id is ${shape}`);
      if (!body.id && body.source !== "custom")
        throw new ApiError(400, `A ${body.source} food's id is ${shape}`);
      const row: RowOf<"foods"> = {
        ...body,
        image: null,
        id: fresh(db, "foods", body.id),
        createdAt: now,
        updatedAt: now,
      };
      db.commit(db.put("foods", row));
      return row;
    },
  }),
  route({
    method: "PATCH",
    path: "/foods/{id}",
    tag: "Foods",
    summary: "Edit or archive a food",
    description: "Entries, favorites, and recipe ingredients keep the snapshot they took.",
    body: M.FoodPatch,
    response: M.Food,
    run({ db, params, body, now }) {
      db.find("foods", params.id!, "food");
      db.commit(db.patch("foods", params.id!, { ...body, updatedAt: now }));
      return db.find("foods", params.id!, "food");
    },
  }),
  route({
    method: "DELETE",
    path: "/foods/{id}",
    tag: "Foods",
    summary: "Delete a food",
    description: "The log keeps every entry of it. Prefer archiving.",
    response: M.Deleted,
    run({ db, params }) {
      db.find("foods", params.id!, "food");
      db.commit(db.delete("foods", params.id!));
      return { deleted: params.id! };
    },
  }),

  route({
    method: "GET",
    path: "/recipes",
    tag: "Recipes",
    summary: "List recipes, with the nutrition each derives from its ingredients",
    query: z.object({ q: z.string().optional(), archived: z.stringbool().optional(), ...page }),
    response: paged(M.Recipe),
    run({ db, query }) {
      const conditions: Condition[] = [];
      if (query.q) conditions.push(["instr(lower(name), ?) > 0", query.q.toLowerCase()]);
      if (query.archived !== undefined) conditions.push(["archived = ?", query.archived ? 1 : 0]);
      return pagedList(db, "recipes", conditions, "name, id", query, recipe);
    },
  }),
  route({
    method: "GET",
    path: "/recipes/{id}",
    tag: "Recipes",
    summary: "Get a recipe",
    response: M.Recipe,
    run: ({ db, params }) => recipe(db.find("recipes", params.id!, "recipe")),
  }),
  route({
    method: "POST",
    path: "/recipes",
    tag: "Recipes",
    summary: "Create a recipe",
    description:
      "Each ingredient is a food snapshot at a serving, or a stored food or recipe by id.",
    body: M.RecipeCreate,
    response: M.Recipe,
    run({ db, body, now }) {
      const row: RowOf<"recipes"> = {
        ...body,
        id: fresh(db, "recipes", body.id),
        ingredients: body.ingredients.map((input) => storedIngredient(db, input)),
        createdAt: now,
        updatedAt: now,
      };
      db.commit(db.put("recipes", row));
      return recipe(row);
    },
  }),
  route({
    method: "PATCH",
    path: "/recipes/{id}",
    tag: "Recipes",
    summary: "Edit or archive a recipe",
    description:
      "`ingredients` and `steps` replace the whole list. Entries logged from it keep their snapshot.",
    body: M.RecipePatch,
    response: M.Recipe,
    run({ db, params, body, now }) {
      const id = db.find("recipes", params.id!, "recipe").id;
      const ingredients = body.ingredients?.map((input) => storedIngredient(db, input));
      db.commit(
        db.patch("recipes", id, { ...body, ...(ingredients && { ingredients }), updatedAt: now }),
      );
      return recipe(db.find("recipes", id, "recipe"));
    },
  }),
  route({
    method: "DELETE",
    path: "/recipes/{id}",
    tag: "Recipes",
    summary: "Delete a recipe",
    response: M.Deleted,
    run({ db, params }) {
      const id = db.find("recipes", params.id!, "recipe").id;
      db.commit(db.delete("recipes", id));
      return { deleted: id };
    },
  }),

  route({
    method: "GET",
    path: "/food-log/{day}",
    tag: "Food log",
    summary: "A day of the food log: its entries, totals, and what the owner said about it",
    response: M.FoodLogDay,
    run({ db, params }) {
      const day = dayParam(params);
      const entries = db
        .all("food_entries", "day = ? ORDER BY minute, created_at, id", [day])
        .map(entry);
      const { entryCount: _, ...summary } = logSummary(
        day,
        entries,
        db.get("nutrition_days", day),
        db.all("nutrition_plans"),
      );
      return { ...summary, entries };
    },
  }),
  route({
    method: "GET",
    path: "/food-log",
    tag: "Food log",
    summary: "Each day of a range with its totals, status, and target, without the entries",
    description:
      "One call for intake against targets over weeks or months. A day missing from the list has no entries and no day row: nothing was logged.",
    query: days,
    response: z.array(M.FoodLogSummary),
    run: ({ db, query }) => logDays(db, query),
  }),
  route({
    method: "GET",
    path: "/food-entries",
    tag: "Food log",
    summary: "List logged foods, oldest first",
    query: days.extend({
      foodId: M.foodRef.optional().meta({ description: "Only entries of this food or recipe." }),
      ...page,
    }),
    response: paged(M.FoodEntry),
    run({ db, query }) {
      const conditions = dayRange("day", query);
      if (query.foodId)
        conditions.push(["lower(json_extract(food, '$.foodID')) = ?", query.foodId]);
      return pagedList(db, "food_entries", conditions, "day, minute, created_at, id", query, entry);
    },
  }),
  route({
    method: "GET",
    path: "/food-entries/{id}",
    tag: "Food log",
    summary: "Get a logged food",
    response: M.FoodEntry,
    run: ({ db, params }) => entry(db.find("food_entries", params.id!, "food entry")),
  }),
  route({
    method: "POST",
    path: "/food-entries",
    tag: "Food log",
    summary: "Log a food",
    description:
      "Give the food as a snapshot (`food`), or a stored one by `foodId` or `recipeId`. A quick add is a snapshot with the source `quick_add` and one `serving` measure.",
    body: M.FoodEntryCreate,
    response: M.FoodEntry,
    run({ db, body, now }) {
      const { id, day, minute, section, ...input } = body;
      const row: RowOf<"food_entries"> = {
        id: fresh(db, "food_entries", id),
        day,
        minute,
        section: entrySection(db, minute, section),
        alterations: null,
        ...portion(db, input),
        createdAt: now,
        updatedAt: now,
      };
      db.commit(db.put("food_entries", row));
      return entry(row);
    },
  }),
  route({
    method: "PATCH",
    path: "/food-entries/{id}",
    tag: "Food log",
    summary: "Move a logged food, change its serving, or swap its food",
    body: M.FoodEntryPatch,
    response: M.FoodEntry,
    run({ db, params, body, now }) {
      const current = db.find("food_entries", params.id!, "food entry");
      const moved =
        body.section !== undefined || (body.minute !== undefined && body.minute !== current.minute);
      const section = moved
        ? { section: entrySection(db, body.minute ?? current.minute, body.section) }
        : {};
      // Alterations describe the recipe the entry was; another food leaves nothing for them to alter.
      const swapped = body.food ? { alterations: null } : {};
      db.commit(
        db.patch("food_entries", current.id, { ...body, ...section, ...swapped, updatedAt: now }),
      );
      return entry(db.find("food_entries", current.id, "food entry"));
    },
  }),
  route({
    method: "DELETE",
    path: "/food-entries/{id}",
    tag: "Food log",
    summary: "Delete a logged food",
    response: M.Deleted,
    run({ db, params }) {
      const id = db.find("food_entries", params.id!, "food entry").id;
      db.commit(db.delete("food_entries", id));
      return { deleted: id };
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
    run: ({ db }) => db.all("food_favorites", "1 ORDER BY created_at, id"),
  }),
  route({
    method: "GET",
    path: "/food-favorites/{id}",
    tag: "Foods",
    summary: "Get a favorite",
    response: M.FoodFavorite,
    run: ({ db, params }) => db.find("food_favorites", params.id!, "favorite"),
  }),
  route({
    method: "POST",
    path: "/food-favorites",
    tag: "Foods",
    summary: "Save a food at a serving as a favorite",
    description: `At ${FAVORITES} favorites, saving another deletes the oldest, as the app does.`,
    body: M.FoodFavoriteCreate,
    response: M.FoodFavorite,
    run({ db, body, now }) {
      const { id, ...input } = body;
      const row: RowOf<"food_favorites"> = {
        id: fresh(db, "food_favorites", id),
        ...portion(db, input),
        alterations: null,
        createdAt: now,
      };
      const existing = db.all("food_favorites", "1 ORDER BY created_at, id");
      const evicted = existing.slice(0, Math.max(0, existing.length - FAVORITES + 1));
      db.commit(
        ...evicted.map((old) => db.delete("food_favorites", old.id)),
        db.put("food_favorites", row),
      );
      return row;
    },
  }),
  route({
    method: "DELETE",
    path: "/food-favorites/{id}",
    tag: "Foods",
    summary: "Delete a favorite",
    response: M.Deleted,
    run({ db, params }) {
      const id = db.find("food_favorites", params.id!, "favorite").id;
      db.commit(db.delete("food_favorites", id));
      return { deleted: id };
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
