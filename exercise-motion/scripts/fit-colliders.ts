#!/usr/bin/env bun
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Quaternion, Vector3 } from "three";
import {
  BALL_LIMITS,
  contactKey,
  PALM_PLANE,
  CREASE_GIVE,
  createBody,
  createSkeleton,
  fk,
  makePose,
  selfCollisionPairs,
  selfGive,
  shoulderElevationLimit,
  type Body,
} from "../src/body";
import { HAND_GRIPS, type HandGrip } from "../src/contracts";
import { CLOSING_GRIPS } from "../src/grasp";
import { SkinPose } from "../viewer/figure";
import { decodeLifter, type LifterAsset } from "../viewer/lifter-asset";
import { newCrossings, TriBvh } from "../src/tri-bvh";

/**
 * Fits the solver's body capsules to the lifter's skinned mesh, so a pose the solver keeps clear is clear on what is
 * drawn. Each region's skin is gathered in its joint's frame over poses that cover the joints' ranges, and its capsules
 * are the smallest that leave all but a sliver of that skin inside them. Writes `src/body-fit.ts`; run it after
 * `figure-asset.ts` rebuilds the mesh. `--report` prints how far the skin lies outside the capsules now in use.
 *
 * A second pass (`--contacts`, run on its own process so it loads the capsules just written) sweeps parts into each
 * other and finds, for each pair, the capsule overlap that best splits the poses where their meshes press in past what
 * they give from those where they don't, and writes it to `src/body-contact.ts` as the solver's allowance for the
 * pair: capsules bound the skin, so how far they overlap is not how far the skin does.
 */

const MOTION_ROOT = join(import.meta.dir, "..");
const OUT = join(MOTION_ROOT, "src", "body-fit.ts");
const CONTACT_OUT = join(MOTION_ROOT, "src", "body-contact.ts");
const asset: LifterAsset = decodeLifter(new Uint8Array(readFileSync(join(MOTION_ROOT, "viewer/assets/lifter.bin"))).buffer as ArrayBuffer);

type V3 = [number, number, number];
interface Capsule {
  a: V3;
  b: V3;
  ra: number;
  rb: number;
  slack?: number;
}
interface Slot {
  id: string;
  init: Capsule;
  /**
   * `across` runs straight across the midline, `midline` lies on it, and a limb's is free. The trunk and the head are
   * held symmetric so the solver treats the left arm and the right alike, whatever the sampled poses lean toward.
   */
  shape?: "across" | "midline";
}
interface Group {
  /** The joint whose frame the capsules ride in. */
  frame: string;
  /** Rig joints whose skin the capsules bound: a vertex belongs to the joint that weighs most on it. */
  skin: string[];
  slots: Slot[];
  /**
   * A face the capsules may not reach past, in the frame: the sole a foot stands on, the palm's contact plane. A foot
   * planted on the floor or a hand flat on a bench sits on what is drawn, so these are held to it, not fitted.
   */
  flush?: (skeleton: Body) => { axis: 0 | 1 | 2; min: number };
}

const cap = (a: V3, b: V3, ra: number, rb = ra): Capsule => ({ a, b, ra, rb });

/**
 * The capsules of each region and where the fit starts from. The trunk and the head take more than one, since no
 * one capsule follows a ribcage with pecs on its front or a skull with a face; the limbs take one each, free to sit off
 * the bone and taper, since a thigh's muscle sits in front of the femur and a calf's behind the tibia.
 */
const GROUPS: Group[] = [
  {
    frame: "pelvis",
    skin: ["pelvis"],
    slots: [
      { id: "pelvis", shape: "across", init: cap([-0.06, 0.02, 0.02], [0.06, 0.02, 0.02], 0.1) },
      { id: "glutes", shape: "across", init: cap([-0.07, -0.01, -0.01], [0.07, -0.01, -0.01], 0.08) },
    ],
  },
  {
    frame: "lumbar",
    skin: ["lumbar"],
    slots: [
      { id: "abdomen", shape: "across", init: cap([-0.06, 0.02, 0.06], [0.06, 0.02, 0.06], 0.085) },
      { id: "belly", shape: "across", init: cap([-0.06, 0.11, 0.06], [0.06, 0.11, 0.06], 0.085) },
    ],
  },
  {
    frame: "thoracic",
    skin: ["thoracic", "clavicle_L", "clavicle_R"],
    slots: [
      { id: "chest", shape: "across", init: cap([-0.06, 0.09, 0.03], [0.06, 0.09, 0.03], 0.12) },
      { id: "pecs", shape: "across", init: cap([-0.07, 0.17, 0.06], [0.07, 0.17, 0.06], 0.1) },
      { id: "back", shape: "across", init: cap([-0.07, 0.2, -0.02], [0.07, 0.2, -0.02], 0.08) },
      { id: "girdle", shape: "across", init: cap([-0.11, 0.28, 0.0], [0.11, 0.28, 0.0], 0.07) },
    ],
  },
  {
    frame: "neck",
    skin: ["neck"],
    slots: [
      { id: "neck", shape: "midline", init: cap([0, 0.02, 0.0], [0, 0.09, 0.015], 0.06) },
      { id: "head", shape: "midline", init: cap([0, 0.15, 0.01], [0, 0.19, 0.01], 0.09) },
      { id: "face", shape: "midline", init: cap([0, 0.08, 0.07], [0, 0.17, 0.08], 0.05) },
    ],
  },
  {
    frame: "shoulder_L",
    skin: ["shoulder_L"],
    slots: [
      { id: "upperarm_L", init: cap([0, -0.05, 0], [0, -0.32, 0], 0.05, 0.04) },
      { id: "deltoid_L", init: cap([0.0, 0.0, 0.0], [0.0, -0.1, 0.0], 0.06, 0.05) },
    ],
  },
  {
    frame: "elbow_L",
    skin: ["elbow_L", "forearm_L"],
    slots: [{ id: "forearm_L", init: cap([0, 0, 0], [0, -0.26, 0], 0.045, 0.03) }],
  },
  {
    frame: "hip_L",
    skin: ["hip_L"],
    slots: [{ id: "thigh_L", init: cap([0, 0, 0.01], [0, -0.436, 0], 0.09, 0.06) }],
  },
  {
    frame: "knee_L",
    skin: ["knee_L"],
    slots: [{ id: "shank_L", init: cap([0, 0, -0.01], [0, -0.42, 0], 0.06, 0.04) }],
  },
  {
    frame: "wrist_L",
    skin: ["wrist_L"],
    // Two capsules across the palm, heel and knuckles: one along the fingers would have to be as wide as the palm.
    slots: [
      { id: "hand_L", init: cap([-0.012, -0.035, -0.035], [-0.012, -0.035, 0.035], 0.017) },
      { id: "metacarpals_L", init: cap([-0.012, -0.08, -0.04], [-0.012, -0.08, 0.04], 0.017) },
    ],
    flush: () => ({ axis: 0, min: -PALM_PLANE }),
  },
  {
    frame: "ankle_L",
    skin: ["ankle_L"],
    slots: [{ id: "foot_L", init: cap([0, -0.037, -0.025], [-0.004, -0.046, 0.125], 0.036, 0.027) }],
    flush: (skeleton) => ({ axis: 1, min: skeleton.anchors.heel_L.local.y }),
  },
  {
    frame: "toes_L",
    skin: ["toes_L"],
    slots: [{ id: "toes_L", init: cap([-0.006, -0.01, 0.008], [-0.014, -0.008, 0.064], 0.017, 0.013) }],
    // A millimetre above the sole, so flat toes never read as sunk into the floor.
    flush: (skeleton) => ({ axis: 1, min: skeleton.anchors.forefoot_L.local.y + 0.001 }),
  },
];

/** The palm, kept flush with its contact plane: a hand flat on a bench rests on it, so it is placed, not fitted. */
const FINGER_SLOTS: Slot[] = [
  { id: "fingers_L", init: cap([-0.035, -0.11, 0.02], [-0.035, -0.17, 0.02], 0.018) },
  { id: "fingersOuter_L", init: cap([-0.035, -0.11, -0.02], [-0.035, -0.16, -0.02], 0.016) },
  { id: "thumb_L", init: cap([-0.02, -0.04, 0.04], [-0.04, -0.09, 0.05], 0.014) },
];

/**
 * The fit's three costs, as the distance each is worth one unit at: skin outside every capsule, skin far from any
 * capsule's surface (a round capsule round a flat part buries its sides), and the capsules' volume, in litres. Skin
 * outside costs most: it is a clip the solver can't see. The deepest sliver of the skin's costs is dropped, since the
 * poses at the ends of the ranges crumple a few vertices at the joints that no capsule should chase.
 */
const OUTSIDE_SCALE = 0.003;
const SURFACE_SCALE = 0.015;
const LITRE_COST = 0.02;
const TRIM = 0.01;
/** `--quick` runs every step on a handful of points and writes nowhere: a check that the script works end to end. */
const QUICK = process.argv.includes("--quick");
/** How far short of the shallowest press a contact allowance may sit, in metres. */
const PRESS_SHORT = 0.01;
const POSES = QUICK ? 2 : 28;
const POINTS_PER_POSE = QUICK ? 60 : 450;

/** A fixed set of poses that spans every joint's range, the same on every run. */
function samplePoses(body: Body) {
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const poses = [makePose(body, {})];
  for (let i = 0; i < POSES; i++) {
    const hints: Record<string, number> = {};
    const within = (lo: number, hi: number) => lo + (hi - lo) * (0.05 + 0.9 * random());
    for (const [key, [lo, hi]] of Object.entries(BALL_LIMITS)) {
      const [joint, motion] = key.split(".");
      for (const side of joint === "hip" || joint === "shoulder" ? ["_L", "_R"] : [""]) hints[`${joint}${side}.${motion}`] = within(lo, hi);
    }
    for (const side of ["_L", "_R"]) {
      const plane = within(-90, 135);
      hints[`shoulder${side}.plane`] = plane;
      hints[`shoulder${side}.elev`] = within(0, shoulderElevationLimit(plane));
      hints[`elbow${side}.flex`] = within(0, 150);
      hints[`forearm${side}.pron`] = within(-85, 85);
      hints[`wrist${side}.flex`] = within(-85, 80);
      hints[`wrist${side}.dev`] = within(-30, 20);
      hints[`knee${side}.flex`] = within(0, 150);
      hints[`ankle${side}.dorsi`] = within(-45, 35);
      hints[`ankle${side}.inv`] = within(-20, 30);
      hints[`toes${side}.ext`] = within(-35, 75);
      hints[`clavicle${side}.elev`] = within(-10, 35);
      hints[`clavicle${side}.prot`] = within(-28, 25);
    }
    poses.push(makePose(body, hints));
  }
  return poses;
}

/** Each vertex's joint: the rig joint or finger bone that weighs most on it, finger bones numbered after the rig's. */
function dominantJoints() {
  const count = asset.positions.length / 3;
  const out = new Int32Array(count);
  for (let v = 0; v < count; v++) {
    let best = 0;
    for (let k = 1; k < 4; k++) if (asset.skinWeight[v * 4 + k] > asset.skinWeight[v * 4 + best]) best = k;
    out[v] = asset.skinIndex[v * 4 + best];
  }
  return out;
}

/** The skin of the joints named, in `frame`'s local coordinates, over every pose: a flat x,y,z list. */
function gatherSkin(body: Body, skin: SkinPose, poses: Float64Array[], joints: number[], frameJoint: number, finger = false, every = false) {
  const dominant = dominantJoints();
  const rig = body.joints.length;
  const members: number[] = [];
  for (let v = 0; v < dominant.length; v++) {
    const j = dominant[v];
    if (finger ? j >= rig && joints.includes(j) : joints.includes(j)) members.push(v);
  }
  const P = new Float32Array(asset.positions.length);
  const out: number[] = [];
  const inverse = new Quaternion();
  const p = new Vector3();
  const stride = every ? 1 : Math.max(1, Math.floor(members.length / POINTS_PER_POSE));
  for (const q of poses) {
    const frame = fk(body, q);
    skin.pose(frame);
    skin.skinned(P);
    inverse.copy(frame.rot[frameJoint]).invert();
    for (let i = 0; i < members.length; i += stride) {
      const v = members[i];
      p.set(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]).sub(frame.pos[frameJoint]).applyQuaternion(inverse);
      out.push(p.x, p.y, p.z);
    }
  }
  return Float64Array.from(out);
}

/** How far a point lies outside a capsule, as the solver measures it: from the segment, less the radius there. */
function outside(c: Capsule, x: number, y: number, z: number) {
  const dx = c.b[0] - c.a[0], dy = c.b[1] - c.a[1], dz = c.b[2] - c.a[2];
  const length2 = dx * dx + dy * dy + dz * dz;
  let t = length2 > 1e-12 ? ((x - c.a[0]) * dx + (y - c.a[1]) * dy + (z - c.a[2]) * dz) / length2 : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const ex = x - c.a[0] - t * dx, ey = y - c.a[1] - t * dy, ez = z - c.a[2] - t * dz;
  return Math.sqrt(ex * ex + ey * ey + ez * ez) - (c.ra + (c.rb - c.ra) * t);
}

const volume = (c: Capsule) => {
  const length = Math.hypot(c.b[0] - c.a[0], c.b[1] - c.a[1], c.b[2] - c.a[2]);
  return (Math.PI * length * (c.ra * c.ra + c.ra * c.rb + c.rb * c.rb)) / 3 + ((2 / 3) * Math.PI * (c.ra ** 3 + c.rb ** 3));
};

const SLOT_PARAMS = { across: 4, midline: 6, free: 8 } as const;
const shapeOf = (slot: Slot) => slot.shape ?? "free";

const pack = (slots: Slot[], caps: Capsule[]) =>
  caps.flatMap((c, i) => {
    const shape = shapeOf(slots[i]);
    if (shape === "across") return [Math.abs(c.b[0] - c.a[0]) / 2, (c.a[1] + c.b[1]) / 2, (c.a[2] + c.b[2]) / 2, (c.ra + c.rb) / 2];
    if (shape === "midline") return [c.a[1], c.a[2], c.b[1], c.b[2], c.ra, c.rb];
    return [...c.a, ...c.b, c.ra, c.rb];
  });
const unpack = (x: ArrayLike<number>, slots: Slot[]): Capsule[] => {
  let o = 0;
  const r = (v: number) => Math.max(0.004, v);
  return slots.map((slot) => {
    const shape = shapeOf(slot);
    const at = o;
    o += SLOT_PARAMS[shape];
    if (shape === "across") return cap([-x[at], x[at + 1], x[at + 2]], [x[at], x[at + 1], x[at + 2]], r(x[at + 3]));
    if (shape === "midline") return cap([0, x[at], x[at + 1]], [0, x[at + 2], x[at + 3]], r(x[at + 4]), r(x[at + 5]));
    return cap([x[at], x[at + 1], x[at + 2]], [x[at + 3], x[at + 4], x[at + 5]], r(x[at + 6]), r(x[at + 7]));
  });
};

function nearestOutside(caps: Capsule[], points: Float64Array, i: number) {
  let best = Infinity;
  for (const c of caps) best = Math.min(best, outside(c, points[i], points[i + 1], points[i + 2]));
  return best;
}

let scratch = new Float64Array(0);

/** The box the skin fills, in the frame, so a capsule thin enough to cost nothing can't reach out of the part. */
function skinBox(points: Float64Array) {
  const box: [number, number][] = [];
  for (let k = 0; k < 3; k++) {
    const values = Float64Array.from({ length: points.length / 3 }, (_, i) => points[i * 3 + k]).sort();
    box.push([values[0], values[values.length - 1]]);
  }
  return box;
}

function cost(caps: Capsule[], points: Float64Array, box: [number, number][], flush?: { axis: 0 | 1 | 2; min: number }) {
  const count = points.length / 3;
  if (scratch.length < count) scratch = new Float64Array(count);
  for (let p = 0; p < count; p++) {
    const i = p * 3;
    let out = Infinity;
    let surface = Infinity;
    for (const c of caps) {
      const d = outside(c, points[i], points[i + 1], points[i + 2]);
      if (d < out) out = d;
      if (Math.abs(d) < surface) surface = Math.abs(d);
    }
    scratch[p] = (Math.max(0, out) / OUTSIDE_SCALE) ** 2 + (surface / SURFACE_SCALE) ** 2;
  }
  const costs = scratch.subarray(0, count).sort();
  let sum = 0;
  const kept = Math.floor(count * (1 - TRIM));
  for (let p = 0; p < kept; p++) sum += costs[p];
  let litres = 0;
  for (const c of caps) litres += volume(c) * 1000;
  let past = 0;
  for (const c of caps)
    for (const [end, r] of [[c.a, c.ra], [c.b, c.rb]] as const)
      for (let k = 0; k < 3; k++) past += (Math.max(0, box[k][0] - (end[k] - r) - 0.01, end[k] + r - box[k][1] - 0.01) / 0.002) ** 2;
  if (flush)
    for (const c of caps)
      for (const [end, r] of [[c.a, c.ra], [c.b, c.rb]] as const) past += (Math.max(0, flush.min - (end[flush.axis] - r)) / 0.0005) ** 2;
  return sum / kept + LITRE_COST * litres + past;
}

function nelderMead(f: (x: number[]) => number, start: number[], scale: number, iterations: number) {
  const n = start.length;
  let simplex = [start, ...start.map((_, i) => start.map((v, j) => (i === j ? v + scale : v)))].map((x) => ({ x, f: f(x) }));
  for (let it = 0; it < iterations; it++) {
    simplex.sort((a, b) => a.f - b.f);
    const centroid = Array.from({ length: n }, () => 0);
    for (let k = 0; k < n; k++) for (let j = 0; j < n; j++) centroid[j] += simplex[k].x[j] / n;
    const worst = simplex[n];
    const along = (t: number) => centroid.map((c, j) => c + t * (worst.x[j] - c));
    const reflected = along(-1);
    const fr = f(reflected);
    if (fr < simplex[0].f) {
      const expanded = along(-2);
      const fe = f(expanded);
      simplex[n] = fe < fr ? { x: expanded, f: fe } : { x: reflected, f: fr };
    } else if (fr < simplex[n - 1].f) {
      simplex[n] = { x: reflected, f: fr };
    } else {
      const contracted = along(0.5);
      const fc = f(contracted);
      if (fc < worst.f) simplex[n] = { x: contracted, f: fc };
      else simplex = simplex.map((s, k) => (k === 0 ? s : { x: s.x.map((v, j) => simplex[0].x[j] + 0.5 * (v - simplex[0].x[j])), f: 0 })).map((s, k) => (k === 0 ? s : { x: s.x, f: f(s.x) }));
    }
  }
  simplex.sort((a, b) => a.f - b.f);
  return simplex[0];
}

function fit(slots: Slot[], points: Float64Array, flush?: { axis: 0 | 1 | 2; min: number }) {
  let x = pack(slots, slots.map((s) => s.init));
  const box = skinBox(points);
  let best = Infinity;
  for (const scale of [0.03, 0.015, 0.008, 0.004, 0.002]) {
    const result = nelderMead((v) => cost(unpack(v, slots), points, box, flush), x, scale, (QUICK ? 30 : 1500) * slots.length);
    x = result.x;
    best = result.f;
  }
  return { capsules: unpack(x, slots), cost: best };
}

function coverage(caps: Capsule[], points: Float64Array) {
  const out: number[] = [];
  for (let i = 0; i < points.length; i += 3) out.push(nearestOutside(caps, points, i));
  out.sort((a, b) => a - b);
  const at = (q: number) => out[Math.min(out.length - 1, Math.floor(q * out.length))];
  return { p50: at(0.5), p95: at(0.95), p99: at(0.99), max: out[out.length - 1] };
}

const mirror = (c: Capsule): Capsule => ({ ...c, a: [-c.a[0], c.a[1], c.a[2]], b: [-c.b[0], c.b[1], c.b[2]] });
const round = (v: number) => Math.round(v * 10000) / 10000;
const capText = (c: Capsule) =>
  `{ a: [${c.a.map(round).join(", ")}], b: [${c.b.map(round).join(", ")}], ra: ${round(c.ra)}, rb: ${round(c.rb)}${c.slack !== undefined ? `, slack: ${round(c.slack)}` : ""} }`;

/**
 * How far in from each capsule's surface the skin it bounds lies, on the median: what a check measuring equipment
 * against the capsule adds to the surfaces' give, so it measures against the skin, not the bound.
 */
function withSlack(caps: Capsule[], points: Float64Array): Capsule[] {
  const inset: number[][] = caps.map(() => []);
  for (let i = 0; i < points.length; i += 3) {
    let best = 0;
    let out = Infinity;
    caps.forEach((c, k) => {
      const d = outside(c, points[i], points[i + 1], points[i + 2]);
      if (d < out) [out, best] = [d, k];
    });
    inset[best].push(-out);
  }
  return caps.map((c, k) => {
    const sorted = inset[k].sort((x, y) => x - y);
    return { ...c, slack: sorted.length ? Math.max(0, sorted[Math.floor(sorted.length / 2)]) : 0 };
  });
}
const cm = (m: number) => (m * 100).toFixed(1).padStart(5);

/**
 * Anchors that name a place on the skin a goal or a check holds something to, each with the way out of the body it
 * is found along in its joint's frame: the anchor moves along that line to where it leaves the skin, so a bar held to
 * the chest or clear of the forehead is held to what is drawn. Contact points on pads (the sacrum, the upper back,
 * the bottom of the pelvis, the front of the thigh under a pulldown's pad) are left where they are: they stand for the
 * flesh that presses, which is not the skin straight out from them, and the specs that measure a bar against the legs
 * measure it from them.
 */
const SURFACE_ANCHORS: Record<string, { joint: string; from?: V3; out: V3 }> = {
  sternum: { joint: "thoracic", out: [0, 0, 1] },
  chestFront: { joint: "thoracic", out: [0, 0, 1] },
  belly: { joint: "lumbar", out: [0, 0, 1] },
  forehead: { joint: "neck", out: [0, 0, 1] },
};

/** Where each surface anchor leaves the skin at rest, in its joint's frame. */
function skinAnchors() {
  skin.setGrip("relaxed");
  const rest = fk(body, poses[0]);
  skin.pose(rest);
  const P = skin.skinned(new Float32Array(asset.positions.length));
  const bvh = new TriBvh(P, asset.indices);
  const hits = newCrossings();
  const out: Record<string, { joint: string; at: V3 }> = {};
  for (const [name, { joint, from, out: dir }] of Object.entries(SURFACE_ANCHORS)) {
    const j = index(joint);
    const local = from ? new Vector3(...from) : body.anchors[name]?.local.clone();
    if (!local) throw new Error(`No anchor ${name} to move onto the skin`);
    const d = new Vector3(...dir).normalize();
    const start = local.clone().applyQuaternion(rest.rot[j]).add(rest.pos[j]);
    const way = d.clone().applyQuaternion(rest.rot[j]);
    const origin = start.clone().addScaledVector(way, -0.15);
    hits.count = 0;
    bvh.crossings(origin.x, origin.y, origin.z, way.x, way.y, way.z, hits, 0, 0.3);
    let best = -1;
    for (let i = 0; i < hits.count; i++) if (hits.sign[i] > 0 && (best < 0 || Math.abs(hits.t[i] - 0.15) < Math.abs(hits.t[best] - 0.15))) best = i;
    if (best < 0) throw new Error(`The line out of ${name} never leaves the skin`);
    const moved = local.clone().addScaledVector(d, hits.t[best] - 0.15);
    out[name] = { joint, at: [round(moved.x), round(moved.y), round(moved.z)] };
    report.push(`anchor ${name.padEnd(16)} moved ${cm(hits.t[best] - 0.15)} cm onto the skin`);
  }
  return out;
}

function probeLines() {
  skin.setGrip("relaxed");
  const lines: string[] = [];
  for (const joint of body.joints) {
    if (joint.side === "R") continue;
    const points = gatherSkin(body, skin, poses, [joint.index], joint.index, false, true);
    if (points.length) lines.push(`  ${JSON.stringify(joint.name)}: ${JSON.stringify(extremes(points))},`);
  }
  return lines;
}

/** Directions spread evenly over the sphere, for the skin's extreme points. */
const SPHERE = Array.from({ length: 160 }, (_, i) => {
  const y = 1 - (2 * (i + 0.5)) / 160;
  const r = Math.sqrt(1 - y * y);
  const phi = i * Math.PI * (3 - Math.sqrt(5));
  return new Vector3(r * Math.cos(phi), y, r * Math.sin(phi));
});

/**
 * The skin's outermost points round each joint, in its frame, over every pose: whichever way the joint is turned, its
 * lowest skin is one of them, so the solver keeps the drawn body off the floor by these few points.
 */
function extremes(points: Float64Array) {
  const keep = new Set<number>();
  for (const d of SPHERE) {
    let best = -1;
    let most = -Infinity;
    for (let i = 0; i < points.length; i += 3) {
      const along = points[i] * d.x + points[i + 1] * d.y + points[i + 2] * d.z;
      if (along > most) {
        most = along;
        best = i;
      }
    }
    keep.add(best);
  }
  return [...keep].sort((a, b) => a - b).map((i): V3 => [round(points[i]), round(points[i + 1]), round(points[i + 2])]);
}

const body = createSkeleton();
const skin = new SkinPose(asset, body);
const poses = samplePoses(body);
const index = (name: string) => {
  const j = body.index[name];
  if (j === undefined) throw new Error(`Unknown joint ${name}`);
  return j;
};

if (process.argv.includes("--contacts")) {
  await calibrateContacts();
  process.exit(0);
}

if (process.argv.includes("--report")) {
  const inUse = createBody();
  skin.setGrip("relaxed");
  console.log("Skin outside the capsules now in use (cm), over", poses.length, "poses: p50 p95 p99 max");
  for (const group of GROUPS) {
    const points = gatherSkin(body, skin, poses, group.skin.map(index), index(group.frame));
    const ids = inUse.colliders.filter((c) => c.joint === index(group.frame) && c.visible);
    const caps = ids.map((c) => cap(c.a.toArray() as V3, c.b.toArray() as V3, c.ra, c.rb));
    const s = coverage(caps, points);
    console.log(`${group.frame.padEnd(12)} ${ids.map((c) => c.id).join("+").padEnd(28)} ${cm(s.p50)} ${cm(s.p95)} ${cm(s.p99)} ${cm(s.max)}`);
  }
  process.exit(0);
}

/** `--only lumbar,neck` fits those groups alone and prints them without writing, for trying a change quickly. */
const only = process.argv.includes("--only") ? process.argv[process.argv.indexOf("--only") + 1].split(",") : null;
const fitted: Record<string, Capsule> = {};
const report: string[] = [];
for (const group of GROUPS.filter((g) => !only || only.includes(g.frame))) {
  skin.setGrip("relaxed");
  const points = gatherSkin(body, skin, poses, group.skin.map(index), index(group.frame));
  const { capsules } = fit(group.slots, points, group.flush?.(body));
  const s = coverage(capsules, points);
  withSlack(capsules, points).forEach((capsule, i) => {
    const slot = group.slots[i];
    fitted[slot.id] = capsule;
    if (slot.id.endsWith("_L")) fitted[slot.id.replace(/_L$/, "_R")] = mirror(capsule);
  });
  report.push(`${group.frame.padEnd(12)} ${group.slots.map((s) => s.id).join("+").padEnd(28)} ${cm(s.p50)} ${cm(s.p95)} ${cm(s.p99)} ${cm(s.max)}`);
}

if (only) {
  for (const line of report) console.log(line);
  for (const [id, c] of Object.entries(fitted)) console.log(id, capText(c));
  process.exit(0);
}

/**
 * The fingers by grip, in the wrist's frame. A grip that closes on a handle wraps a cylinder of the handle's radius, so
 * it is fitted at two radii and read between them.
 */
const fingerJoints = asset.fingers.map((bone, i) => (bone.side === "L" ? body.joints.length + i : -1)).filter((j) => j >= 0);
const RADII = [0.0135, 0.022];
const FLAT_GRIPS = new Set<HandGrip>(["flat-floor"]);
const fingers: Record<string, { at: number; capsules: Capsule[] }[]> = {};
const fingerProbes: Record<string, { at: number; points: V3[] }[]> = {};
for (const grip of HAND_GRIPS as readonly HandGrip[]) {
  const radii = CLOSING_GRIPS.has(grip) ? RADII : [0];
  fingers[grip] = radii.map((radius) => {
    skin.setGrip(radius ? { L: grip, R: grip, radiusL: radius, radiusR: radius } : grip);
    const points = gatherSkin(body, skin, [poses[0]], fingerJoints, index("wrist_L"), true);
    // Fingers laid flat on a bench or the floor rest on the palm's plane with it.
    const { capsules } = fit(FINGER_SLOTS, points, FLAT_GRIPS.has(grip) ? { axis: 0, min: -PALM_PLANE } : undefined);
    const all = gatherSkin(body, skin, [poses[0]], fingerJoints, index("wrist_L"), true, true);
    (fingerProbes[grip] ??= []).push({ at: radius, points: extremes(all) });
    const s = coverage(capsules, points);
    report.push(`fingers ${grip}${radius ? ` r=${radius}` : ""}`.padEnd(41) + ` ${cm(s.p50)} ${cm(s.p95)} ${cm(s.p99)} ${cm(s.max)}`);
    return { at: radius, capsules: withSlack(capsules, points) };
  });
}

/**
 * Where a limb folding on itself stops being a fold: the overlap of the stand-in capsules (`foreFold` on the upper arm,
 * `calfFold` on the thigh, as `body.ts` cuts them from the fitted ones) at the last angle before the mesh's own fold
 * passes what `CREASE_GIVE` allows, swept through the joint with the limb's root in a few positions.
 */
async function calibrateFolds() {
  const { skinFindings } = await import("../src/skin-collision");
  const part = (c: Capsule, from: number, to: number) => {
    const at = (t: number): V3 => [0, 1, 2].map((i) => c.a[i] + (c.b[i] - c.a[i]) * t) as V3;
    return cap(at(from), at(to), c.ra + (c.rb - c.ra) * from, c.ra + (c.rb - c.ra) * to);
  };
  const folds: {
    key: string;
    mesh: string;
    give: number;
    a: { joint: string; capsule: Capsule };
    b: { joint: string; capsule: Capsule };
    roots: Record<string, number>[];
    sweep: (angle: number) => Record<string, number>;
    range: [number, number];
  }[] = [
    {
      key: "foreFold upperarm",
      mesh: "forearm_L|upperarm_L",
      give: CREASE_GIVE["forearm upperarm"],
      a: { joint: "elbow_L", capsule: part(fitted.forearm_L, 0.3, 1) },
      b: { joint: "shoulder_L", capsule: fitted.upperarm_L },
      roots: [{}, { "shoulder_L.elev": 90, "shoulder_L.plane": 90 }, { "shoulder_L.elev": 150, "shoulder_L.plane": 60 }, { "shoulder_L.elev": 40, "shoulder_L.plane": 0, "forearm_L.pron": 80 }],
      sweep: (flex: number) => ({ "elbow_L.flex": flex }),
      range: [60, 150],
    },
    {
      key: "calfFold thigh",
      mesh: "shank_L|thigh_L",
      give: CREASE_GIVE["shank thigh"],
      a: { joint: "knee_L", capsule: part(fitted.shank_L, 0.15, 0.75) },
      b: { joint: "hip_L", capsule: fitted.thigh_L },
      roots: [{}, { "hip_L.flex": 60 }, { "hip_L.flex": 110 }, { "hip_L.flex": 90, "hip_L.abd": 30 }],
      sweep: (flex: number) => ({ "knee_L.flex": flex }),
      range: [60, 150],
    },
  ];
  const out: Record<string, number> = {};
  const world = (c: Capsule, frame: ReturnType<typeof fk>, joint: number) =>
    [c.a, c.b].map((p) => new Vector3(...p).applyQuaternion(frame.rot[joint]).add(frame.pos[joint]));
  for (const fold of folds) {
    let tolerance = Infinity;
    for (const root of fold.roots) {
      let last = -Infinity;
      for (let angle = fold.range[0]; angle <= fold.range[1]; angle += QUICK ? 45 : 5) {
        const q = makePose(body, { ...root, ...fold.sweep(angle) });
        const frame = fk(body, q);
        const sequence = { poses: [Array.from(q)], phases: [], grips: "relaxed", props: [], propStates: [[]], glb: [] };
        const findings = await skinFindings(body, sequence as never, { frames: [frame] } as never, { frameStride: 1 });
        const depth = findings.find((f) => f.kind === "self" && `${f.part}|${f.into}` === fold.mesh)?.depth ?? 0;
        const [a0, a1] = world(fold.a.capsule, frame, index(fold.a.joint));
        const [b0, b1] = world(fold.b.capsule, frame, index(fold.b.joint));
        const overlap = capsuleOverlap(a0, a1, fold.a.capsule, b0, b1, fold.b.capsule);
        if (depth > fold.give) break;
        last = overlap;
      }
      tolerance = Math.min(tolerance, last);
    }
    out[fold.key] = round(tolerance);
    report.push(`fold ${fold.key.padEnd(20)} capsules may overlap ${cm(tolerance)} cm before the mesh passes ${cm(fold.give)} cm`);
  }
  return out;
}

function capsuleOverlap(a0: Vector3, a1: Vector3, a: Capsule, b0: Vector3, b1: Vector3, b: Capsule) {
  let best = -Infinity;
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    const p = a0.clone().lerp(a1, t);
    const local = cap([p.x, p.y, p.z], [p.x, p.y, p.z], 0, 0);
    const d = outside({ ...b, a: [b0.x, b0.y, b0.z], b: [b1.x, b1.y, b1.z] }, local.a[0], local.a[1], local.a[2]);
    best = Math.max(best, a.ra + (a.rb - a.ra) * t - d);
  }
  return best;
}

/**
 * Motions that press one part into another from clear of it, a step at a time: an arm brought in to the side, a forearm
 * turned in across the belly, a knee drawn up to the chest. Left side; the right is its mirror.
 */
function contactSweeps(): Record<string, number>[][] {
  const sweep = (root: Record<string, number>, key: string, from: number, to: number, step: number) => {
    const out: Record<string, number>[] = [];
    for (let k = 0; k <= Math.round(Math.abs(to - from) / step); k++) out.push({ ...root, [key]: from + Math.sign(to - from) * step * k });
    return out;
  };
  const armIn = { "shoulder_L.plane": 0 };
  return [
    sweep({ ...armIn, "elbow_L.flex": 5 }, "shoulder_L.elev", 35, -12, 2.5),
    sweep({ ...armIn, "elbow_L.flex": 90 }, "shoulder_L.elev", 40, -12, 2.5),
    sweep({ ...armIn, "elbow_L.flex": 5, "shoulder_L.twist": 60 }, "shoulder_L.elev", 35, -12, 2.5),
    sweep({ "shoulder_L.plane": 90, "shoulder_L.elev": 15, "elbow_L.flex": 90 }, "shoulder_L.twist", 0, 100, 5),
    sweep({ "shoulder_L.plane": 90, "shoulder_L.elev": 15, "elbow_L.flex": 90 }, "shoulder_L.twist", 0, -100, 5),
    sweep({ "shoulder_L.plane": 90, "shoulder_L.elev": 30, "elbow_L.flex": 140 }, "shoulder_L.twist", 0, 100, 5),
    sweep({ "shoulder_L.plane": 90, "shoulder_L.elev": 30, "elbow_L.flex": 140 }, "shoulder_L.twist", 0, -100, 5),
    sweep({ "shoulder_L.plane": 0, "shoulder_L.elev": 20, "elbow_L.flex": 100 }, "shoulder_L.twist", 0, -100, 5),
    sweep({ "shoulder_L.plane": 0, "shoulder_L.elev": 5, "elbow_L.flex": 90 }, "shoulder_L.twist", 0, -100, 5),
    sweep({}, "hip_L.abd", 20, -25, 2.5),
    sweep({ "knee_L.flex": 90 }, "hip_L.flex", 60, 125, 5),
    sweep({ "knee_L.flex": 90, "lumbar.flex": 30, "thoracic.flex": 20 }, "hip_L.flex", 50, 125, 5),
    sweep({ "knee_L.flex": 140, "hip_L.flex": 90 }, "hip_L.abd", 30, -25, 5),
  ];
}

async function calibrateContacts() {
  const { skinFindings } = await import("../src/skin-collision");
  const fresh = createBody();
  const { newCapsules, capsulesInWorld, capsulePenetration } = await import("../src/solver");
  const capsules = newCapsules(fresh);
  const folds = new Set(["foreFold", "calfFold"]);
  const pairs = selfCollisionPairs(fresh).filter(([i, j]) => ![i, j].some((k) => folds.has(fresh.colliders[k].id.replace(/_[LR]$/, ""))));
  const meshKey = (i: number, j: number) => [fresh.colliders[i].region, fresh.colliders[j].region].sort().join("|");
  const byMesh = new Map<string, [number, number][]>();
  for (const [i, j] of pairs) {
    const key = meshKey(i, j);
    if (!byMesh.has(key)) byMesh.set(key, []);
    byMesh.get(key)!.push([i, j]);
  }
  const point = new Vector3();
  const closest = new Vector3();
  const segment = new Vector3();
  /** How far a point lies outside a capsule's surface, negative inside. */
  const outside = (k: number) => {
    const c = fresh.colliders[k];
    segment.subVectors(capsules.b[k], capsules.a[k]);
    const t = Math.min(1, Math.max(0, point.clone().sub(capsules.a[k]).dot(segment) / Math.max(segment.lengthSq(), 1e-12)));
    closest.copy(capsules.a[k]).addScaledVector(segment, t);
    return point.distanceTo(closest) - (c.ra + (c.rb - c.ra) * t);
  };
  // Every step of every sweep is a sample for each capsule pair: how far the two overlap, and whether the meshes pressed
  // in past what they give between them. A press counts against the pairs most of its sunk skin lies between; the
  // pair's other capsules (a forearm by the belly while the press is by the pecs) say nothing either way there.
  const samples = new Map<string, { overlap: number; pressed: boolean }[]>();
  const regionsOf = new Map<string, [string, string]>();
  const unmodelled = new Set<string>();
  for (const steps of contactSweeps()) {
    const sweep = new Map<string, { overlap: number; pressed: boolean | null }[]>();
    for (const hints of steps) {
      const q = makePose(fresh, hints as never);
      const frame = fk(fresh, q);
      const sequence = { poses: [Array.from(q)], phases: [], grips: "relaxed", props: [], propStates: [[]], glb: [] };
      const findings = await skinFindings(fresh, sequence as never, { frames: [frame] } as never, { frameStride: 1 });
      const pressed = new Map(findings.filter((f) => f.kind === "self").map((f) => [`${f.part}|${f.into}`, f.sunk ?? []]));
      capsulesInWorld(fresh, frame, capsules);
      // Both sides' pairs share a key; the deepest of them speaks for the step.
      const step = new Map<string, { overlap: number; pressed: boolean | null }>();
      for (const [key, members] of byMesh) {
        const sunk = pressed.get(key);
        const votes = members.map(() => 0);
        for (const at of sunk ?? []) {
          point.set(...at);
          let best = 0;
          let bestScore = Infinity;
          members.forEach(([i, j], m) => {
            const score = Math.max(outside(i), outside(j));
            if (score < bestScore) [best, bestScore] = [m, score];
          });
          votes[best]++;
        }
        const most = Math.max(...votes);
        members.forEach(([i, j], m) => {
          const contact = contactKey(fresh.colliders[i].id, fresh.colliders[j].id);
          regionsOf.set(contact, [fresh.colliders[i].region, fresh.colliders[j].region]);
          const overlap = capsulePenetration(fresh, capsules, i, j);
          const mine = !sunk ? false : votes[m] > 0 && votes[m] >= most / 3 ? true : null;
          const seen = step.get(contact);
          if (!seen) step.set(contact, { overlap, pressed: mine });
          else {
            seen.overlap = Math.max(seen.overlap, overlap);
            seen.pressed = seen.pressed || mine ? true : seen.pressed === null || mine === null ? null : false;
          }
        });
      }
      for (const [contact, sample] of step) {
        if (!sweep.has(contact)) sweep.set(contact, []);
        sweep.get(contact)!.push(sample);
      }
      if (QUICK) break;
    }
    for (const [contact, list] of sweep) {
      const range = Math.max(...list.map((x) => x.overlap)) - Math.min(...list.map((x) => x.overlap));
      for (const sample of list) {
        if (sample.pressed === null) continue;
        // The mesh names skin by the bone that moves it most, so a hand on the pecs by the armpit reads as on the upper
        // arm. Only a press the pair's capsules moved on, and nearly meet at, is theirs.
        if (sample.pressed && (range < 0.005 || sample.overlap < -0.01)) {
          unmodelled.add(contact);
          continue;
        }
        if (!samples.has(contact)) samples.set(contact, []);
        samples.get(contact)!.push({ overlap: sample.overlap, pressed: sample.pressed });
      }
    }
  }
  // The allowance is the overlap that best splits the samples the mesh passed from those it pressed into, at the
  // deepest the mesh passed: between that and the shallowest it pressed into, nothing says which it would be. A sweep
  // can step from clear straight into a press (a relaxed hand already presses the thigh at rest), so the allowance
  // stays within PRESS_SHORT of the shallowest press. A pair the mesh never pressed may overlap as deep as the sweeps
  // took it, or what its flesh gives if that is more.
  const measured = new Map<string, number>();
  const misread = new Map<string, number>();
  for (const [contact, list] of samples) {
    const [ra, rb] = regionsOf.get(contact)!;
    const give = selfGive(ra, rb);
    list.sort((x, y) => x.overlap - y.overlap);
    if (!list.some((x) => x.pressed)) {
      const deepest = list[list.length - 1].overlap;
      if (deepest > give) measured.set(contact, deepest);
      misread.set(contact, 0);
      continue;
    }
    let best = { errors: Infinity, at: 0 };
    for (let split = 0; split <= list.length; split++) {
      let errors = 0;
      for (let i = 0; i < list.length; i++) if ((i < split) === list[i].pressed) errors++;
      if (errors < best.errors) best = { errors, at: split };
    }
    const shallowest = list.find((x, i) => i >= best.at && x.pressed)?.overlap ?? list[0].overlap;
    measured.set(contact, Math.max(best.at > 0 ? list[best.at - 1].overlap : -Infinity, shallowest - PRESS_SHORT));
    misread.set(contact, best.errors / list.length);
  }
  const lines = [
    "// Generated by scripts/fit-colliders.ts --contacts. Do not edit; run the script again.",
    "",
    "/**",
    " * How far two of the body's capsules may overlap, by `contactKey` of their ids: the deepest overlap at which the meshes",
    " * between them still don't press in past what they give, among the poses that best split those that do from those",
    " * that don't, or as deep as the sweeps took a pair the meshes never pressed. Pairs not listed fall back to what their",
    " * flesh gives.",
    " */",
    "export const CONTACTS: Record<string, number> = {",
    ...[...measured].sort(([a], [b]) => a.localeCompare(b)).map(([key, value]) => `  ${JSON.stringify(key)}: ${round(value)},`),
    "};",
    "",
  ];
  if (!QUICK) writeFileSync(CONTACT_OUT, lines.join("\n"));
  console.log(`Mesh presses no capsule pair moved on, dropped: ${[...unmodelled].join(", ") || "none"}`);
  console.log("Capsule overlap allowed before the mesh presses in past its give (cm), and the share of samples it misreads:");
  for (const [key, value] of [...measured].sort(([a], [b]) => a.localeCompare(b))) {
    const give = selfGive(...regionsOf.get(key)!);
    console.log(`  ${key.padEnd(28)} ${cm(value)}   give ${cm(give)}   misread ${Math.round(misread.get(key)! * 100)}% of ${samples.get(key)!.length}`);
  }
}

const foldTolerances = await calibrateFolds();

const lines = [
  "// Generated by scripts/fit-colliders.ts from viewer/assets/lifter.bin. Do not edit; run the script again.",
  "",
  "export interface FittedCapsule {",
  "  a: [number, number, number];",
  "  b: [number, number, number];",
  "  ra: number;",
  "  rb: number;",
  "  /** How far in from the surface the skin it bounds lies, on the median. */",
  "  slack: number;",
  "}",
  "",
  "/** Each body capsule in its joint's frame, fitted to the skin over poses that span the joints' ranges. */",
  "export const FITTED: Record<string, FittedCapsule> = {",
  ...Object.entries(fitted).map(([id, c]) => `  ${JSON.stringify(id)}: ${capText(c)},`),
  "};",
  "",
  "/** The left hand's finger and thumb capsules by grip, in the wrist's frame; a closing grip at each handle radius fitted. */",
  "export const FINGERS: Record<string, { at: number; capsules: FittedCapsule[] }[]> = {",
  ...Object.entries(fingers).map(
    ([grip, fits]) => `  ${JSON.stringify(grip)}: [${fits.map((f) => `{ at: ${f.at}, capsules: [${f.capsules.map(capText).join(", ")}] }`).join(", ")}],`,
  ),
  "};",
  "",
  "/** Surface anchors moved onto the skin at rest, in their joints' frames; left side only for a sided anchor. */",
  "export const SKIN_ANCHORS: Record<string, { joint: string; at: [number, number, number] }> = {",
  ...Object.entries(skinAnchors()).map(([name, p]) => `  ${JSON.stringify(name)}: { joint: ${JSON.stringify(p.joint)}, at: [${p.at.join(", ")}] },`),
  "};",
  "",
  "/** The skin's outermost points round each rig joint over the sampled poses, in its frame; left side only. */",
  "export const PROBES: Record<string, [number, number, number][]> = {",
  ...probeLines(),
  "};",
  "",
  "/** How far the stand-in capsules of a limb folding on itself may overlap before its mesh fold is too deep. */",
  "export const FOLDS: Record<string, number> = {",
  ...Object.entries(foldTolerances).map(([key, value]) => `  ${JSON.stringify(key)}: ${value},`),
  "};",
  "",
  "/** The same for the fingers by grip, in the wrist's frame, at each radius the finger capsules were fitted at. */",
  "export const FINGER_PROBES: Record<string, { at: number; points: [number, number, number][] }[]> = {",
  ...Object.entries(fingerProbes).map(
    ([grip, fits]) => `  ${JSON.stringify(grip)}: [${fits.map((f) => `{ at: ${f.at}, points: ${JSON.stringify(f.points)} }`).join(", ")}],`,
  ),
  "};",
  "",
];
if (!QUICK) writeFileSync(OUT, lines.join("\n"));
else console.log("--quick: nothing written");
console.log("Skin outside the fitted capsules (cm): p50 p95 p99 max");
for (const line of report) console.log(line);
if (!QUICK) {
  console.log(`Wrote ${OUT}`);
  const contacts = Bun.spawnSync([process.execPath, import.meta.path, "--contacts"], { stdout: "inherit", stderr: "inherit" });
  if (contacts.exitCode !== 0) throw new Error("The contact pass failed");
}
