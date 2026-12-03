/**
 * WHOOP-style Strain (0–21) and Stress Monitor (0.0–3.0) computed from Garmin CIRQA telemetry.
 *
 * Strain constants were fit to 167 HR-only WHOOP workouts + 6 dual-worn CIRQA/WHOOP days.
 * Stress Monitor weights were fit on 2026-12-03 to 2,385 paired 5-minute WHOOP readings from 2026-11-24 to 2026-12-02,
 * when both bands sat on one wrist: mean error 0.20 and r = 0.82 on days left out of the fit. The first fit (2026-11-20)
 * ran 0.33 high on those days; in the week the WHOOP sat on the biceps it had read about 0.6 higher.
 */

const STRAIN_RESTING_HR = 66;
const STRAIN_MAX_HR = 194;
const STRAIN_INTENSITY_EXP = 9.1804;
const STRAIN_LOAD_SCALE = 31925.877;
const STRAIN_CURVE_EXP = 0.3594;
const MAX_ACTIVITY_GAP_SEC = 10;

const STRESS_BASE = -0.127;
const STRESS_PER_GARMIN_STRESS = 1.612;
const STRESS_PER_40_BPM = 0.596;
/** Garmin records no stress while the owner moves, so those minutes go by heart rate alone. */
const STRESS_BASE_WITHOUT_GARMIN_STRESS = 0.943;

export type SeriesPoint = [epochSec: number, value: number];
export type MotionSpan = { start: number; end: number };

function sampleLoad(bpm: number, minutes: number): number {
  const reserve = Math.min(
    1,
    Math.max(0, (bpm - STRAIN_RESTING_HR) / (STRAIN_MAX_HR - STRAIN_RESTING_HR)),
  );
  return minutes * reserve * Math.exp(STRAIN_INTENSITY_EXP * reserve);
}

function strainFromLoad(load: number): number {
  return (
    Math.round(21 * (1 - Math.exp(-((load / STRAIN_LOAD_SCALE) ** STRAIN_CURVE_EXP))) * 10) / 10
  );
}

/**
 * WHOOP-style 0–21 strain over `[startSec, endSec)` from all-day HR (1-min or 2-min) with 1-second activity streams
 * swapped in wherever an activity covers the window.
 */
export function estimateStrain(
  allDay: SeriesPoint[],
  activityStreams: SeriesPoint[][],
  startSec: number,
  endSec: number,
  allDayStepMinutes = 1,
): number | null {
  const spans = activityStreams
    .filter((points) => points.length > 1)
    .map((points) => [points[0]![0], points.at(-1)![0]] as const);
  const covered = (sec: number) => spans.some(([from, to]) => sec >= from && sec <= to);

  let load = 0;
  let count = 0;
  for (const [sec, bpm] of allDay) {
    if (sec < startSec || sec >= endSec || bpm <= 0 || covered(sec)) continue;
    load += sampleLoad(bpm, allDayStepMinutes);
    count++;
  }
  for (const stream of activityStreams) {
    for (let i = 0; i < stream.length; i++) {
      const [sec, bpm] = stream[i]!;
      if (sec < startSec || sec >= endSec || bpm <= 0) continue;
      const next = stream[i + 1];
      const gapSec = next ? Math.min(Math.max(1, next[0] - sec), MAX_ACTIVITY_GAP_SEC) : 1;
      load += sampleLoad(bpm, gapSec / 60);
      count++;
    }
  }
  return count === 0 ? null : strainFromLoad(load);
}

/**
 * Garmin → WHOOP Stress Monitor (0.0–3.0) series sampled every `stepMinutes` (default 3 min), from Garmin's 0–100
 * stress and heart rate above resting, each averaged over ±5 min. Respiration, motion flags, and sleep state were
 * dropped from the fit: they changed nothing on days left out of it.
 */
export function computeWhoopStressSeries(input: {
  heartRate: SeriesPoint[];
  rawStress: SeriesPoint[];
  restingHeartRate: number;
  stepMinutes?: number;
}): SeriesPoint[] {
  const step = input.stepMinutes ?? 3;
  const hrByMin = new Map<number, number>();
  for (const [sec, bpm] of input.heartRate) hrByMin.set(Math.floor(sec / 60), bpm);
  const stByMin = new Map<number, number>();
  for (const [sec, val] of input.rawStress) stByMin.set(Math.floor(sec / 60), val);

  const allMins = [...new Set([...hrByMin.keys(), ...stByMin.keys()])].sort((a, b) => a - b);
  if (allMins.length === 0) return [];
  const firstMin = allMins[0]!;
  const lastMin = allMins.at(-1)!;
  const rhr =
    input.restingHeartRate > 35 && input.restingHeartRate < 110 ? input.restingHeartRate : 62;

  const series: SeriesPoint[] = [];
  const radius = 5;

  for (let m = firstMin; m <= lastMin; m += step) {
    let hrSum = 0;
    let hrCount = 0;
    let stSum = 0;
    let stCount = 0;
    for (let d = -radius; d <= radius; d++) {
      const h = hrByMin.get(m + d);
      if (h != null) {
        hrSum += h;
        hrCount++;
      }
      const s = stByMin.get(m + d);
      if (s != null) {
        stSum += s;
        stCount++;
      }
    }
    if (hrCount === 0 && stCount === 0) continue;

    const aboveResting = (hrCount > 0 ? hrSum / hrCount - rhr : 0) / 40;
    const raw =
      stCount > 0
        ? STRESS_BASE +
          STRESS_PER_GARMIN_STRESS * (stSum / stCount / 100) +
          STRESS_PER_40_BPM * aboveResting
        : STRESS_BASE_WITHOUT_GARMIN_STRESS + STRESS_PER_40_BPM * aboveResting;

    series.push([m * 60, Math.round(Math.min(3, Math.max(0, raw)) * 100) / 100]);
  }

  return series;
}

/** Groups contiguous motion minutes (Garmin stress = -2) lasting at least `minMinutes` into walk/activity spans. */
export function detectMotionSpans(motionMinutes: Set<number>, minMinutes = 9): MotionSpan[] {
  const sorted = [...motionMinutes].sort((a, b) => a - b);
  if (sorted.length === 0) return [];
  const spans: MotionSpan[] = [];
  let start = sorted[0]!;
  let prev = sorted[0]!;
  for (let i = 1; i < sorted.length; i++) {
    const m = sorted[i]!;
    if (m <= prev + 3) {
      prev = m;
    } else {
      if (prev - start + 1 >= minMinutes) spans.push({ start: start * 60, end: (prev + 1) * 60 });
      start = m;
      prev = m;
    }
  }
  if (prev - start + 1 >= minMinutes) spans.push({ start: start * 60, end: (prev + 1) * 60 });
  return spans;
}
