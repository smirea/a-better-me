import { z } from "zod";
import {
  SUPPLEMENT_DOSE_STATUSES,
  SUPPLEMENT_TIMINGS,
  supplementAlteration,
  supplementMember,
  supplementRegimen,
} from "../../../shared/db/schema";
import type { Db, RowOf } from "./db";
import { day, ref } from "./models";
import { dayParam, dayRange, days, list, route, type Route } from "./route";

type Regimen = z.output<typeof supplementRegimen>;
type Pause = NonNullable<Regimen["pauses"]>[number];

const Regimen = supplementRegimen.meta({
  id: "SupplementRegimen",
  description:
    "One stretch of the plan: `count` servings a dose from `start` through `end` (open without one). How often: every day (empty `weekdays`, no `every`, no `asNeeded`), on ISO `weekdays` (Monday 1), every `every` days counted from the last dose taken or skipped (from `start` when none is recent), or `asNeeded` (never due). `pauses` are days off, each through its `end`, open without one.",
});

const SupplementMember = supplementMember.meta({
  id: "SupplementMember",
  description: "One supplement inside a supplement group/stack, with its serving count.",
});
const SupplementAlteration = supplementAlteration.meta({
  id: "SupplementAlteration",
  description:
    "One member of a group supplement dose that was altered on a day: no `count` is removed, no `originalCount` is added.",
});

const Supplement = z
  .object({
    id: z.string(),
    name: z.string(),
    brand: z.string().nullable(),
    url: z.string().nullable(),
    serving: z.object({ quantity: z.number(), unit: z.string() }),
    components: z.array(
      z.object({ name: z.string(), amount: z.number().optional(), unit: z.string().optional() }),
    ),
    regimens: z.array(Regimen),
    note: z.string(),
    images: z.array(z.string()),
    tags: z.array(z.string()),
    members: z.array(SupplementMember),
    notify: z.boolean(),
    notifyMinute: z.int().min(0).max(1439).nullable(),
    createdAt: z.string(),
    updatedAt: z.string(),
  })
  .meta({
    id: "Supplement",
    description:
      "A pill, injection, or supplement group (`members` non-empty) from the owner's library: its label (`serving`, and `components` per serving) and `regimens`, the plan over time, oldest first. The last regimen without an `end`, or with one today or later, is the current plan. A dose is `count` servings, so `count` 2.4 of a 1 mg serving is 2.4 mg.",
  });

const Schedule = z
  .discriminatedUnion("kind", [
    z.object({ kind: z.literal("daily") }),
    z.object({ kind: z.literal("weekdays"), weekdays: z.array(z.int().min(1).max(7)).min(1) }),
    z.object({ kind: z.literal("every"), days: z.int().min(2) }),
    z.object({ kind: z.literal("asNeeded") }),
  ])
  .meta({ id: "SupplementSchedule", description: "How often: weekdays are ISO, Monday 1." });

const PlanPut = z
  .object({
    from: day.meta({ description: "The first day the plan covers." }),
    schedule: Schedule,
    timing: z.enum(SUPPLEMENT_TIMINGS).nullable().default(null),
    count: z.number().positive().meta({ description: "Servings a dose." }),
  })
  .meta({ id: "SupplementPlanPut" });

const Dose = z
  .object({
    id: z.string(),
    supplementId: z.string(),
    day,
    status: z.enum(SUPPLEMENT_DOSE_STATUSES),
    amount: z.number(),
    alterations: z.array(SupplementAlteration).nullable(),
    createdAt: z.string(),
    updatedAt: z.string(),
  })
  .meta({
    id: "SupplementDose",
    description:
      "What happened to a supplement on a day, keyed `<supplement id>/<day>`: `taken`, `skipped`, or `planned` (not taken yet, at a dose other than the plan's). `amount` is servings. `alterations` records per-member edits or removals for a group dose on this day. A day without one is whatever the plan says.",
  });
const DosePut = z
  .object({
    status: z.enum(SUPPLEMENT_DOSE_STATUSES),
    amount: z.number().positive(),
    alterations: z.array(SupplementAlteration).min(1).nullable().default(null),
  })
  .meta({ id: "SupplementDosePut" });

function addDays(value: string, n: number) {
  const date = new Date(`${value}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + n);
  return date.toISOString().slice(0, 10);
}

/** The regimen fields a plan sets, the way the app encodes `SupplementRegimen.Schedule`. */
function planFields(plan: z.output<typeof PlanPut>) {
  const { schedule } = plan;
  const weekdays =
    schedule.kind === "weekdays" ? [...new Set(schedule.weekdays)].toSorted((a, b) => a - b) : [];
  return {
    count: plan.count,
    ...(plan.timing && { timing: plan.timing }),
    weekdays: weekdays.length === 7 ? [] : weekdays,
    ...(schedule.kind === "every" && { every: schedule.days }),
    ...(schedule.kind === "asNeeded" && { asNeeded: true as const }),
  };
}

/** The regimen's dates, tags, and pauses with `fields` as its plan. */
function withPlan(
  { start, end, tags, pauses }: Regimen,
  fields: ReturnType<typeof planFields>,
): Regimen {
  return { start, ...(end && { end }), ...(tags && { tags }), ...(pauses && { pauses }), ...fields };
}

const samePlan = (left: Regimen, right: Regimen) =>
  left.count === right.count &&
  left.timing === right.timing &&
  left.every === right.every &&
  left.asNeeded === right.asNeeded &&
  left.weekdays.join() === right.weekdays.join();

/**
 * `Supplement.setPlan`: every regimen from `from` on becomes one with the plan. One running on `from` ends the day
 * before and the new one starts on `from` with its tags and the pauses still ahead; one still to start keeps its start;
 * a later split is folded in; a stopped supplement starts again on `from`.
 */
export function setPlan(regimens: Regimen[], fields: ReturnType<typeof planFields>, from: string) {
  const index = regimens.findIndex((regimen) => !regimen.end || regimen.end >= from);
  if (index < 0) return [...regimens, { start: from, ...fields }];
  const head = regimens[index]!;
  const ahead = regimens.slice(index);
  const next = withPlan(head, fields);
  if (ahead.length === 1 && samePlan(head, next)) return regimens;
  const start = head.start > from ? head.start : from;
  const pauses = ahead
    .flatMap((regimen) => regimen.pauses ?? [])
    .flatMap((pause): Pause[] =>
      !pause.end || pause.end >= start
        ? [{ start: pause.start > start ? pause.start : start, ...(pause.end && { end: pause.end }) }]
        : [],
    );
  const folded = withPlan(
    { ...head, start, end: ahead.at(-1)!.end, pauses: pauses.length ? pauses : undefined },
    fields,
  );
  if (head.start >= from) return [...regimens.slice(0, index), folded];
  const yesterday = addDays(from, -1);
  const behind = (head.pauses ?? []).flatMap((pause): Pause[] =>
    pause.start <= yesterday
      ? [{ start: pause.start, end: !pause.end || pause.end > yesterday ? yesterday : pause.end }]
      : [],
  );
  return [
    ...regimens.slice(0, index),
    { ...withoutPauses(head), end: yesterday, ...(behind.length && { pauses: behind }) },
    folded,
  ];
}

function withoutPauses({ pauses: _pauses, ...regimen }: Regimen): Regimen {
  return regimen;
}

const find = (db: Db, params: Record<string, string>) =>
  db.find("supplements", ref.parse(params.id), "supplement");

export const supplementRoutes: Route[] = [
  route({
    method: "GET",
    path: "/supplements",
    tag: "Supplements",
    summary: "List the supplement library by name",
    response: z.array(Supplement),
    run: ({ db }) => list(db, "supplements", [], "name COLLATE NOCASE"),
  }),
  route({
    method: "GET",
    path: "/supplements/{id}",
    tag: "Supplements",
    summary: "Get one supplement with its plan history",
    response: Supplement,
    run: ({ db, params }) => find(db, params),
  }),
  route({
    method: "PUT",
    path: "/supplements/{id}/plan",
    tag: "Supplements",
    summary: "Set how often, when, and how much from a day on",
    description:
      "As the app's From Now On: a regimen starting on or after `from` changes in place; one already running ends the day before `from` and a new one starts on it, keeping the old dose in the history; a stopped supplement starts again on `from`.",
    body: PlanPut,
    response: Supplement,
    run({ db, params, body, now }) {
      const row = find(db, params);
      const regimens = setPlan(row.regimens as Regimen[], planFields(body), body.from);
      const updated: RowOf<"supplements"> = { ...row, regimens, updatedAt: now };
      db.commit(db.patch("supplements", row.id, { regimens, updatedAt: now }));
      return updated;
    },
  }),
  route({
    method: "GET",
    path: "/supplements/{id}/doses",
    tag: "Supplements",
    summary: "List a supplement's logged doses, oldest first",
    query: days,
    response: z.array(Dose),
    run({ db, params, query }) {
      const row = find(db, params);
      return list(
        db,
        "supplement_doses",
        [["supplement_id = ?", row.id], ...dayRange("day", query)],
        "day",
      );
    },
  }),
  route({
    method: "PUT",
    path: "/supplements/{id}/doses/{day}",
    tag: "Supplements",
    summary: "Mark a day's dose taken, skipped, or planned at another amount",
    description:
      "Only that day changes; the plan stays. `amount` is servings, kept as written so a later plan change never rewrites it.",
    body: DosePut,
    response: Dose,
    run({ db, params, body, now }) {
      const supplement = find(db, params);
      const date = dayParam(params);
      const id = `${supplement.id}/${date}`;
      const existing = db.get("supplement_doses", id);
      const row: RowOf<"supplement_doses"> = {
        id,
        supplementId: supplement.id,
        day: date,
        ...body,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      };
      db.commit(db.put("supplement_doses", row));
      return row;
    },
  }),
  route({
    method: "DELETE",
    path: "/supplements/{id}/doses/{day}",
    tag: "Supplements",
    summary: "Clear a day's dose, leaving the day to the plan",
    response: z.object({ deleted: z.string() }),
    run({ db, params }) {
      const supplement = find(db, params);
      const id = db.find("supplement_doses", `${supplement.id}/${dayParam(params)}`, "dose").id;
      db.commit(db.delete("supplement_doses", id));
      return { deleted: id };
    },
  }),
];
