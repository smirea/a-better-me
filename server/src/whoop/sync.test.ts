import { describe, expect, it } from "bun:test";
import { bunSqlite } from "sync-engine/bun-sqlite";
import { createSpace } from "sync-engine/core";
import { schema } from "../../../shared/db/schema";
import { openDb } from "../agent/db";
import { ABM_SERVER_MIGRATION } from "../db-migration";
import { decodeHr6sRuns, encodeHr6sRuns, resampleHrMs } from "./hr6s";
import { parseHomeKeyStats, parseStrainDeepDive, parseStressBff } from "./parse";
import { buildStrainGraph } from "./strain-graph";
import { FOREGROUND_THROTTLE_MS, validateWhoopApiPath, WhoopSyncer } from "./sync";

function makeJwt(expSeconds: number, userId = 11085029): string {
  const header = btoa(JSON.stringify({ alg: "none" }));
  const payload = btoa(
    JSON.stringify({
      exp: expSeconds,
      client_id: "37365lrcda1js3fapqfe2n40eh",
      "custom:user_id": String(userId),
    }),
  );
  return `${header}.${payload}.sig`;
}

function createTestSyncer(options: {
  fetchFn: typeof fetch;
  now: () => number;
  seedTokensJson?: string | null;
}) {
  const driver = bunSqlite(":memory:");
  const space = createSpace(driver, schema, { serverMigration: ABM_SERVER_MIGRATION });
  space.migrate();
  const published: number[] = [];
  const defaultSeed = JSON.stringify({
    accessToken: makeJwt(Math.floor((options.now() + 3600_000) / 1000)),
    refreshToken: "seed-refresh-token-1",
    clientId: "37365lrcda1js3fapqfe2n40eh",
    userId: 11085029,
    expiresAt: options.now() + 3600_000,
    savedAt: new Date(options.now()).toISOString(),
  });
  const syncer = new WhoopSyncer(
    space,
    driver,
    options.seedTokensJson === undefined ? defaultSeed : options.seedTokensJson,
    (head) => published.push(head),
    options.fetchFn,
    options.now,
  );
  return { syncer, space, driver, published };
}

describe("WHOOP 6s HR encoding and parsers", () => {
  it("losslessly round-trips 6-second heart rate runs across timestamp jitter and resamples cleanly", () => {
    const base = 1_797_638_400_920;
    const input = [
      { time: base, bpm: 72 },
      { time: base + 6_000, bpm: 74 },
      { time: base + 12_000, bpm: 76 },
      { time: base + 18_990, bpm: 80 }, // jittered gap starts a new run
      { time: base + 24_990, bpm: 82 },
      { time: base + 60_000, bpm: 90 },
    ];
    const runs = encodeHr6sRuns(input);
    expect(runs).toEqual([
      [base, 72, 74, 76],
      [base + 18_990, 80, 82],
      [base + 60_000, 90],
    ]);
    expect(decodeHr6sRuns(runs)).toEqual(input);
    expect(decodeHr6sRuns(runs, base + 10_000, base + 30_000)).toEqual([
      { time: base + 12_000, bpm: 76 },
      { time: base + 18_990, bpm: 80 },
      { time: base + 24_990, bpm: 82 },
    ]);
    const resampled60 = resampleHrMs(input, 60);
    expect(resampled60.length).toBe(2);
    expect(resampled60[0]!.bpm).toBe(Math.round((72 + 74 + 76 + 80 + 82) / 5));
    expect(resampled60[1]!.bpm).toBe(90);
  });

  it("reconstructs exact timestamps and 0..3 stress values from WHOOP stress-bff and filters to the cycle window", () => {
    const cycleStartMs = Date.parse("2026-12-20T05:08:14.770Z");
    const endMs = Date.parse("2026-12-21T05:14:26.310Z");
    const stressPayload = {
      typeform_url:
        "https://api.prod.whoop.com/url-mapping-service/v1/STRESS_FEEDBACK?stressScore=0.8&stressScoreTimestamp=2026-12-21T05%3A14%3A26.310Z",
      extended24_hour_graph: {
        graph: {
          plane: {
            bottom_xaxis: {
              labels: [
                { label: "11:08 PM", position: 0 },
                { label: "7:00 AM", position: 0.32620407566812804 },
                { label: "3:00 PM", position: 0.6581101361114485 },
              ],
            },
          },
          plots: [
            {
              type: "LINE_PLOT",
              plot: {
                segments: [
                  {
                    points: [
                      { position_x: 0.00081824, position_y: 0.654039 },
                      { position_x: 0.5, position_y: 0.333333 },
                      { position_x: 1, position_y: 0.256865 },
                    ],
                  },
                ],
              },
            },
          ],
        },
      },
    };
    const series = parseStressBff(stressPayload, {
      cycleStartMs,
      cycleEndMs: endMs,
      stepMinutes: 3,
    });
    expect(series.length).toBe(3);
    expect(Math.abs(series[0]![0] - Math.round((cycleStartMs + 71_000) / 1000))).toBeLessThan(5);
    expect(series[0]![1]).toBeCloseTo(1.96, 2);
    expect(series[1]![1]).toBeCloseTo(1.0, 2);
    expect(series[2]![0]).toBe(Math.round(endMs / 1000));
    expect(series[2]![1]).toBeCloseTo(0.77, 2);
  });

  it("reads the home screen's statistics in WHOOP's order, past its other tiles", () => {
    const tile = (trend_key: string, title: string, value: string, baseline: string, state: string) => ({
      type: "KEY_STATISTIC",
      content: { trend_key, title, current_value_display: value, thirty_day_value_display: baseline, state },
    });
    const home = {
      pillars: [
        { type: "STRAIN" },
        {
          sections: [
            { items: [{ type: "STRESS_MONITOR", content: { title: "STRESS" } }] },
            {
              items: [
                tile("RHR", "RESTING HEART RATE", "58", "60", "LOWER_POSITIVE"),
                tile("SLEEP_NEED_FROM_SLEEP_DEBT_POST", "SLEEP DEBT", "0:50", "0:30", "HIGHER_NEGATIVE"),
              ],
            },
          ],
        },
      ],
    };
    expect(parseHomeKeyStats(home)).toEqual([
      { key: "RHR", title: "RESTING HEART RATE", value: "58", baseline: "60", trend: "LOWER_POSITIVE" },
      {
        key: "SLEEP_NEED_FROM_SLEEP_DEBT_POST",
        title: "SLEEP DEBT",
        value: "0:50",
        baseline: "0:30",
        trend: "HIGHER_NEGATIVE",
      },
    ]);
    expect(parseHomeKeyStats({ pillars: [] })).toBeNull();
  });

  it("extracts Strain Coach target, contributors, and integer steps from deep-dive/strain", () => {
    const parsed = parseStrainDeepDive({
      sections: [
        {
          items: [
            {
              type: "SCORE_GAUGE",
              content: {
                score_display: "8.1",
                score_target: 0.476190476,
                lower_optimal_percentage: 0.38095238,
                higher_optimal_percentage: 0.57142857,
              },
            },
            {
              type: "CONTRIBUTORS_TILE",
              content: {
                metrics: [
                  {
                    id: "CONTRIBUTORS_TILE_STEPS",
                    icon: "STEPS",
                    status: "19,558",
                    status_subtitle: "7,536",
                    status_type: "HIGHER_POSITIVE",
                  },
                ],
              },
            },
          ],
        },
      ],
    });
    expect(parsed.target).toEqual({ value: 10, low: 8, high: 12 });
    expect(parsed.steps).toBe(19558);
    expect(parsed.contributors.steps.value).toBe("19,558");
  });
});

describe("WhoopSyncer token rotation, caching, throttling, and backoff", () => {
  it("rotates expiring refresh tokens before use, stores negative cycle IDs, skips settled days, and serves cached strain graph", async () => {
    let now = Date.parse("2026-12-21T17:00:00Z");
    let homeDown = false;
    let hrSparse = false;
    let cognitoCalls = 0;
    const requestedPaths: string[] = [];

    const settledCycleStart = "2026-12-17T06:00:00.000Z";
    const settledCycleEnd = "2026-12-18T06:00:00.000Z";
    const todayCycleStart = "2026-12-21T05:30:00.000Z";

    const fetchFn = (async function (this: unknown, input: string | URL) {
      // Verify unbound fetch (Cloudflare Workers throws Illegal invocation if bound).
      if (this !== undefined && this !== globalThis) {
        throw new TypeError("Illegal invocation");
      }
      const url = new URL(String(input));
      requestedPaths.push(url.pathname);

      if (url.pathname === "/auth-service/v3/whoop/") {
        cognitoCalls++;
        return Response.json({
          AuthenticationResult: {
            AccessToken: makeJwt(Math.floor((now + 86_400_000) / 1000)),
            RefreshToken: `rotated-refresh-${cognitoCalls}`,
            ExpiresIn: 86_400,
          },
        });
      }
      if (url.pathname === "/core-details-bff/v0/cycles/details") {
        return Response.json({
          records: [
            {
              cycle: {
                id: -2139990654,
                during: `['${settledCycleStart}','${settledCycleEnd}')`,
                days: "['2026-12-17','2026-12-18')",
                scaled_strain: 8.4,
                day_strain: 0.0024,
                day_kilojoules: 8200,
                day_avg_heart_rate: 78,
                day_max_heart_rate: 142,
                data_state: "complete",
                timezone_offset: "-0600",
              },
              recovery: {
                recovery_score: 74,
                resting_heart_rate: 62,
                hrv_rmssd: 0.0452,
                spo2: 97.1,
                skin_temp_celsius: 34.2,
              },
              sleeps: [
                {
                  during: "['2026-12-17T06:00:00.000Z','2026-12-17T13:30:00.000Z')",
                  is_nap: false,
                  score: 88,
                  quality_duration: 25_200_000,
                  light_sleep_duration: 12_000_000,
                  slow_wave_sleep_duration: 7_200_000,
                  rem_sleep_duration: 6_000_000,
                  wake_duration: 1_800_000,
                  in_sleep_efficiency: 0.94,
                  sleep_consistency: 85,
                  respiratory_rate: 14.2,
                },
              ],
              workouts: [
                {
                  activity_id: "w-1",
                  during: "['2026-12-17T16:00:00.000Z','2026-12-17T16:45:00.000Z')",
                  sport_id: 63,
                  score: 5.1,
                  average_heart_rate: 112,
                  max_heart_rate: 134,
                  kilojoules: 627.6,
                },
              ],
              v2_activities: [{ id: "w-1", type: "walking", translated_type: "Walking" }],
            },
            {
              cycle: {
                id: -2133017735,
                during: `['${todayCycleStart}',)`,
                days: "['2026-12-21','2026-12-22')",
                scaled_strain: 3.2,
                day_strain: 0.0003,
                day_kilojoules: 3400,
                day_avg_heart_rate: 76,
                day_max_heart_rate: 118,
                data_state: "pending",
                timezone_offset: "-0600",
              },
              recovery: { recovery_score: 68, resting_heart_rate: 64, hrv_rmssd: 0.038 },
              sleeps: [],
              workouts: [],
              v2_activities: [],
            },
          ],
        });
      }
      if (url.pathname.startsWith("/metrics-service/v1/metrics/user/")) {
        const start = Date.parse(url.searchParams.get("start")!);
        if (hrSparse) return Response.json({ values: [{ time: start + 3600_000, data: 60 }] });
        return Response.json({
          values: [
            { time: start + 7 * 3600_000, data: 68 },
            { time: start + 7 * 3600_000 + 6_000, data: 70 },
            { time: start + 16 * 3600_000 + 60_000, data: 115 },
          ],
        });
      }
      if (url.pathname === "/home-service/v1/deep-dive/strain") {
        return Response.json({
          sections: [
            {
              items: [
                {
                  type: "SCORE_GAUGE",
                  content: { score_target: 0.5, lower_optimal_percentage: 0.4, higher_optimal_percentage: 0.6 },
                },
              ],
            },
          ],
        });
      }
      if (url.pathname.startsWith("/health-service/v2/stress-bff/")) {
        const ts = url.pathname.endsWith("2026-12-21")
          ? "2026-12-21T16%3A55%3A00.000Z"
          : "2026-12-18T05%3A55%3A00.000Z";
        return Response.json({
          typeform_url: `https://api.prod.whoop.com/url-mapping-service/v1/STRESS_FEEDBACK?stressScoreTimestamp=${ts}`,
          extended24_hour_graph: {
            graph: {
              plane: { bottom_xaxis: { labels: [] } },
              plots: [
                {
                  type: "LINE_PLOT",
                  plot: { segments: [{ points: [{ position_x: 0.5, position_y: 0.4 }] }] },
                },
              ],
            },
          },
        });
      }
      if (url.pathname === "/home-service/v1/home" && homeDown) return new Response(null, { status: 503 });
      return new Response(null, { status: 404 });
    }) as unknown as typeof fetch;

    // Seed an expired access token so the first sync must rotate via Cognito.
    const expiredSeed = JSON.stringify({
      accessToken: makeJwt(Math.floor((now - 60_000) / 1000)),
      refreshToken: "initial-refresh",
      clientId: "37365lrcda1js3fapqfe2n40eh",
      userId: 11085029,
      expiresAt: now - 60_000,
    });
    const { syncer, space, driver } = createTestSyncer({
      fetchFn,
      now: () => now,
      seedTokensJson: expiredSeed,
    });

    const first = await syncer.sync({ from: "2026-12-17", to: "2026-12-21", timeZone: "America/Chicago" });
    expect(first.status).toBe("synced");
    expect(cognitoCalls).toBe(1);

    const db = openDb(space, driver);
    const settledDay = db.get("whoop_days", "2026-12-17");
    expect(settledDay?.cycleId).toBe(-2139990654);
    expect(settledDay?.hrvMs).toBe(45.2);
    expect(settledDay?.recoveryScore).toBe(74);
    expect(settledDay?.sleepEfficiency).toBe(94);
    expect(settledDay?.settled).toBe(true);
    expect(settledDay?.strainTarget).toBe(10.5);

    const act = db.get("whoop_activities", "w-1");
    expect(act?.name).toBe("Walking");
    expect(act?.calories).toBe(150);

    // Cached strain graph reads straight from SQLite with lossless 6s HR.
    const graph = buildStrainGraph(db, {
      from: "2026-12-17",
      to: "2026-12-21",
      stepSeconds: 6,
      nowMs: now,
    });
    expect(graph.days.map((d) => d.date)).toEqual(["2026-12-17", "2026-12-21"]);
    expect(graph.days[0]!.heartRateSampleCount).toBeGreaterThan(0);

    // 5 minutes later: foreground sync (no explicit range) is throttled without touching WHOOP.
    const callsBefore = requestedPaths.length;
    now += 5 * 60_000;
    const throttled = await syncer.sync({ timeZone: "America/Chicago" });
    expect(throttled.status).toBe("throttled");
    expect(requestedPaths.length).toBe(callsBefore);

    // Asking explicitly for the settled day makes zero WHOOP calls.
    const settledOnly = await syncer.sync({ from: "2026-12-17", to: "2026-12-17" });
    expect(settledOnly.status).toBe("synced");
    if (settledOnly.status === "synced") expect(settledOnly.fetchedDays).toEqual([]);
    expect(requestedPaths.length).toBe(callsBefore);

    // 16 minutes later: normal sync runs again, skips Cognito refresh (token valid 24h).
    now += FOREGROUND_THROTTLE_MS;
    homeDown = true;
    const second = await syncer.sync({ timeZone: "America/Chicago" });
    expect(second.status).toBe("synced");
    expect(cognitoCalls).toBe(1);
    // One detail endpoint failing still stores the rest of the day, and says so.
    expect(syncer.status().lastError).toContain("503");

    // Two months on, a day and its workouts drop their heart rate series, but only once the server's own table, which a
    // restored backup lacks, has every reading in them. Until then nothing is written.
    expect(db.get("whoop_days", "2026-12-17")?.heartRateSeries).not.toEqual([]);
    now += 65 * 86_400_000;
    driver.exec("ALTER TABLE _whoop_hr_6s RENAME TO kept");
    driver.exec("CREATE TABLE _whoop_hr_6s AS SELECT * FROM kept WHERE 0");
    const hold = (...runs: [time: string, bpm: number][]) =>
      driver.exec("INSERT OR REPLACE INTO _whoop_hr_6s VALUES ('2026-12-17', ?, 1, 1, '')", [
        JSON.stringify(runs.map(([time, bpm]) => [Date.parse(time), bpm])),
      ]);
    driver.exec("CREATE UNIQUE INDEX held_day ON _whoop_hr_6s (day)");
    const head = space.head();
    const series = db.get("whoop_days", "2026-12-17")?.heartRateSeries;
    const workoutSeries = db.get("whoop_activities", "w-1")?.heartRateSeries;
    // A reading that day, but outside the cycle.
    hold(["2026-12-17T01:00:00Z", 60]);
    await syncer.sync({ force: true });
    expect(space.head()).toBe(head);
    // The day itself refreshed, and WHOOP answers with less than the series has.
    hrSparse = true;
    await syncer.sync({ from: "2026-12-17", to: "2026-12-17", refresh: true, force: true });
    hrSparse = false;
    expect(db.get("whoop_days", "2026-12-17")?.heartRateSeries).toEqual(series);
    expect(db.get("whoop_activities", "w-1")?.heartRateSeries).toEqual(workoutSeries);
    // A reading in every minute, but one short, so a minute averages differently.
    hold(["2026-12-17T07:00:00Z", 68], ["2026-12-17T16:01:00Z", 115]);
    await syncer.sync({ force: true });
    expect(db.get("whoop_days", "2026-12-17")?.heartRateSeries).toEqual(series);
    driver.exec("DROP TABLE _whoop_hr_6s");
    driver.exec("ALTER TABLE kept RENAME TO _whoop_hr_6s");
    await syncer.sync({ force: true });
    expect(db.get("whoop_days", "2026-12-17")?.heartRateSeries).toEqual([]);
    expect(db.get("whoop_activities", "w-1")?.heartRateSeries).toEqual([]);
    // A refresh that WHOOP answers with less keeps the readings the server has.
    hrSparse = true;
    await syncer.sync({ from: "2026-12-17", to: "2026-12-17", refresh: true, force: true });
    expect(db.get("whoop_days", "2026-12-17")?.heartRateSeries).toEqual([]);
    const later = buildStrainGraph(db, { from: "2026-12-17", to: "2026-12-17", stepSeconds: 6, nowMs: now });
    const times = later.days[0]!.heartRate.map((sample) => sample.time);
    expect(times).toEqual(expect.arrayContaining(graph.days[0]!.heartRate.map((sample) => sample.time)));
  });

  it("trips exponential backoff on 429 and pauses further requests until backoff expires", async () => {
    let now = Date.parse("2026-12-21T17:00:00Z");
    let calls = 0;
    const fetchFn = (async () => {
      calls++;
      return new Response("Too Many Requests", { status: 429 });
    }) as unknown as typeof fetch;

    const { syncer } = createTestSyncer({ fetchFn, now: () => now });
    const first = await syncer.sync({ days: 1 });
    expect(first.status).toBe("backoff");
    expect(calls).toBe(1);

    now += 30 * 60_000;
    const blocked = await syncer.sync({ days: 1 });
    expect(blocked.status).toBe("backoff");
    expect(calls).toBe(1);

    now += 2 * 60 * 60_000;
    const second = await syncer.sync({ days: 1 });
    expect(second.status).toBe("backoff");
    expect(calls).toBe(2);
    expect(syncer.status().consecutiveRateLimits).toBe(2);
  });

  it("coalesces concurrent 401 token refreshes into a single Cognito call and rejects off-origin proxy paths", async () => {
    const now = Date.parse("2026-12-21T17:00:00Z");
    const staleAccess = makeJwt(Math.floor((now + 3600_000) / 1000));
    const freshAccess = makeJwt(Math.floor((now + 86_400_000) / 1000));
    let cognitoCalls = 0;

    const fetchFn = (async (input: string | URL, init?: RequestInit) => {
      const url = new URL(String(input));
      if (url.pathname === "/auth-service/v3/whoop/") {
        cognitoCalls++;
        await Bun.sleep(15);
        return Response.json({
          AuthenticationResult: {
            AccessToken: freshAccess,
            RefreshToken: "rotated-once",
            ExpiresIn: 86_400,
          },
        });
      }
      const auth = (init?.headers as Record<string, string>)?.authorization;
      if (auth === `Bearer ${staleAccess}`) return new Response("expired", { status: 401 });
      return Response.json({ ok: true, path: url.pathname });
    }) as unknown as typeof fetch;

    const { syncer } = createTestSyncer({
      fetchFn,
      now: () => now,
      seedTokensJson: JSON.stringify({
        accessToken: staleAccess,
        refreshToken: "initial-refresh",
        clientId: "37365lrcda1js3fapqfe2n40eh",
        userId: 11085029,
        expiresAt: now + 3600_000,
      }),
    });

    const [a, b] = await Promise.all([
      syncer.proxy("/home-service/v1/home", new URLSearchParams()),
      syncer.proxy("/health-service/v2/stress-bff/2026-12-21", new URLSearchParams()),
    ]);
    expect(cognitoCalls).toBe(1);
    expect((a as { ok: boolean }).ok).toBe(true);
    expect((b as { ok: boolean }).ok).toBe(true);

    for (const bad of ["/\\evil.com/steal", "//evil.com/steal", "https://evil.com/x", "/ok\r\nx"]) {
      expect(() => validateWhoopApiPath(bad)).toThrow();
    }
  });

  it("keeps a day unsettled when stress-bff transiently fails and prunes removed WHOOP activities", async () => {
    const now = Date.parse("2026-12-21T17:00:00Z");
    let failStress = true;
    let includeWorkout = true;

    const fetchFn = (async (input: string | URL) => {
      const url = new URL(String(input));
      if (url.pathname === "/core-details-bff/v0/cycles/details") {
        return Response.json({
          records: [
            {
              cycle: {
                id: -2139990654,
                during: "['2026-12-17T06:00:00.000Z','2026-12-18T06:00:00.000Z')",
                days: "['2026-12-17','2026-12-18')",
                scaled_strain: 7.2,
                data_state: "complete",
              },
              workouts: includeWorkout
                ? [
                    {
                      activity_id: "removed-later",
                      during: "['2026-12-17T16:00:00.000Z','2026-12-17T16:30:00.000Z')",
                      sport_id: 63,
                      score: 4.1,
                    },
                  ]
                : [],
              v2_activities: includeWorkout
                ? [{ id: "removed-later", type: "walking", translated_type: "Walking" }]
                : [],
            },
          ],
        });
      }
      if (url.pathname.startsWith("/metrics-service/v1/metrics/user/")) {
        const start = Date.parse(url.searchParams.get("start")!);
        return Response.json({ values: [{ time: start + 7 * 3600_000, data: 70 }] });
      }
      if (url.pathname === "/home-service/v1/deep-dive/strain") return Response.json({ sections: [] });
      if (url.pathname.startsWith("/health-service/v2/stress-bff/")) {
        if (failStress) return new Response("upstream error", { status: 503 });
        return Response.json({
          typeform_url:
            "https://api.prod.whoop.com/url-mapping-service/v1/STRESS_FEEDBACK?stressScoreTimestamp=2026-12-18T05%3A55%3A00.000Z",
          extended24_hour_graph: {
            graph: {
              plane: { bottom_xaxis: { labels: [] } },
              plots: [
                {
                  type: "LINE_PLOT",
                  plot: { segments: [{ points: [{ position_x: 0.5, position_y: 0.4 }] }] },
                },
              ],
            },
          },
        });
      }
      return new Response(null, { status: 404 });
    }) as unknown as typeof fetch;

    const { syncer, space, driver } = createTestSyncer({ fetchFn, now: () => now });
    const db = openDb(space, driver);

    await syncer.sync({ from: "2026-12-17", to: "2026-12-17", force: true });
    expect(db.get("whoop_days", "2026-12-17")?.settled).toBe(false);
    expect(db.get("whoop_activities", "removed-later")).toBeDefined();

    // Retry succeeds: day settles and the removed workout is pruned.
    failStress = false;
    includeWorkout = false;
    await syncer.sync({ from: "2026-12-17", to: "2026-12-17", force: true });
    expect(db.get("whoop_days", "2026-12-17")?.settled).toBe(true);
    expect(db.get("whoop_activities", "removed-later")).toBeUndefined();
  });

  it("adopts a rotated WHOOP_APP_TOKENS seed even when leading Cognito JWE header bytes are identical", () => {
    const now = Date.parse("2026-12-21T17:00:00Z");
    const sharedPrefix = "eyJjdHkiOiJKV1QiLCJlbmMiOiJBMjU2R0NNIiwiYWxnIjoiUlNBLU9BRVAifQ.";
    const driver = bunSqlite(":memory:");
    const space = createSpace(driver, schema, { serverMigration: ABM_SERVER_MIGRATION });
    space.migrate();

    const firstSyncer = new WhoopSyncer(
      space,
      driver,
      JSON.stringify({
        accessToken: makeJwt(Math.floor((now - 60_000) / 1000)),
        refreshToken: `${sharedPrefix}dead-token`,
        userId: 11085029,
      }),
      () => {},
      fetch,
      () => now,
    );
    firstSyncer.status();
    driver.exec("INSERT OR REPLACE INTO _whoop_state (key, value) VALUES ('meta', ?)", [
      JSON.stringify({ authError: "expired" }),
    ]);

    const secondSyncer = new WhoopSyncer(
      space,
      driver,
      JSON.stringify({
        accessToken: makeJwt(Math.floor((now + 86_400_000) / 1000)),
        refreshToken: `${sharedPrefix}fresh-token`,
        userId: 11085029,
      }),
      () => {},
      fetch,
      () => now,
    );
    const status = secondSyncer.status();
    expect(status.authError).toBeNull();
    expect(status.token.accessValid).toBe(true);
  });
});
