import { Matrix4, Quaternion, Vector3 } from "three";
import { anchorPoint, worldPoint, type Body, type Frame } from "./body";
import type { Contact, LoadAttachment } from "./exercise";
import type { PadSurface, PropState, TetherDef, TetherState } from "./equipment";
import { carried, type LiveProps } from "./grasp";
import { machineSpec, type MachineInstance } from "./machines/core";
import type { Vec3 } from "./math";
import type { Goal } from "./solver";

/** How far a pad presses into the soft tissue it rests on, in metres, as `restOnPlane` takes it. */
const PAD_SINK = 0.008;
/** How many states a pad's face is read at across its part's range. */
const SAMPLES = 64;

type NumericKey<S> = { [K in keyof S]: S[K] extends number ? K : never }[keyof S] & string;

/** A point on the skin no anchor names: `local` in `joint`'s frame, as anchors are given in `body.ts`. */
export interface SkinPoint {
  joint: string;
  local: Vec3;
}

/** Where a limb meets a pad: one skin point, or two along the same side of a limb, which the pad may roll between. */
export type LimbContact = string | SkinPoint | [string | SkinPoint, string | SkinPoint];

/** Reads a skin point (an anchor's name or a `SkinPoint`) into `out` for a frame. */
export function skinPoint(body: Body, point: string | SkinPoint): (frame: Frame, out: Vector3) => Vector3 {
  if (typeof point === "string") {
    if (!body.anchors[point]) throw new Error(`unknown anchor "${point}"`);
    return (frame, out) => anchorPoint(body, frame, point, out);
  }
  const joint = body.index[point.joint];
  if (joint === undefined) throw new Error(`unknown joint "${point.joint}"`);
  const local = new Vector3(...point.local);
  return (frame, out) => worldPoint(frame, joint, local, out);
}

/** The range of one state of a machine: what its `normalize` clamps that state to, or `range` when it clamps nothing. */
export function stateRange<S extends object>(machine: MachineInstance<S>, state: NumericKey<S>, range?: [number, number]): [number, number] {
  if (range) return range;
  const lo = machine.at({ [state]: -1e9 } as Partial<S>).state[state] as number;
  const hi = machine.at({ [state]: 1e9 } as Partial<S>).state[state] as number;
  if (lo <= -1e8 || hi >= 1e8) throw new Error(`${machine.id}: state "${state}" has no stops; pass its range`);
  return [lo, hi];
}

/** A machine's pad as it sits with one state set, the rest as the machine stands. */
function padAt<S extends object>(machine: MachineInstance<S>, pad: string, state: NumericKey<S>, value: number): PadSurface {
  const surface = machine.at({ [state]: value } as Partial<S>).surfaces?.[pad];
  if (!surface) throw new Error(`${machine.id}: no surface "${pad}" (has ${Object.keys(machine.surfaces ?? {}).join(", ")})`);
  return surface;
}

const a = new Vector3();
const b = new Vector3();
const d = new Vector3();
const w = new Vector3();

/** Distance from the line through `c` along unit `u` to the segment `p`–`q`. */
function lineToSegment(c: Vector3, u: Vector3, p: Vector3, q: Vector3) {
  d.subVectors(q, p);
  w.subVectors(p, c);
  const dd = d.dot(d);
  const du = d.dot(u);
  const wu = w.dot(u);
  const wd = w.dot(d);
  const den = dd - du * du;
  // Along the segment, the parameter of the point nearest the line; the line itself is unbounded.
  let t = den > 1e-12 ? (du * wu - wd) / den : 0;
  t = Math.min(1, Math.max(0, t));
  a.copy(p).addScaledVector(d, t).sub(c);
  return a.addScaledVector(u, -a.dot(u)).length();
}

const axis = new Vector3();

/**
 * How far a limb is in front of a pad's face, in metres, less what the pad presses in: 0 in contact, positive with a
 * gap, negative when the pad sinks in deeper. A flat face is a plane; a roller (`radius`) is a cylinder whose axis
 * runs across the face, square to `up` and `normal`.
 */
function gapToPad(o: Vector3, n: Vector3, up: Vector3, radius: number, p: Vector3, q: Vector3 | null, sink: number) {
  if (!radius) {
    const gp = b.subVectors(p, o).dot(n);
    return (q ? Math.min(gp, b.subVectors(q, o).dot(n)) : gp) + sink;
  }
  axis.crossVectors(up, n).normalize();
  const c = b.copy(o).addScaledVector(n, -radius);
  if (q) return lineToSegment(c, axis, p, q) - radius + sink;
  a.subVectors(p, c);
  return a.addScaledVector(axis, -a.dot(axis)).length() - radius + sink;
}

/**
 * The state of a moving part that keeps its pad on a limb: a leg extension's lever from the shin under its roller,
 * a hack squat's carriage from the shoulders under its pads, an assisted dip's platform from the knees on it. Drive
 * the machine with it, as `handOnLever` drives an arm from the hand, and the limb then sets how far the part has
 * moved. `pad` is a surface on the moving part and `state` the machine state that moves it; the face is read at
 * every state across the part's range (the stops `normalize` clamps it to), so a lever, a carriage, a parallelogram
 * that keeps a pad level or a cam all follow the same way. `on` is one skin point the face rests on (an anchor or a
 * `SkinPoint`), or two along one side of the limb, when the pad rolls along it (`["kneeFront_L", "shinFront_L"]`).
 * Where the face could meet the limb at more than one state, the one with the limb nearest the face's origin wins.
 */
export function padOnLimb<S extends object>(
  body: Body,
  machine: MachineInstance<S>,
  pad: string,
  state: NumericKey<S>,
  on: LimbContact,
  options: { range?: [number, number]; sink?: number } = {},
): (frame: Frame) => number {
  const [lo, hi] = stateRange(machine, state, options.range);
  const sink = options.sink ?? PAD_SINK;
  const [first, second] = Array.isArray(on) ? on.map((point) => skinPoint(body, point)) : [skinPoint(body, on), null];
  const values = sampleRange([lo, hi]);
  const origins: Vector3[] = [];
  const normals: Vector3[] = [];
  const ups: Vector3[] = [];
  let radius = 0;
  for (let i = 0; i < SAMPLES; i++) {
    const s = padAt(machine, pad, state, values[i]);
    origins.push(new Vector3(...s.origin));
    normals.push(new Vector3(...s.normal));
    ups.push(new Vector3(...s.up));
    radius = s.radius ?? 0;
  }
  if (origins[0].distanceTo(origins[SAMPLES - 1]) < 1e-4 && normals[0].distanceTo(normals[SAMPLES - 1]) < 1e-4) {
    throw new Error(`${machine.id}: surface "${pad}" doesn't move with "${state}"; is it on the node that state drives?`);
  }
  const p = new Vector3();
  const q = new Vector3();
  const near = new Vector3();
  return follow(
    values,
    origins,
    (i) => gapToPad(origins[i], normals[i], ups[i], radius, p, second ? q : null, sink),
    (at) => (second ? Math.min(near.copy(at).distanceTo(p), near.copy(at).distanceTo(q)) : at.distanceTo(p)),
    (frame) => {
      first(frame, p);
      if (second) second(frame, q);
    },
  );
}

/**
 * Solves a moving part's state from the body every frame: `gap(i)` is how far from contact the body is with the part
 * at sample `i`, and where it crosses zero is the state. Of several crossings the one whose sampled point lies
 * nearest the body (`off`) wins; with none, the part stays at the sample nearest contact, on a stop.
 */
function follow(
  values: Float64Array,
  points: Vector3[],
  gap: (i: number) => number,
  off: (at: Vector3, value: number) => number,
  read: (frame: Frame) => void,
): (frame: Frame) => number {
  const gaps = new Float64Array(values.length);
  const mid = new Vector3();
  return (frame) => {
    read(frame);
    for (let i = 0; i < values.length; i++) gaps[i] = gap(i);
    let best = NaN;
    let bestOff = Infinity;
    for (let i = 0; i + 1 < values.length; i++) {
      const g0 = gaps[i];
      const g1 = gaps[i + 1];
      if ((g0 > 0 && g1 > 0) || (g0 < 0 && g1 < 0) || g0 === g1) continue;
      const t = g0 / (g0 - g1);
      const value = values[i] + (values[i + 1] - values[i]) * t;
      const distance = off(mid.lerpVectors(points[i], points[i + 1], t), value);
      if (distance < bestOff) {
        bestOff = distance;
        best = value;
      }
    }
    if (!Number.isNaN(best)) return best;
    let nearest = 0;
    for (let i = 1; i < values.length; i++) if (Math.abs(gaps[i]) < Math.abs(gaps[nearest])) nearest = i;
    return values[nearest];
  };
}

/** Samples a state's range: `SAMPLES` values from one stop to the other. */
function sampleRange([lo, hi]: [number, number]) {
  return Float64Array.from({ length: SAMPLES }, (_, i) => lo + ((hi - lo) * i) / (SAMPLES - 1));
}

/** Where point `key` of a machine (`m.point`) is with one state set. */
function pointAt<S extends object>(machine: MachineInstance<S>, key: string, state: NumericKey<S>, value: number): Vector3 {
  const raw = machineSpec(machine.id).anchors.points?.[key];
  if (!raw) throw new Error(`${machine.id}: no point "${key}"`);
  return new Vector3(...machine.at({ [state]: value } as Partial<S>).pointAt(raw.pos as Vec3, raw.node));
}

/**
 * The state of a moving part pulled by a strap, chain or cable of `length` metres from its point `point` to a body
 * anchor, kept taut: a belt squat's lever from the belt at the hips, a multi-hip arm from an ankle strap. Of the
 * states that leave it taut, the one nearest the part's `rest` wins.
 */
export function strapOnLimb<S extends object>(
  body: Body,
  machine: MachineInstance<S>,
  point: string,
  state: NumericKey<S>,
  anchor: string,
  length: number,
  options: { range?: [number, number] } = {},
): (frame: Frame) => number {
  if (!body.anchors[anchor]) throw new Error(`strapOnLimb: unknown anchor "${anchor}"`);
  const values = sampleRange(stateRange(machine, state, options.range));
  const points = [...values].map((value) => pointAt(machine, point, state, value));
  const rest = restState(machine, state);
  const p = new Vector3();
  return follow(
    values,
    points,
    (i) => points[i].distanceTo(p) - length,
    (_, value) => Math.abs(value - rest),
    (frame) => anchorPoint(body, frame, anchor, p),
  );
}

/**
 * What a strap, chain or cable from a machine's point pulls a body anchor with: `share` of the logged weight toward
 * where the point sits with the weight on its stop, and nothing while it is slack (shorter than `length`), as on its
 * stop. A belt squat's lever moves its hook a few centimetres along an arc, a few degrees off that line.
 */
export function strapLoad<S extends object>(
  machine: MachineInstance<S>,
  point: string,
  state: NumericKey<S>,
  anchor: string,
  share: number,
  length: number,
  options: { assist?: boolean; kg?: number } = {},
): LoadAttachment {
  const hook = pointAt(machine, point, state, restState(machine, state));
  return {
    anchor,
    share,
    grip: "rest",
    pulley: [hook.x, hook.y, hook.z],
    rest: length,
    ...(options.assist ? { assist: true } : {}),
    ...(options.kg ? { kg: options.kg } : {}),
  };
}

/** A machine's surface where it is for a candidate pose: carried with its moving part when the machine is driven. */
export function livePad(machine: MachineInstance<object>, key: string, live: LiveProps): (frame: Frame, q: Float64Array) => PadSurface {
  const surface = machine.surfaces?.[key];
  if (!surface) throw new Error(`${machine.id}: no surface "${key}" (has ${Object.keys(machine.surfaces ?? {}).join(", ")})`);
  const carrier = machine.carrier(key);
  if (!carrier) return () => surface;
  const move = carried(carrier, live);
  const turn = new Quaternion();
  const o = new Vector3();
  const v = new Vector3();
  const out: PadSurface = { origin: [0, 0, 0], normal: [0, 0, 0], up: [0, 0, 0], left: [0, 0, 0], ...(surface.radius ? { radius: surface.radius } : {}) };
  const put = (target: Vec3, from: Vector3) => {
    target[0] = from.x;
    target[1] = from.y;
    target[2] = from.z;
  };
  return (frame, q) => {
    const m: Matrix4 = move(frame, q);
    turn.setFromRotationMatrix(m);
    put(out.origin, o.set(...surface.origin).applyMatrix4(m));
    put(out.normal, v.set(...surface.normal).applyQuaternion(turn));
    put(out.up, v.set(...surface.up).applyQuaternion(turn));
    put(out.left!, v.set(...(surface.left ?? [1, 0, 0])).applyQuaternion(turn));
    return out;
  };
}

/**
 * Holds a skin point on a machine's surface, riding the part that carries it: the pelvis on a carriage's seat, the
 * upper back on a hack squat's back pad, the shins under a lever's roller. The point presses `sink` into the face
 * (a roller's surface for a roller); `along` and `lateral` also place it on the face, up the surface and toward the
 * lifter's left from the surface's origin, at a distance or within a range: a pad is only so long, and a limb the
 * solve may move (to spare effort) would otherwise slide off its end. A face a limb drives (`padOnLimb`) is already
 * in contact, and this keeps the limb on it.
 */
export function restOnPad(
  body: Body,
  machine: MachineInstance<object>,
  key: string,
  live: LiveProps,
  on: string | SkinPoint,
  options: { along?: number | [number, number]; lateral?: number | [number, number]; sink?: number; weight?: number } = {},
): Goal[] {
  const { along, lateral, sink = PAD_SINK, weight = 38 } = options;
  const read = skinPoint(body, on);
  const at = livePad(machine, key, live);
  const p = new Vector3();
  const o = new Vector3();
  const n = new Vector3();
  const u = new Vector3();
  const goals: Goal[] = [
    ({ frame, q, push }) => {
      const s = at(frame, q);
      read(frame, p);
      push(weight * gapToPad(o.set(...s.origin), n.set(...s.normal), u.set(...s.up), s.radius ?? 0, p, null, sink));
    },
  ];
  if (along !== undefined || lateral !== undefined) {
    goals.push(({ frame, q, push }) => {
      const s = at(frame, q);
      read(frame, p).sub(o.set(...s.origin));
      if (along !== undefined) push(weight * 0.5 * outside(p.dot(u.set(...s.up)), along));
      if (lateral !== undefined) push(weight * 0.5 * outside(p.dot(u.set(...s.left!)), lateral));
    });
  }
  return goals;
}

/** How far `value` lies outside `range`, or off `range` when it is one number. */
function outside(value: number, range: number | [number, number]) {
  if (typeof range === "number") return value - range;
  return Math.min(0, value - range[0]) + Math.max(0, value - range[1]);
}

/**
 * The plane a load rests on at its stop, for a surface or handle `key` of `machine` and the `state` that moves it:
 * through where the key sits in the machine's `rest`, facing the way it leaves the stop. A load given it (`stop`)
 * carries nothing with its anchor on the stop, as a stack on its pins or an arm on its stop carries none.
 */
export function restStop<S extends object>(machine: MachineInstance<S>, key: string, state: NumericKey<S>): NonNullable<LoadAttachment["stop"]> {
  const rest = restState(machine, state);
  const [lo, hi] = stateRange(machine, state);
  const away = Math.abs(rest - lo) > Math.abs(rest - hi) ? lo : hi;
  const step = (away - rest) * 0.02;
  const p0 = keyPoint(machine, key, state, rest);
  const p1 = keyPoint(machine, key, state, rest + step);
  const normal = p1.sub(p0).normalize();
  return { origin: [p0.x, p0.y, p0.z], normal: [normal.x, normal.y, normal.z] };
}

function restState<S extends object>(machine: MachineInstance<S>, state: NumericKey<S>): number {
  const rest = machine.rest?.[state];
  if (typeof rest !== "number") throw new Error(`${machine.id}: no rest for "${state}"; give its definition \`rest\`, where the weight sits on its stop`);
  return rest;
}

function keyPoint<S extends object>(machine: MachineInstance<S>, key: string, state: NumericKey<S>, value: number): Vector3 {
  const there = machine.at({ [state]: value } as Partial<S>);
  const at = there.surfaces?.[key]?.origin ?? there.handles?.[key]?.pos;
  if (at) return new Vector3(...at);
  if (machineSpec(machine.id).anchors.points?.[key]) return pointAt(machine, key, state, value);
  throw new Error(`${machine.id}: no surface, handle or point "${key}"`);
}

/**
 * What a pad pushes on the body with: `share` of the logged weight at `anchor`, the way the weight moves the pad back
 * toward its `rest`. A pad on a turning part pushes along its arc about the part's pivot, so the axle takes every
 * other push (a constant moment: a stack on a cam); a pad on a carriage pushes along its rail. On its stop it carries
 * nothing. `assist` marks a load that lifts the lifter (an assisted dip's knee pad), whose logged weight is help.
 * `plates` puts the weight (and `kg`, the part's own) on a carriage itself rather than on a stack a cable lifts, so
 * only its share along the rail resists.
 * Plates on a horn whose moment turns with the arm are `hornLoad`'s, with the anchor's load put on the pad.
 */
export function padLoad<S extends object>(
  machine: MachineInstance<S>,
  pad: string,
  state: NumericKey<S>,
  anchor: string,
  share: number,
  options: { assist?: boolean; kg?: number; stop?: boolean; plates?: boolean } = {},
): LoadAttachment {
  const rest = restState(machine, state);
  const [lo, hi] = stateRange(machine, state);
  const away = Math.abs(rest - lo) > Math.abs(rest - hi) ? lo : hi;
  const atRest = keyPoint(machine, pad, state, rest);
  const out = keyPoint(machine, pad, state, (rest + away) / 2);
  const moving = machine.mover(pad);
  if (!moving) throw new Error(`${machine.id}: surface "${pad}" isn't on a moving part`);
  const base: LoadAttachment = {
    anchor,
    share,
    grip: "rest",
    ...(options.assist ? { assist: true } : {}),
    ...(options.kg ? { kg: options.kg } : {}),
    ...(options.stop === false ? {} : { stop: restStop(machine, pad, state) }),
  };
  if (moving.pivot) {
    if (options.plates) throw new Error(`${machine.id}: plates on a turning arm are hornLoad's, whose moment turns with it`);
    const { origin, axis } = moving.pivot;
    const r = new Vector3().subVectors(out, new Vector3(...origin));
    const push = new Vector3(...axis).cross(r);
    const falls = push.dot(new Vector3().subVectors(atRest, out)) >= 0 ? 1 : -1;
    return { ...base, lever: { pivot: origin, axis: [falls * axis[0], falls * axis[1], falls * axis[2]] } };
  }
  const direction = new Vector3().subVectors(atRest, out).normalize();
  if (!options.plates) return { ...base, direction: [direction.x, direction.y, direction.z] };
  // Plates on the carriage itself resist with the part of their weight along the rail, as a leg press sled's do.
  const along = Math.max(0, -direction.y);
  if (along < 1e-3) throw new Error(`${machine.id}: "${pad}" runs level; plates on it resist with nothing but friction`);
  return {
    ...base,
    share: share * along,
    ...(options.kg ? { kg: options.kg * along } : {}),
    direction: [direction.x, direction.y, direction.z],
  };
}

/**
 * How a pad on a moving part pushes the body besides its load: square to the way the part moves, which its rail or
 * axle takes, and never along it, which only the load does. A lifter riding a carriage is held on it by the rails
 * and pushes it up them with his legs; a seat that pushed straight up would carry him for free. On an arm the way it
 * moves turns with it, and the contact takes it halfway through the part's travel.
 */
export function rideContact<S extends object>(
  machine: MachineInstance<S>,
  pad: string,
  state: NumericKey<S>,
  anchors: string[],
): Contact {
  const [lo, hi] = stateRange(machine, state);
  const rest = restState(machine, state);
  const away = Math.abs(rest - lo) > Math.abs(rest - hi) ? lo : hi;
  // A contact's direction is one for the whole rep: a pad on an arm takes it where the arm is halfway out.
  const mid = (rest + away) / 2;
  const at = keyPoint(machine, pad, state, mid);
  const moves = keyPoint(machine, pad, state, mid + (away - rest) * 0.02).sub(at).normalize();
  const surface = padAt(machine, pad, state, mid);
  const normal = new Vector3(...surface.normal);
  normal.addScaledVector(moves, -normal.dot(moves));
  if (normal.lengthSq() < 1e-6) throw new Error(`${machine.id}: "${pad}" faces the way it moves; only its load pushes on it`);
  normal.normalize();
  return { kind: "rest", anchors, normal: [normal.x, normal.y, normal.z], rail: [moves.x, moves.y, moves.z] };
}

/**
 * The strap, chain or cable `strapOnLimb` keeps taut, drawn from the machine's point `point` as `drive` moves it to
 * the body anchor it is clipped to, which QA holds it to.
 */
export function strapTether(
  id: string,
  body: Body,
  machine: MachineInstance<object>,
  point: string,
  anchor: string,
  kind: TetherDef["kind"] = "cable",
): { def: TetherDef; state: (frame: Frame, extras: number[], propStates: PropState[]) => TetherState } {
  const raw = machineSpec(machine.id).anchors.points?.[point];
  if (!raw) throw new Error(`${machine.id}: no point "${point}"`);
  if (!body.anchors[anchor]) throw new Error(`strapTether: unknown anchor "${anchor}"`);
  const at = new Vector3();
  return {
    def: { id, kind, attach: { anchor } },
    state: (frame, extras, propStates) => {
      anchorPoint(body, frame, anchor, at);
      return { points: [machine.atFrame(frame, extras, propStates).pointAt(raw.pos as Vec3, raw.node), [at.x, at.y, at.z]] };
    },
  };
}

/** A band drawn between two body anchors (a pull-apart's hands, a mini band round the knees), clipped to the second. */
export function bandTether(id: string, body: Body, from: string, to: string): { def: TetherDef; state: (frame: Frame) => TetherState } {
  for (const anchor of [from, to]) if (!body.anchors[anchor]) throw new Error(`bandTether: unknown anchor "${anchor}"`);
  const a = new Vector3();
  const b = new Vector3();
  return {
    def: { id, kind: "band", attach: { anchor: to } },
    state: (frame) => {
      anchorPoint(body, frame, from, a);
      anchorPoint(body, frame, to, b);
      return { points: [[a.x, a.y, a.z], [b.x, b.y, b.z]] };
    },
  };
}
