import { z } from "zod";
import { SETTINGS_ID } from "../../../shared/db/schema";
import { bodyRoutes } from "./body";
import type { Db } from "./db";
import { planOn } from "./engine";
import { exerciseRoutes } from "./exercises";
import { foodsRoutes } from "./foods";
import { gymRoutes } from "./gyms";
import { expenditureFor, insightRoutes } from "./insights";
import { muscleRoutes } from "./muscles";
import { foodNames } from "../food/lookup";
import { logDays, nutritionRoutes, wholeLog } from "./nutrition";
import { programDetail, programRoutes } from "./programs";
import * as M from "./models";
import { flag, route, type Route } from "./route";
import { settingsRoutes } from "./settings";
import { placeRoutes } from "./places";
import { supplementRoutes } from "./supplements";
import { workoutRoutes } from "./workouts";
import { foodRoutes } from "../food/routes";

/** The complete REST, OpenAPI and MCP operation registry. */
export const agentRoutes = (keys: { geminiApiKey: string | null }, guide: string): Route[] => [
  route({
    method: "GET",
    path: "/overview",
    tag: "Overview",
    summary:
      "Get today's nutrition, weight trend, active program, latest workout and record counts",
    query: z.object({
      tz: M.timeZone,
      includeGuide: flag
        .default(false)
        .meta({ description: "Include the domain guide, units, write rules and common tasks." }),
    }),
    response: M.Overview,
    run: ({ db, query, now }) => ({
      ...snapshot(db, query.tz, now),
      ...(query.includeGuide && { guide }),
    }),
  }),
  ...exerciseRoutes,
  ...workoutRoutes,
  ...programRoutes,
  ...muscleRoutes,
  ...gymRoutes,
  ...settingsRoutes,
  ...bodyRoutes,
  ...foodsRoutes(keys),
  ...nutritionRoutes,
  ...placeRoutes,
  ...supplementRoutes,
  ...insightRoutes,
  ...foodRoutes(keys),
];

function omit<T extends object, K extends keyof T>(value: T, key: K): Omit<T, K> {
  const copy = { ...value };
  delete copy[key];
  return copy;
}

/** What the authenticated root returns besides the docs: enough state that an agent knows where things stand. */
export function snapshot(db: Db, timeZone: string, now: string) {
  const active = db.all("programs", "active = 1 ORDER BY updated_at DESC LIMIT 1")[0];
  const defaultGym = db.all("gym_profiles", "is_default = 1 ORDER BY updated_at DESC LIMIT 1")[0];
  const inProgress = db.all("workout_sessions", "ended_at IS NULL LIMIT 1")[0];
  const last = db.all(
    "workout_sessions",
    "ended_at IS NOT NULL ORDER BY started_at DESC LIMIT 1",
  )[0];
  const count = (table: Parameters<Db["count"]>[0]) => db.count(table);
  const activeProgram = active ? omit(programDetail(db, active), "templates") : null;

  // Load shared nutrition/body inputs once per snapshot instead of scanning the same tables 3-5 times.
  const settingsRow = db.get("settings", SETTINGS_ID);
  const bodyWeights = db.all("body_weights");
  const plans = db.all("nutrition_plans");
  const logSummaries = wholeLog(db, plans);
  const foodEntriesCount = logSummaries.reduce((sum, day) => sum + day.entryCount, 0);
  const lastFoodLogDay = logSummaries.findLast((day) => day.entryCount > 0)?.day ?? null;
  let latestWeighInRow = bodyWeights[0];
  for (const row of bodyWeights) {
    if (latestWeighInRow && row.measuredAt > latestWeighInRow.measuredAt) latestWeighInRow = row;
  }

  const kinds = Object.groupBy(foodNames(db).filter((food) => !food.mergedInto && !food.archived), (food) => food.kind);

  const { today, trend, result } = expenditureFor(db, timeZone, now, {
    bodyWeights,
    logSummaries,
    plans,
    settingsRow,
  });
  const logToday = logDays(db, { from: today, to: today })[0];
  const placed = planOn(plans, today);

  return {
    weightUnit: settingsRow?.weightUnit ?? "lb",
    activeProgram,
    defaultGym: defaultGym ? { id: defaultGym.id, name: defaultGym.name } : null,
    inProgressSession: inProgress
      ? { id: inProgress.id, name: inProgress.name, startedAt: inProgress.startedAt }
      : null,
    lastSession: last
      ? { id: last.id, name: last.name, startedAt: last.startedAt, endedAt: last.endedAt }
      : null,
    counts: {
      templates: count("workout_templates"),
      sessions: count("workout_sessions"),
      programs: count("programs"),
      gyms: count("gym_profiles"),
      customExercises: count("custom_exercises"),
      bodyWeights: bodyWeights.length,
      plainFoods: kinds.plain?.length ?? 0,
      products: kinds.product?.length ?? 0,
      dishes: kinds.dish?.length ?? 0,
      recipes: kinds.recipe?.length ?? 0,
      foodEntries: foodEntriesCount,
      nutritionPlans: plans.length,
    },
    lastFoodLogDay,
    today,
    timeZone,
    latestWeighIn: latestWeighInRow
      ? { measuredAt: latestWeighInRow.measuredAt, weightKg: latestWeighInRow.weightKg }
      : null,
    trendWeightKg: trend.at(-1)?.trendKg ?? null,
    expenditure: result.strategy
      ? { kcal: result.days.at(-1)!.kcal, strategy: result.strategy }
      : null,
    nutritionToday: {
      planId: placed?.plan.id ?? null,
      target: placed?.target ?? null,
      consumed: logToday?.consumed ?? {},
      entryCount: logToday?.entryCount ?? 0,
      unresolved: logToday?.unresolved ?? [],
    },
  };
}
