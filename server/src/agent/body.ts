import { z } from "zod";
import { BODY_METRIC_KINDS } from "../../../shared/db/schema";
import { ApiError } from "../http";
import { buildStrainGraph } from "../whoop/strain-graph";
import type { RowOf } from "./db";
import { addDays, dayIn } from "./engine";
import * as M from "./models";
import {
  dayParam,
  dayRange,
  days,
  fresh,
  limit,
  offset,
  page,
  paged,
  pagedList,
  route,
  type Condition,
  type Route,
} from "./route";

const READ_ONLY =
  'Rows with `source: "healthkit"` are read-only: a PATCH, PUT, or DELETE of one answers 409. Change the reading in the Health app and the phone copies the change on its next open.';

/** Only Apple Health can change a reading it holds, and the phone would write Health's value back over an edit made here. */
function refuseHealthCopy(row: { id: string; source: string }) {
  if (row.source !== "healthkit") return;
  throw new ApiError(
    409,
    `${row.id} is copied from Apple Health, so it is read-only here. Change it in the Health app; the phone copies the change on its next open.`,
  );
}

function startedBetween(query: { from?: string; to?: string }) {
  const conditions: Condition[] = [];
  if (query.from) conditions.push(["started_at >= ?", query.from]);
  if (query.to) conditions.push(["started_at < ?", query.to]);
  return conditions;
}

const startedRange = z.object({
  from: M.instant.optional(),
  to: M.instant.optional(),
  limit: limit(100, 1000),
  offset,
});

export const bodyRoutes: Route[] = [
  route({
    method: "GET",
    path: "/health-symptoms",
    tag: "Apple Health",
    summary: "List symptom samples from Apple Health, newest first",
    query: startedRange,
    response: paged(M.HealthSymptom),
    run: ({ db, query }) =>
      pagedList(db, "health_symptoms", startedBetween(query), "started_at DESC, id", query),
  }),
  route({
    method: "GET",
    path: "/health-activities",
    tag: "Apple Health",
    summary: "List workouts other apps recorded, newest first",
    query: startedRange,
    response: paged(M.HealthActivity),
    run: ({ db, query }) =>
      pagedList(db, "health_activities", startedBetween(query), "started_at DESC, id", query),
  }),
  route({
    method: "GET",
    path: "/health-sleeps",
    tag: "Apple Health",
    summary: "List sleeps, newest first",
    query: startedRange,
    response: paged(M.HealthSleep),
    run: ({ db, query }) =>
      pagedList(db, "health_sleeps", startedBetween(query), "started_at DESC, id", query),
  }),
  route({
    method: "GET",
    path: "/health-glucose",
    tag: "Apple Health",
    summary: "List daily blood glucose series mirrored from Apple Health, newest first",
    query: days.extend(page),
    response: paged(M.HealthGlucoseDay),
    run: ({ db, query }) =>
      pagedList(db, "health_glucose_days", dayRange("id", query), "id DESC", query),
  }),
  route({
    method: "GET",
    path: "/whoop-days",
    tag: "WHOOP",
    summary: "List WHOOP daily cycle telemetry (strain, recovery, sleep, stress, 1-min HR), newest first",
    query: days.extend(page),
    response: paged(M.WhoopDay),
    run: ({ db, query }) => pagedList(db, "whoop_days", dayRange("id", query), "id DESC", query),
  }),
  route({
    method: "GET",
    path: "/whoop-activities",
    tag: "WHOOP",
    summary: "List WHOOP workout activities with 6-second heart rate streams, newest first",
    query: startedRange,
    response: paged(M.WhoopActivity),
    run: ({ db, query }) =>
      pagedList(db, "whoop_activities", startedBetween(query), "started_at DESC, id", query),
  }),
  route({
    method: "GET",
    path: "/whoop-strain-graph",
    tag: "WHOOP",
    summary:
      "Get cached WHOOP strain graph data (per-day strain, raw day_strain, targets/contributors, workouts, and continuous heart rate)",
    query: days.extend({
      days: z.coerce.number().int().min(1).max(90).default(7),
      step: z.coerce
        .number()
        .int()
        .refine((v): v is 6 | 60 | 600 => v === 6 || v === 60 || v === 600, "step must be 6, 60, or 600")
        .default(60),
      tz: M.timeZone,
    }),
    response: M.WhoopStrainGraph,
    run({ db, query, now }) {
      const today = dayIn(now, query.tz);
      const to = query.to ?? today;
      const from = query.from ?? addDays(to, -(query.days - 1));
      if (from > to) {
        throw new ApiError(400, "`from` must be on or before `to`");
      }
      const spanDays =
        Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86_400_000) +
        1;
      const maxSpan = query.step === 6 ? 14 : 90;
      if (spanDays > maxSpan) {
        throw new ApiError(
          400,
          `Requested range (${spanDays} days) exceeds the ${maxSpan}-day maximum for step=${query.step}`,
        );
      }
      return buildStrainGraph(db, {
        from,
        to,
        stepSeconds: query.step as 6 | 60 | 600,
        nowMs: Date.parse(now),
      });
    },
  }),
  route({
    method: "GET",
    path: "/body-weights",
    tag: "Body weight",
    summary: "List body weights, newest first",
    description:
      "Every weigh-in: the ones logged in the app or here (`manual`) and the phone's copies of Apple Health's (`healthkit`). A Health sample that is the same reading as a manual weigh-in is not copied. " +
      READ_ONLY,
    query: z.object({
      from: M.instant.optional(),
      to: M.instant.optional(),
      limit: limit(100, 1000),
      offset,
    }),
    response: paged(M.BodyWeight),
    run({ db, query }) {
      const conditions: Condition[] = [];
      if (query.from) conditions.push(["measured_at >= ?", query.from]);
      if (query.to) conditions.push(["measured_at < ?", query.to]);
      return pagedList(db, "body_weights", conditions, "measured_at DESC, id", query);
    },
  }),
  route({
    method: "GET",
    path: "/body-weights/{id}",
    tag: "Body weight",
    summary: "Get a logged body weight",
    response: M.BodyWeight,
    run: ({ db, params }) => db.find("body_weights", params.id!, "body weight"),
  }),
  route({
    method: "POST",
    path: "/body-weights",
    tag: "Body weight",
    summary: "Log a body weight",
    body: M.BodyWeightCreate,
    response: M.BodyWeight,
    run({ db, body }) {
      const row: RowOf<"body_weights"> = {
        ...body,
        id: fresh(db, "body_weights", body.id),
        source: "manual",
      };
      db.commit(db.put("body_weights", row));
      return row;
    },
  }),
  route({
    method: "PATCH",
    path: "/body-weights/{id}",
    tag: "Body weight",
    summary: "Edit a logged body weight",
    description: READ_ONLY,
    body: M.BodyWeightPatch,
    response: M.BodyWeight,
    run({ db, params, body }) {
      refuseHealthCopy(db.find("body_weights", params.id!, "body weight"));
      db.commit(db.patch("body_weights", params.id!, body));
      return db.find("body_weights", params.id!, "body weight");
    },
  }),
  route({
    method: "DELETE",
    path: "/body-weights/{id}",
    tag: "Body weight",
    summary: "Delete a logged body weight",
    description: READ_ONLY,
    response: M.Deleted,
    run({ db, params }) {
      refuseHealthCopy(db.find("body_weights", params.id!, "body weight"));
      db.commit(db.delete("body_weights", params.id!));
      return { deleted: params.id! };
    },
  }),
  route({
    method: "GET",
    path: "/body-metrics",
    tag: "Body weight",
    summary:
      "List visual body fat, tape measurements, and daily steps, flights climbed, and walking distance, oldest first",
    description:
      "Steps, flights climbed, and walking distance are Apple Health's daily totals, copied by the phone (`healthkit`); a `manual` step count stays on a day Health has none. " +
      READ_ONLY,
    query: days.extend({ kind: z.enum(BODY_METRIC_KINDS).optional(), ...page }),
    response: paged(M.BodyMetric),
    run({ db, query }) {
      const conditions = dayRange("day", query);
      if (query.kind) conditions.push(["kind = ?", query.kind]);
      return pagedList(db, "body_metrics", conditions, "day, kind", query);
    },
  }),
  route({
    method: "PUT",
    path: "/body-metrics/{day}/{kind}",
    tag: "Body weight",
    summary: "Set a day's value of a body metric",
    description:
      "Centimeters for tape measurements, a percent for `visual_body_fat`, a count for `steps` and `flights_climbed`, meters for `walking_distance`. The row is `manual`; the phone replaces it with Apple Health's total once Health has one for the day. " +
      READ_ONLY,
    body: M.BodyMetricPut,
    response: M.BodyMetric,
    run({ db, params, body, now }) {
      const day = dayParam(params);
      const kind = z.enum(BODY_METRIC_KINDS).parse(params.kind);
      const stored = db.get("body_metrics", `${day}/${kind}`);
      if (stored) refuseHealthCopy(stored);
      const row: RowOf<"body_metrics"> = {
        id: `${day}/${kind}`,
        day,
        kind,
        value: body.value,
        source: "manual",
        updatedAt: now,
      };
      db.commit(db.put("body_metrics", row));
      return row;
    },
  }),
  route({
    method: "DELETE",
    path: "/body-metrics/{day}/{kind}",
    tag: "Body weight",
    summary: "Clear a day's value of a body metric",
    description: READ_ONLY,
    response: M.Deleted,
    run({ db, params }) {
      const stored = db.find("body_metrics", `${dayParam(params)}/${params.kind}`, "body metric");
      refuseHealthCopy(stored);
      const id = stored.id;
      db.commit(db.delete("body_metrics", id));
      return { deleted: id };
    },
  }),
];
