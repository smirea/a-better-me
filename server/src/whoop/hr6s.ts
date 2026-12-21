/**
 * Lossless compact encoding for WHOOP's 6-second heart-rate stream (`metrics-service` `step=6`).
 *
 * ~98% of consecutive samples are spaced exactly 6,000 ms apart, so grouping contiguous 6-second
 * sequences into `[startEpochMs, bpm0, bpm1, ...]` runs shrinks a full 24-hour day from ~233 KB
 * down to ~48 KB while preserving every millisecond timestamp bit-for-bit.
 */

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

/**
 * Streams compact 6-second runs directly into resampled buckets without materializing every raw 6s sample.
 * For `stepSeconds === 6`, decodes matching samples in `[startMs, endMs)`.
 */
export function decodeResampledHrRuns(
  runs: readonly Hr6sRun[],
  stepSeconds: 6 | 60 | 600,
  startMs?: number,
  endMs?: number,
): HrSampleMs[] {
  if (stepSeconds === 6) return decodeHr6sRuns(runs, startMs, endMs);
  const bucketMs = stepSeconds * 1000;
  const buckets = new Map<number, { sum: number; count: number }>();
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
      if (typeof bpm !== "number" || bpm <= 0) continue;
      const key = Math.floor(time / bucketMs) * bucketMs;
      const cur = buckets.get(key);
      if (cur) {
        cur.sum += bpm;
        cur.count += 1;
      } else {
        buckets.set(key, { sum: bpm, count: 1 });
      }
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
