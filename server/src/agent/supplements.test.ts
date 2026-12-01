import { describe, expect, test } from "bun:test";
import { testServer } from "../testing";

const { ok, call, phone, phoneWrites } = testServer();

const RETA = "61e84f63-b0f7-878e-87b8-a940280da8a5";
/** The owner's Retatrutide as the phone stored it before schedules: three Monday regimens, the last one stopped. */
const stored = [
  { count: 0.5, end: "2026-05-10", start: "2026-05-04", timing: "morning", weekdays: [1] },
  { count: 0.75, end: "2026-09-25", start: "2026-05-11", timing: "morning", weekdays: [1] },
  {
    count: 6,
    end: "2026-11-28",
    pauses: [{ end: "2026-11-25", start: "2026-11-23" }],
    start: "2026-11-16",
    timing: "evening",
    weekdays: [1],
  },
];

describe("supplements agent API", () => {
  test("a plan from a day restarts a stopped supplement, splits a running one, changes one starting that day in place, and folds a later split, as the app does", async () => {
    await phoneWrites([
      {
        seq: 1,
        table: "supplements",
        id: RETA,
        op: "put",
        values: {
          name: "Retatrutide",
          serving: '{"quantity":1,"unit":"mg"}',
          regimens: JSON.stringify(stored),
          created_at: "2026-11-18T04:19:08.000Z",
          updated_at: "2026-11-18T04:19:08.000Z",
        },
      },
    ]);
    const weekly = { schedule: { kind: "weekdays", weekdays: [1] }, timing: "evening", count: 2.4 };
    const restarted = await ok("PUT", `/supplements/${RETA}/plan`, { from: "2026-11-30", ...weekly });
    expect(restarted.regimens).toEqual([
      ...stored,
      { start: "2026-11-30", count: 2.4, timing: "evening", weekdays: [1] },
    ]);

    await ok("PUT", `/supplements/${RETA}/plan`, { from: "2026-11-30", ...weekly, count: 2.5 });
    const split = await ok("PUT", `/supplements/${RETA}/plan`, {
      from: "2026-12-14",
      schedule: { kind: "every", days: 7 },
      count: 3,
    });
    expect(split.regimens.slice(3)).toEqual([
      { start: "2026-11-30", end: "2026-12-13", count: 2.5, timing: "evening", weekdays: [1] },
      { start: "2026-12-14", count: 3, weekdays: [], every: 7 },
    ]);
    const folded = await ok("PUT", `/supplements/${RETA}/plan`, { from: "2026-12-05", ...weekly });
    expect(folded.regimens.slice(3)).toEqual([
      { start: "2026-11-30", end: "2026-12-04", count: 2.5, timing: "evening", weekdays: [1] },
      { start: "2026-12-05", count: 2.4, timing: "evening", weekdays: [1] },
    ]);
    const [row] = await phone("supplements");
    expect(JSON.parse(row!.regimens as string)).toEqual(folded.regimens);
  });

  test("a day's dose is one row per supplement and day that a second write replaces and a delete clears", async () => {
    await ok("PUT", `/supplements/${RETA}/doses/2026-11-30`, { status: "planned", amount: 3 });
    const taken = await ok("PUT", `/supplements/${RETA}/doses/2026-11-30`, {
      status: "taken",
      amount: 2.4,
    });
    expect(taken).toMatchObject({ id: `${RETA}/2026-11-30`, day: "2026-11-30", amount: 2.4 });
    expect(await ok("GET", `/supplements/${RETA}/doses?from=2026-11-01`)).toEqual([taken]);
    expect((await phone("supplement_doses")).map((dose) => dose.status)).toEqual(["taken"]);
    await ok("DELETE", `/supplements/${RETA}/doses/2026-11-30`);
    expect(await phone("supplement_doses")).toEqual([]);
    expect(
      (await call("PUT", `/supplements/${RETA}/doses/2026-11-30`, { status: "taken", amount: 0 }))
        .status,
    ).toBe(400);
  });
});
