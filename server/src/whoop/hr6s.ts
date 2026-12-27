/**
 * Lossless compact encoding for WHOOP's 6-second heart-rate stream (`metrics-service` `step=6`).
 *
 * ~98% of consecutive samples are spaced exactly 6,000 ms apart, so grouping contiguous 6-second
 * sequences into `[startEpochMs, bpm0, bpm1, ...]` runs shrinks a full 24-hour day from ~233 KB
 * down to ~48 KB while preserving every millisecond timestamp bit-for-bit.
 */

import type { Db } from "../agent/db";

export type HrSampleMs = { time: number; bpm: number };
export type Hr6sRun = [startMs: number, ...bpms: number[]];
export type SeriesPoint = [epochSec: number, value: number];

const STEP_MS = 6_000;

export function encodeHr6sRuns(samples: readonly HrSampleMs[]): Hr6sRun[] {
  if (samples.length === 0) return [];
  const sorted = samples.toSorted((a, b) => a.time - b.time);
  const runs: Hr6sRun[] = [];
  let run: Hr6sRun | null = null;
  let prevTime = 0;

  for (const sample of sorted) {
    const time = Math.round(sample.time);
    const bpm = Math.round(sample.bpm);
    if (!Number.isFinite(time) || !Number.isFinite(bpm) || bpm <= 0) continue;
    if (run && time === prevTime) continue;
    if (run && time - prevTime === STEP_MS) {
      run.push(bpm);
    } else {
      run = [time, bpm];
      runs.push(run);
    }
    prevTime = time;
  }
  return runs;
}

export function decodeHr6sRuns(
  runs: readonly Hr6sRun[],
  startMs?: number,
  endMs?: number,
): HrSampleMs[] {
  const out: HrSampleMs[] = [];
  for (const run of runs) {
    if (!Array.isArray(run) || run.length < 2) continue;
    const base = run[0];
    if (typeof base !== "number" || !Number.isFinite(base)) continue;
    const lastTime = base + (run.length - 2) * STEP_MS;
    if (startMs !== undefined && lastTime < startMs) continue;
    if (endMs !== undefined && base >= endMs) continue;
    for (let i = 1; i < run.length; i++) {
      const time = base + (i - 1) * STEP_MS;
      if (startMs !== undefined && time < startMs) continue;
      if (endMs !== undefined && time >= endMs) continue;
      const bpm = run[i];
      if (typeof bpm === "number" && bpm > 0) out.push({ time, bpm });
    }
  }
  return out;
}

/**
 * Resamples 6-second heart-rate samples to 6, 60, or 600-second buckets (mean BPM per bucket).
 * `stepSeconds === 6` returns the lossless samples as-is.
 */
export function resampleHrMs(
  samples: readonly HrSampleMs[],
  stepSeconds: 6 | 60 | 600,
): HrSampleMs[] {
  if (stepSeconds === 6 || samples.length === 0) return [...samples];
  const bucketMs = stepSeconds * 1000;
  const buckets = new Map<number, { sum: number; count: number }>();
  for (const s of samples) {
    const key = Math.floor(s.time / bucketMs) * bucketMs;
    const cur = buckets.get(key);
    if (cur) {
      cur.sum += s.bpm;
      cur.count += 1;
    } else {
      buckets.set(key, { sum: s.bpm, count: 1 });
    }
  }
  return [...buckets.entries()]
    .toSorted((a, b) => a[0] - b[0])
    .map(([time, { sum, count }]) => ({ time, bpm: Math.round(sum / count) }));
}

/** Converts millisecond HR samples into compact `[epochSec, bpm]` pairs at the chosen step. */
export function hrSamplesToSeries(
  samples: readonly HrSampleMs[],
  stepSeconds: 6 | 60 | 600,
): SeriesPoint[] {
  return resampleHrMs(samples, stepSeconds).map((s) => [Math.floor(s.time / 1000), s.bpm]);
}

export function utcDaysCovering(startMs: number, endMs: number): { day: string; startMs: number; endMs: number }[] {
  const DAY_MS = 86_400_000;
  const out: { day: string; startMs: number; endMs: number }[] = [];
  const first = Math.floor(startMs / DAY_MS) * DAY_MS;
  for (let t = first; t < endMs; t += DAY_MS) {
    out.push({ day: new Date(t).toISOString().slice(0, 10), startMs: t, endMs: t + DAY_MS });
  }
  return out;
}

/**
 * Reads and resamples stored 6-second heart-rate runs from `_whoop_hr_6s` one UTC day at a time,
 * never materializing all raw 6s samples across a multi-month range in DO memory.
 */
export function readHr6s(
  db: Db,
  startMs: number,
  endMs: number,
  stepSeconds: 6 | 60 | 600,
): HrSampleMs[] {
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) return [];
  const utcDays = utcDaysCovering(startMs, endMs).map(({ day }) => day);
  if (utcDays.length === 0) return [];
  const placeholders = utcDays.map(() => "?").join(", ");
  const rows = db.exec(
    `SELECT day, runs FROM _whoop_hr_6s WHERE day IN (${placeholders}) ORDER BY day`,
    utcDays,
  );
  const samples: HrSampleMs[] = [];
  for (const row of rows) {
    if (typeof row.runs !== "string") continue;
    try {
      const runs = JSON.parse(row.runs) as Hr6sRun[];
      samples.push(...resampleHrMs(decodeHr6sRuns(runs, startMs, endMs), stepSeconds));
    } catch {
      // Ignore corrupt cache row.
    }
  }
  if (stepSeconds === 6 || samples.length <= 1) return samples;
  // Re-merge any bucket that straddled a UTC midnight boundary across two stored rows.
  return resampleHrMs(samples, stepSeconds);
}

/**
 * What an old day or workout keeps of its synced series: nothing once `_whoop_hr_6s` gives back every point of it, value
 * included, else all of it.
 */
export function unheldSeries(
  db: Db,
  series: unknown,
  span: { startedAt: string | null; endedAt: string | null },
  stepSeconds: 6 | 60,
): SeriesPoint[] {
  const points = Array.isArray(series) ? (series as SeriesPoint[]) : [];
  if (points.length === 0 || !span.startedAt || !span.endedAt) return points;
  const held = new Map(
    hrSamplesToSeries(
      readHr6s(db, Date.parse(span.startedAt), Date.parse(span.endedAt), stepSeconds),
      stepSeconds,
    ),
  );
  return points.every(([time, bpm]) => held.get(time) === bpm) ? [] : points;
}
