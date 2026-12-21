import type { Db } from "../agent/db";
import { decodeHr6sRuns, resampleHrMs, type Hr6sRun, type HrSampleMs } from "./hr6s";
import type { StrainContributors } from "./parse";

export interface StrainGraphWorkout {
  activityId: string;
  type: string;
  activityType: string;
  sportId: number | null;
  start: string;
  end: string;
  durationSeconds: number;
  strain: number | null;
  rawIntensityScore: number | null;
  cumulativeWorkoutIntensity: number | null;
  avgHeartRate: number | null;
  maxHeartRate: number | null;
  calories: number | null;
  kilojoules: number | null;
  zoneDurationsSeconds: Record<string, number> | null;
}

export interface StrainGraphDay {
  date: string;
  cycleId: number | null;
  start: string | null;
  end: string | null;
  dataState: string | null;
  settled: boolean;
  strain: number | null;
  rawDayStrain: number | null;
  kilojoules: number | null;
  avgHeartRate: number | null;
  maxHeartRate: number | null;
  recoveryScore: number | null;
  restingHeartRate: number | null;
  hrvMs: number | null;
  target: { value: number | null; low: number | null; high: number | null } | null;
  contributors: StrainContributors | null;
  workouts: StrainGraphWorkout[];
  heartRateSampleCount: number;
  heartRate: HrSampleMs[];
}

export interface StrainGraphResult {
  range: {
    start: string;
    end: string;
    stepSeconds: 6 | 60 | 600;
  };
  note: string;
  days: StrainGraphDay[];
}

function utcDaysCovering(startMs: number, endMs: number): string[] {
  const days: string[] = [];
  const DAY_MS = 86_400_000;
  const first = Math.floor(startMs / DAY_MS) * DAY_MS;
  for (let t = first; t < endMs; t += DAY_MS) {
    days.push(new Date(t).toISOString().slice(0, 10));
  }
  return days;
}

/** Reads stored 6-second heart-rate runs from `_whoop_hr_6s` across `[startMs, endMs)`. */
export function readStoredHr6s(db: Db, startMs: number, endMs: number): HrSampleMs[] {
  const utcDays = utcDaysCovering(startMs, endMs);
  if (utcDays.length === 0) return [];
  const placeholders = utcDays.map(() => "?").join(", ");
  const rows = db.select(
    `SELECT day, runs FROM _whoop_hr_6s WHERE day IN (${placeholders}) ORDER BY day`,
    utcDays,
  );
  const samples: HrSampleMs[] = [];
  for (const row of rows) {
    if (typeof row.runs !== "string") continue;
    try {
      const runs = JSON.parse(row.runs) as Hr6sRun[];
      samples.push(...decodeHr6sRuns(runs, startMs, endMs));
    } catch {
      // Ignore corrupt cache row.
    }
  }
  return samples;
}

/**
 * Builds the full WHOOP strain graph dataset for `[fromDay, toDay]` directly from Cloudflare's SQLite cache
 * (`whoop_days`, `whoop_activities`, and `_whoop_hr_6s`), making zero calls to WHOOP.
 */
export function buildStrainGraph(
  db: Db,
  options: {
    from: string;
    to: string;
    stepSeconds: 6 | 60 | 600;
    nowMs?: number;
  },
): StrainGraphResult {
  const nowMs = options.nowMs ?? Date.now();
  const dayRows = db.all("whoop_days", "id >= ? AND id <= ? ORDER BY id ASC", [
    options.from,
    options.to,
  ]);
  const activityRows = db.all(
    "whoop_activities",
    "day >= ? AND day <= ? ORDER BY day ASC, started_at ASC",
    [options.from, options.to],
  );
  const activitiesByDay = new Map<string, typeof activityRows>();
  for (const act of activityRows) {
    const list = activitiesByDay.get(act.day);
    if (list) list.push(act);
    else activitiesByDay.set(act.day, [act]);
  }

  let minStartMs = Number.POSITIVE_INFINITY;
  let maxEndMs = 0;
  for (const row of dayRows) {
    const startMs = row.startedAt ? Date.parse(row.startedAt) : Date.parse(`${row.id}T00:00:00Z`);
    const endMs = row.endedAt ? Date.parse(row.endedAt) : nowMs;
    if (Number.isFinite(startMs) && startMs < minStartMs) minStartMs = startMs;
    if (Number.isFinite(endMs) && endMs > maxEndMs) maxEndMs = endMs;
  }

  const allHr6s =
    Number.isFinite(minStartMs) && maxEndMs > minStartMs
      ? readStoredHr6s(db, minStartMs, Math.min(maxEndMs, nowMs))
      : [];

  const days: StrainGraphDay[] = dayRows.map((row) => {
    const startMs = row.startedAt ? Date.parse(row.startedAt) : Date.parse(`${row.id}T00:00:00Z`);
    const endMs = row.endedAt ? Date.parse(row.endedAt) : nowMs;
    const cycleHr6s = allHr6s.filter((s) => s.time >= startMs && s.time < endMs);
    const heartRate =
      cycleHr6s.length > 0
        ? resampleHrMs(cycleHr6s, options.stepSeconds)
        : // Fallback to 1-min synced HR if 6s cache was not populated for this day.
          resampleHrMs(
            (Array.isArray(row.heartRateSeries)
              ? (row.heartRateSeries as [number, number][])
              : []
            ).map(([sec, bpm]) => ({ time: sec * 1000, bpm })),
            options.stepSeconds,
          );

    const target =
      row.strainTarget == null && row.strainTargetLow == null && row.strainTargetHigh == null
        ? null
        : {
            value: row.strainTarget ?? null,
            low: row.strainTargetLow ?? null,
            high: row.strainTargetHigh ?? null,
          };

    const workouts: StrainGraphWorkout[] = (activitiesByDay.get(row.id) ?? []).map((w) => ({
      activityId: w.id,
      type: w.name,
      activityType: w.activityType,
      sportId: w.sportId ?? null,
      start: w.startedAt,
      end: w.endedAt,
      durationSeconds: w.durationSeconds,
      strain: w.strain ?? null,
      rawIntensityScore: w.rawIntensityScore ?? null,
      cumulativeWorkoutIntensity: w.cumulativeWorkoutIntensity ?? null,
      avgHeartRate: w.averageHeartRate ?? null,
      maxHeartRate: w.maxHeartRate ?? null,
      calories: w.calories ?? null,
      kilojoules: w.kilojoules ?? null,
      zoneDurationsSeconds:
        w.zoneDurations && typeof w.zoneDurations === "object"
          ? (w.zoneDurations as Record<string, number>)
          : null,
    }));

    return {
      date: row.id,
      cycleId: row.cycleId ?? null,
      start: row.startedAt ?? null,
      end: row.endedAt ?? null,
      dataState: row.dataState ?? null,
      settled: Boolean(row.settled),
      strain: row.strain ?? null,
      rawDayStrain: row.rawDayStrain ?? null,
      kilojoules: row.kilojoules ?? null,
      avgHeartRate: row.avgHeartRate ?? null,
      maxHeartRate: row.maxHeartRate ?? null,
      recoveryScore: row.recoveryScore ?? null,
      restingHeartRate: row.restingHeartRate ?? null,
      hrvMs: row.hrvMs ?? null,
      target,
      contributors:
        row.contributors && typeof row.contributors === "object"
          ? (row.contributors as StrainContributors)
          : null,
      workouts,
      heartRateSampleCount: heartRate.length,
      heartRate,
    };
  });

  return {
    range: {
      start: options.from,
      end: options.to,
      stepSeconds: options.stepSeconds,
    },
    note: "Served from A Better Me's Cloudflare WHOOP cache (cycles/details, Strain Coach deep-dive, workouts, and continuous 6-second heart_rate resampled to stepSeconds).",
    days,
  };
}
