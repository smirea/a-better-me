#!/usr/bin/env bun
/**
 * Posture and motion measures of the built reps, for proving a solver change: shrug against scapulohumeral rhythm,
 * wrist, neck and trunk off neutral, joints reversing inside a phase, single-frame spikes, drift of what a spec holds
 * `steady`, hands sliding along their handles, and left against right on a two-sided lift.
 *
 * `bun exercise-motion/scripts/motion-quality.ts [slug...] [--json out.json] [--compare before.json]`
 */
import { writeFileSync, readFileSync } from "node:fs";
import { angles, clavicleRhythm, fk, newFrame, type Angles } from "../src/body";
import { EXERCISES } from "../src/exercises";
import { graspHandleAt, gripCenter } from "../src/grasp";
import { deg } from "../src/math";
import { generated, readPose } from "./motion-cache";

export interface Quality {
  id: string;
  seconds: number;
  /** Most the collarbone sits above what the arm's elevation explains, in degrees. */
  shrug: number;
  wristFlex: number;
  wristDev: number;
  neck: number;
  /** Largest side bend or twist of the spine, lumbar and thoracic summed, in degrees. */
  trunk: number;
  /** Largest back-travel of a joint against its phase's net direction, in degrees, and which joint. */
  reversal: number;
  reversalAt: string;
  /** Largest departure of a frame from the line through its neighbours, in degrees. */
  spike: number;
  spikeAt: string;
  jump: number;
  /** Range of each held quantity over the rep, in thousandths of its unit (mm or mrad). */
  steady: number[];
  /** Range of each hand's place along its handle, in mm. */
  slide: number[];
  /** Largest left/right difference on a two-sided lift, in degrees, or null for a one-sided one. */
  mirror: number | null;
  mirrorAt: string;
}

const args = process.argv.slice(2);
const flag = (name: string) => {
  const i = args.indexOf(name);
  if (i < 0) return undefined;
  const value = args[i + 1];
  args.splice(i, 2);
  return value;
};
const jsonOut = flag("--json");
const compareWith = flag("--compare");
const specs = args.length ? EXERCISES.filter((spec) => args.includes(spec.id)) : EXERCISES;
if (args.length && specs.length !== args.length) {
  throw new Error(`Unknown exercise: ${args.filter((id) => !EXERCISES.some((spec) => spec.id === id)).join(", ")}`);
}

/** A shoulder's flex and abd readings turn over where the arm points straight ahead or out to the side; elev, plane and twist cover the arm. */
const SKIP = /^(toes_|ankle_.*\.inv|shoulder_.\.(flex|abd))/;
/** A shoulder's plane is undefined for a hanging arm. */
const planeDefined = (a: Angles, key: string) => !key.endsWith(".plane") || a[key.replace(".plane", ".elev")] > (25 * Math.PI) / 180;

function backTravel(series: number[]) {
  const net = series[series.length - 1] - series[0];
  let worst = 0;
  let extreme = series[0];
  for (const value of series) {
    if (net >= 0) {
      extreme = Math.max(extreme, value);
      worst = Math.max(worst, extreme - value);
    } else {
      extreme = Math.min(extreme, value);
      worst = Math.max(worst, value - extreme);
    }
  }
  return worst;
}

function measure(rep: Awaited<ReturnType<typeof generated>>[number], seconds: number): Quality {
  const { body, built, sequence } = rep;
  const frame = newFrame(body);
  const frames = sequence.poses.map((pose) => fk(body, pose, newFrame(body)));
  const all = sequence.poses.map((pose) => angles(body, pose));
  const keys = Object.keys(all[0]).filter((key) => !SKIP.test(key));
  // Angles read with atan2 wrap at ±180° as an arm passes overhead or behind; a turn is not a jump.
  for (const key of keys) {
    for (let f = 1; f < all.length; f++) {
      const step = all[f][key] - all[f - 1][key];
      all[f][key] -= 2 * Math.PI * Math.round(step / (2 * Math.PI));
    }
  }
  const sides = ["L", "R"] as const;
  let shrug = 0;
  let wristFlex = 0;
  let wristDev = 0;
  let neck = 0;
  let trunk = 0;
  for (const a of all) {
    for (const side of sides) {
      shrug = Math.max(shrug, deg(a[`clavicle_${side}.elev`]) - clavicleRhythm(deg(a[`shoulder_${side}.elev`])));
      wristFlex = Math.max(wristFlex, Math.abs(deg(a[`wrist_${side}.flex`])));
      wristDev = Math.max(wristDev, Math.abs(deg(a[`wrist_${side}.dev`])));
    }
    neck = Math.max(neck, ...["flex", "bend", "twist"].map((m) => Math.abs(deg(a[`neck.${m}`]))));
    trunk = Math.max(
      trunk,
      Math.abs(deg(a["lumbar.bend"] + a["thoracic.bend"])),
      Math.abs(deg(a["lumbar.twist"] + a["thoracic.twist"])),
    );
  }
  let reversal = 0;
  let reversalAt = "";
  for (const phase of sequence.phases) {
    if (phase.name !== "lower" && phase.name !== "raise") continue;
    for (const key of keys) {
      const span = all.slice(phase.from, phase.to + 1);
      if (!span.every((a) => planeDefined(a, key))) continue;
      const back = deg(backTravel(span.map((a) => a[key])));
      if (back > reversal) [reversal, reversalAt] = [back, `${key}@${phase.name}`];
    }
  }
  let spike = 0;
  let spikeAt = "";
  let jump = 0;
  const count = all.length;
  for (const key of keys) {
    for (let f = 0; f < count; f++) {
      const prev = all[(f - 1 + count) % count];
      const at = all[f];
      const next = all[(f + 1) % count];
      if (![prev, at, next].every((a) => planeDefined(a, key))) continue;
      const off = Math.abs(deg(at[key] - (prev[key] + next[key]) / 2));
      if (off > spike) [spike, spikeAt] = [off, `${key}@f${f}`];
      jump = Math.max(jump, Math.abs(deg(next[key] - at[key])));
    }
  }
  const steady = (built.steady ?? []).map((read) => {
    const values = sequence.poses.map((pose) => read(fk(body, pose, frame)));
    return 1000 * (Math.max(...values) - Math.min(...values));
  });
  const slide = (sequence.grasps ?? []).map((grasp) => {
    const along = frames.map((f, i) => {
      const handle = graspHandleAt(grasp, sequence.props, sequence.propStates[i]);
      return gripCenter(body, f, grasp.side, grasp.grip, grasp.handle.radius).sub(handle.pos).dot(handle.axis);
    });
    return 1000 * (Math.max(...along) - Math.min(...along));
  });
  let mirror: number | null = null;
  let mirrorAt = "";
  if ((sequence.laterality ?? "bilateral") === "bilateral") {
    mirror = 0;
    const staggered = sequence.support.stance === "staggered";
    for (const key of keys) {
      if (!key.includes("_L.")) continue;
      if (staggered && /^(hip|knee|ankle)_/.test(key)) continue;
      const twin = key.replace("_L.", "_R.");
      all.forEach((a, f) => {
        if (!planeDefined(a, key) || !planeDefined(a, twin)) return;
        const off = Math.abs(deg(a[key] - a[twin]));
        if (off > mirror!) [mirror, mirrorAt] = [off, `${key.replace("_L", "")}@f${f}`];
      });
    }
  }
  return {
    id: sequence.id,
    seconds,
    shrug,
    wristFlex,
    wristDev,
    neck,
    trunk,
    reversal,
    reversalAt,
    spike,
    spikeAt,
    jump,
    steady,
    slide,
    mirror,
    mirrorAt,
  };
}

const reps = await generated(specs);
const results = reps.map((rep, i) => measure(rep, readPose(specs[i])?.seconds ?? Number.NaN));

const f1 = (v: number) => v.toFixed(1);
const list = (values: number[]) => (values.length ? values.map((v) => v.toFixed(0)).join("/") : "-");
console.log(
  ["exercise".padEnd(52), "secs", "shrug", "wFlex", "wDev", "neck", "trunk", "revers", "spike", "jump", "mirror", "steady(mm|mrad)", "slide(mm)"].join(" "),
);
for (const r of results) {
  console.log(
    [
      r.id.padEnd(52),
      f1(r.seconds).padStart(4),
      f1(r.shrug).padStart(5),
      f1(r.wristFlex).padStart(5),
      f1(r.wristDev).padStart(4),
      f1(r.neck).padStart(4),
      f1(r.trunk).padStart(5),
      f1(r.reversal).padStart(6),
      f1(r.spike).padStart(5),
      f1(r.jump).padStart(4),
      (r.mirror === null ? "-" : f1(r.mirror)).padStart(6),
      list(r.steady).padStart(15),
      list(r.slide).padStart(9),
      `  rev ${r.reversalAt}  spike ${r.spikeAt}${r.mirror ? `  mirror ${r.mirrorAt}` : ""}`,
    ].join(" "),
  );
}

type Numeric = "seconds" | "shrug" | "wristFlex" | "wristDev" | "neck" | "trunk" | "reversal" | "spike" | "jump";
const NUMERIC: Numeric[] = ["seconds", "shrug", "wristFlex", "wristDev", "neck", "trunk", "reversal", "spike", "jump"];
const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length / 2;
  return sorted.length % 2 ? sorted[Math.floor(mid)] : (sorted[mid - 1] + sorted[mid]) / 2;
};
const summary = (rows: Quality[]) => {
  const out: Record<string, { median: number; worst: number }> = {};
  for (const key of NUMERIC) {
    const values = rows.map((r) => r[key]);
    out[key] = { median: median(values), worst: Math.max(...values) };
  }
  for (const [key, pick] of [
    ["mirror", (r: Quality) => (r.mirror === null ? [] : [r.mirror])],
    ["steady", (r: Quality) => r.steady],
    ["slide", (r: Quality) => r.slide],
  ] as const) {
    const values = rows.flatMap(pick);
    out[key] = { median: values.length ? median(values) : 0, worst: values.length ? Math.max(...values) : 0 };
  }
  return out;
};
const now = summary(results);
console.log("\nmeasure        median    worst");
const before = compareWith ? (JSON.parse(readFileSync(compareWith, "utf8")) as Quality[]) : null;
const then = before ? summary(before.filter((r) => results.some((x) => x.id === r.id))) : null;
for (const [key, { median: m, worst: w }] of Object.entries(now)) {
  const was = then?.[key];
  console.log(
    `${key.padEnd(12)} ${f1(m).padStart(8)} ${f1(w).padStart(8)}${was ? `   (before ${f1(was.median)} / ${f1(was.worst)})` : ""}`,
  );
}
if (jsonOut) writeFileSync(jsonOut, JSON.stringify(results, null, 1));
