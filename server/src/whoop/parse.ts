import type { SeriesPoint } from "./hr6s";

const MAX_STRAIN = 21;

export interface StrainContributor {
  value: string | null;
  baseline: string | null;
  trend: string | null;
}

export interface StrainContributors {
  hrZones1To3: StrainContributor;
  hrZones4To5: StrainContributor;
  strengthTime: StrainContributor;
  steps: StrainContributor;
}

export interface ParsedStrainDeepDive {
  score: number | null;
  target: { value: number | null; low: number | null; high: number | null } | null;
  contributors: StrainContributors;
  steps: number | null;
}

/** WHOOP ranges look like `"['2026-11-16T06:31:34.560Z','2026-11-17T06:08:37.500Z')"`; an open cycle has no end. */
export function parseWhoopRange(range: string): { startMs: number; endMs: number | null } {
  const [start, end] = [...range.matchAll(/'([^']+)'/g)].map((match) => Date.parse(match[1]!));
  if (start == null || Number.isNaN(start)) {
    throw new Error(`Unexpected WHOOP time range: ${range}`);
  }
  return { startMs: start, endMs: end == null || Number.isNaN(end) ? null : end };
}

/** Extracts Strain Coach target (0–21), contributors, and parsed daily step count from `/home-service/v1/deep-dive/strain`. */
export function parseStrainDeepDive(raw: unknown): ParsedStrainDeepDive {
  const sections = ((raw as { sections?: { items?: { type?: string; content?: any }[] }[] })
    ?.sections ?? []) as { items?: { type?: string; content?: any }[] }[];
  const items = sections.flatMap((section) => section.items ?? []);
  const gauge = items.find(
    (item) => item.type === "SCORE_GAUGE" || item.content?.id === "STRAIN_SCORE_GAUGE",
  )?.content;
  const tile = items.find(
    (item) => item.type === "CONTRIBUTORS_TILE" || item.content?.id === "STRAIN_CONTRIBUTORS_TILE",
  )?.content;

  const scaleGauge = (fraction: unknown): number | null =>
    typeof fraction === "number" && Number.isFinite(fraction)
      ? Math.round(fraction * MAX_STRAIN * 10) / 10
      : null;

  const targetValue = scaleGauge(gauge?.score_target);
  const targetLow = scaleGauge(gauge?.lower_optimal_percentage);
  const targetHigh = scaleGauge(gauge?.higher_optimal_percentage);
  const scoreDisplay = Number(gauge?.score_display);

  const metrics: any[] = Array.isArray(tile?.metrics) ? tile.metrics : [];
  const contributor = (iconOrSuffix: string): StrainContributor => {
    const metric = metrics.find(
      (entry) =>
        entry?.icon === iconOrSuffix ||
        (typeof entry?.id === "string" && entry.id.endsWith(iconOrSuffix)),
    );
    if (!metric) return { value: null, baseline: null, trend: null };
    return {
      value: typeof metric.status === "string" ? metric.status : null,
      baseline: typeof metric.status_subtitle === "string" ? metric.status_subtitle : null,
      trend:
        typeof metric.status_type === "string" && metric.status_type !== "NO_DATA"
          ? metric.status_type
          : null,
    };
  };

  const contributors: StrainContributors = {
    hrZones1To3: contributor("HR_ZONES_1_3"),
    hrZones4To5: contributor("HR_ZONES_4_5"),
    strengthTime: contributor("STRENGTH_TRAINING_TIME"),
    steps: contributor("STEPS"),
  };

  let steps: number | null = null;
  if (contributors.steps.value) {
    const cleaned = contributors.steps.value.replaceAll(",", "").trim();
    if (/^\d+$/.test(cleaned)) steps = Number(cleaned);
  }

  return {
    score: Number.isFinite(scoreDisplay) ? scoreDisplay : null,
    target:
      targetValue == null && targetLow == null && targetHigh == null
        ? null
        : { value: targetValue, low: targetLow, high: targetHigh },
    contributors,
    steps,
  };
}

export interface WhoopKeyStat {
  key: string;
  title: string;
  value: string;
  baseline: string | null;
  trend: string | null;
}

/** Extracts the `KEY_STATISTIC` tiles of `/home-service/v1/home`, in WHOOP's order; null when the payload has none. */
export function parseHomeKeyStats(raw: unknown): WhoopKeyStat[] | null {
  const pillars = (raw as { pillars?: { sections?: { items?: { type?: string; content?: any }[] }[] }[] } | null)
    ?.pillars;
  const stats = (pillars ?? [])
    .flatMap((pillar) => pillar.sections ?? [])
    .flatMap((section) => section.items ?? [])
    .filter((item) => item.type === "KEY_STATISTIC")
    .map((item) => item.content)
    .filter((tile) => typeof tile?.trend_key === "string" && typeof tile.current_value_display === "string")
    .map((tile) => ({
      key: tile.trend_key as string,
      title: typeof tile.title === "string" ? tile.title : tile.trend_key,
      value: tile.current_value_display as string,
      baseline: typeof tile.thirty_day_value_display === "string" ? tile.thirty_day_value_display : null,
      trend: typeof tile.state === "string" ? tile.state : null,
    }));
  return stats.length > 0 ? stats : null;
}

/** Parses `"7:00 AM"` or `"11:08 PM"` into minutes since midnight (`0..1439`), or null. */
function parseClockLabelMinutes(label: unknown): number | null {
  if (typeof label !== "string") return null;
  const match = label.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return null;
  let hour = Number(match[1]);
  const minute = Number(match[2]);
  const meridiem = match[3]!.toUpperCase();
  if (hour < 1 || hour > 12 || minute < 0 || minute > 59) return null;
  if (hour === 12) hour = 0;
  if (meridiem === "PM") hour += 12;
  return hour * 60 + minute;
}

function extractEndMsFromTypeform(typeformUrl: unknown): number | null {
  if (typeof typeformUrl !== "string") return null;
  try {
    const ts = new URL(typeformUrl).searchParams.get("stressScoreTimestamp");
    if (!ts) return null;
    const ms = Date.parse(ts);
    return Number.isFinite(ms) ? ms : null;
  } catch {
    return null;
  }
}

/**
 * Parses WHOOP's `/health-service/v2/stress-bff/{date}` payload into `[epochSec, stress0to3]` points.
 *
 * WHOOP's `extended24_hour_graph` encodes normalized `(position_x, position_y)` points in `[0, 1]` where `y * 3`
 * is the 0.0–3.0 stress score, `x = 1` is `stressScoreTimestamp` from `typeform_url`, and the x-axis labels fix
 * the exact span. Downsamples to `stepMinutes` (default 3 min) while keeping the final reading exact.
 */
export function parseStressBff(
  raw: unknown,
  options: {
    cycleStartMs?: number | null;
    cycleEndMs?: number | null;
    nowMs?: number;
    stepMinutes?: number;
  } = {},
): SeriesPoint[] {
  if (!raw || typeof raw !== "object") return [];
  const doc = raw as {
    typeform_url?: unknown;
    extended24_hour_graph?: { graph?: any } | null;
    stress_graph?: { graph?: any } | null;
  };
  const graph = doc.extended24_hour_graph?.graph ?? doc.stress_graph?.graph;
  if (!graph || !Array.isArray(graph.plots)) return [];

  const linePlot = graph.plots.find((plot: any) => plot?.type === "LINE_PLOT");
  const segments: { points?: any[] }[] = Array.isArray(linePlot?.plot?.segments)
    ? linePlot.plot.segments
    : [];
  const rawPoints = segments.flatMap((seg) => (Array.isArray(seg?.points) ? seg.points : []));
  if (rawPoints.length === 0) return [];

  const typeformMs = extractEndMsFromTypeform(doc.typeform_url);
  const typeformInWindow =
    typeformMs != null &&
    (options.cycleStartMs == null || typeformMs >= options.cycleStartMs - 600_000) &&
    (options.cycleEndMs == null || typeformMs <= options.cycleEndMs + 2 * 3600_000);
  const endMs =
    (typeformInWindow ? typeformMs : null) ??
    options.cycleEndMs ??
    options.nowMs ??
    Date.now();

  // Derive exact graph duration from consecutive x-axis labels (usually 7–8h apart in local time).
  const labels: { label?: unknown; position?: unknown }[] =
    graph.plane?.bottom_xaxis?.labels ?? graph.plane?.top_xaxis?.labels ?? [];
  const parsedLabels = labels
    .map((entry) => ({
      min: parseClockLabelMinutes(entry?.label),
      pos: typeof entry?.position === "number" ? entry.position : null,
    }))
    .filter((entry): entry is { min: number; pos: number } => entry.min != null && entry.pos != null)
    .toSorted((a, b) => a.pos - b.pos);

  let spanMs: number | null = null;
  // Prefer the last two interior labels (WHOOP puts exact whole-hour marks on labels[1] and labels[2]).
  for (let i = parsedLabels.length - 1; i >= 1; i--) {
    const prev = parsedLabels[i - 1]!;
    const curr = parsedLabels[i]!;
    const dx = curr.pos - prev.pos;
    if (dx <= 0.05) continue;
    const deltaMin = (curr.min - prev.min + 1440) % 1440;
    if (deltaMin < 60 || deltaMin > 12 * 60) continue;
    const candidate = (deltaMin * 60_000) / dx;
    if (candidate >= 6 * 3600_000 && candidate <= 36 * 3600_000) {
      spanMs = candidate;
      break;
    }
  }

  if (spanMs == null) {
    if (
      options.cycleStartMs != null &&
      endMs > options.cycleStartMs &&
      endMs - options.cycleStartMs >= 6 * 3600_000 &&
      endMs - options.cycleStartMs <= 36 * 3600_000
    ) {
      spanMs = endMs - options.cycleStartMs;
    } else {
      spanMs = 24 * 3600_000;
    }
  }

  const startMs = endMs - spanMs;
  const minEpochSec = options.cycleStartMs != null ? Math.floor(options.cycleStartMs / 1000) - 300 : null;
  const maxEpochSec =
    options.cycleEndMs != null
      ? Math.ceil(options.cycleEndMs / 1000) + 300
      : options.nowMs != null
        ? Math.ceil(options.nowMs / 1000) + 300
        : null;

  const points: SeriesPoint[] = [];
  for (const pt of rawPoints) {
    const x = pt?.position_x;
    const y = pt?.position_y;
    if (typeof x !== "number" || typeof y !== "number" || !Number.isFinite(x) || !Number.isFinite(y)) {
      continue;
    }
    const epochSec = Math.round((startMs + x * spanMs) / 1000);
    if (minEpochSec != null && epochSec < minEpochSec) continue;
    if (maxEpochSec != null && epochSec > maxEpochSec) continue;
    const value = Math.round(Math.min(3, Math.max(0, y * 3)) * 100) / 100;
    points.push([epochSec, value]);
  }

  if (points.length === 0) return [];
  points.sort((a, b) => a[0] - b[0]);

  const stepSec = Math.max(1, options.stepMinutes ?? 3) * 60;
  const buckets = new Map<number, { sum: number; secSum: number; count: number }>();
  for (const [sec, val] of points) {
    const key = Math.floor(sec / stepSec) * stepSec;
    const cur = buckets.get(key);
    if (cur) {
      cur.sum += val;
      cur.secSum += sec;
      cur.count += 1;
    } else {
      buckets.set(key, { sum: val, secSum: sec, count: 1 });
    }
  }

  const downsampled: SeriesPoint[] = [...buckets.entries()]
    .toSorted((a, b) => a[0] - b[0])
    .map(([, { sum, secSum, count }]) => [
      Math.round(secSum / count),
      Math.round((sum / count) * 100) / 100,
    ]);

  // Preserve the exact latest point so the UI's "current stress" matches WHOOP's gauge.
  const latest = points.at(-1)!;
  const lastPoint = downsampled.at(-1);
  if (!lastPoint) {
    downsampled.push(latest);
  } else if (lastPoint[0] !== latest[0] || lastPoint[1] !== latest[1]) {
    if (latest[0] - lastPoint[0] >= 60) downsampled.push(latest);
    else downsampled[downsampled.length - 1] = latest;
  }
  return downsampled;
}
