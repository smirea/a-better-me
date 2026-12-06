import { Matrix4, Quaternion, Vector3 } from "three";
import { anchorPoint, SIDES, type Body, type Frame } from "../body";
import type { HandleSpec } from "../contracts";
import { platesFor, propParts, type BarbellStyle, type Part, type PropDef, type PropState, type TetherDef, type TetherState } from "../equipment";
import { carryProp, gripCenter, graspProp, propPointWorld, type Grasp } from "../grasp";
import type { Vec3 } from "../math";
import type { Goal } from "../solver";
import { machineSpec } from "./core";

/** Grip anchors of a canonical prop in its own frame (bars and handles along local X through the origin). */
export function propHandles(id: string): Record<string, HandleSpec> {
  const spec = machineSpec(id);
  if (spec.kind !== "prop") throw new Error(`${id} is not a prop`);
  const out: Record<string, HandleSpec> = {};
  for (const [k, h] of Object.entries(spec.anchors.handles ?? {})) {
    out[k] = {
      pos: h.pos as Vec3,
      axis: h.axis as Vec3,
      palmNormal: h.palmNormal as Vec3,
      radius: h.radius,
      length: h.length,
      grip: h.grip as HandleSpec["grip"],
    };
  }
  return out;
}

export function specColliders(id: string, propId: string): Part[] {
  return machineSpec(id).parts.map((p) => ({
    id: `${propId}.${p.id}`,
    shape: p.shape,
    size: p.size as Vec3,
    pos: p.pos as Vec3,
    quat: p.quat as [number, number, number, number],
    material: p.material as Part["material"],
    collide: p.collide,
  }));
}

const plateGlb = (kg: number) => {
  const id = `prop-plate-${String(kg).replace(".", "_")}`;
  machineSpec(id);
  return `machines/${id}`;
};

/** A loaded bar: the bar GLB carries every collider; plates are visual-only props sharing its state. */
export interface LoadedBar {
  props: PropDef[];
  /** Expands the bar's state into one state per prop (bar first, then plates). */
  states(bar: PropState): PropState[];
}

const BAR_STYLES = {
  "prop-barbell": "straight",
  "prop-ez-bar": "ez",
  "prop-trap-bar": "trap",
  "prop-safety-squat-bar": "ssb",
  "prop-axle-bar": "axle",
} as const satisfies Record<string, BarbellStyle>;

export type BarGlb = keyof typeof BAR_STYLES;

/** Any canonical bar loaded to `loadKg` total, with plates from `platesFor` on both sleeves. */
export function loadedBar(id: string, glb: BarGlb, loadKg: number): LoadedBar {
  const spec = machineSpec(glb);
  const barKg = spec.params.barKg as number;
  const collarX = spec.params.collarX as number;
  const length = spec.params.length as number;
  const radius = spec.params.radius as number | undefined;
  const parametric: PropDef = { id, kind: "barbell", barKg, collarX, length, style: BAR_STYLES[glb], ...(radius ? { radius } : {}) };
  const bar: PropDef = { id, kind: "glb", glbId: `machines/${glb}`, colliders: propParts(parametric, loadKg) };
  const plates: PropDef[] = [];
  let x = collarX + 0.02;
  platesFor(Math.max(0, (loadKg - barKg) / 2)).forEach(([kg, , thickness], n) => {
    for (const side of [1, -1]) {
      plates.push({
        id: `${id}.plate${n}${side > 0 ? "a" : "b"}`,
        kind: "glb",
        glbId: plateGlb(kg),
        offset: [side * (x + thickness / 2), 0, 0],
        colliders: [],
      });
    }
    x += thickness + 0.002;
  });
  return {
    props: [bar, ...plates],
    states: (s) => [s, ...plates.map(() => s)],
  };
}

export const loadedBarbell = (id: string, loadKg: number) => loadedBar(id, "prop-barbell", loadKg);
export const loadedEzBar = (id: string, loadKg: number) => loadedBar(id, "prop-ez-bar", loadKg);

/** The canonical dumbbell; its colliders are the GLB's own measured parts, whatever load the exercise sets. */
export function dumbbellProp(id: string): PropDef {
  return { id, kind: "glb", glbId: "machines/prop-dumbbell", colliders: specColliders("prop-dumbbell", id) };
}

export function kettlebellProp(id: string): PropDef {
  return { id, kind: "glb", glbId: "machines/prop-kettlebell", colliders: specColliders("prop-kettlebell", id) };
}

export const CABLE_ATTACHMENTS = [
  "prop-d-handle",
  "prop-lat-bar",
  "prop-v-bar",
  "prop-rope",
  "prop-straight-bar",
  "prop-rope-knot",
  "prop-cable-ball",
  "prop-ankle-cuff",
  "prop-parallel-bar",
  "prop-cable-ez-bar",
  "prop-wrist-cuff",
] as const;
export type CableAttachment = (typeof CABLE_ATTACHMENTS)[number];

export function cableAttachment(id: string, kind: CableAttachment): PropDef {
  return { id, kind: "glb", glbId: `machines/${kind}`, colliders: specColliders(kind, id) };
}

/** Where the cable clips onto an attachment, in the attachment's frame. */
export function cableEye(kind: CableAttachment): Vec3 {
  const eye = machineSpec(kind).anchors.points?.eye;
  if (!eye) throw new Error(`${kind} has no cable eye`);
  return eye.pos as Vec3;
}

/** World position of a cable attachment prop's eye for its state. */
export function cableEyeAt(prop: PropDef, state: PropState): Vec3 {
  if (prop.kind !== "glb") throw new Error(`${prop.id}: not a cable attachment`);
  const kind = prop.glbId.replace(/^machines\//, "") as CableAttachment;
  if (!CABLE_ATTACHMENTS.includes(kind)) throw new Error(`${prop.id}: ${prop.glbId} is not a cable attachment`);
  const p = propPointWorld(prop, state, cableEye(kind));
  return [p.x, p.y, p.z];
}

/**
 * A cable from a machine pulley's live outlet (after the swivel turns) to an attachment's eye, as the tether to list
 * and the `tetherState` row to return for it. `props` is the scene's prop order (user props, then machine props).
 */
export function cableTether(
  id: string,
  machine: { atFrame(frame: Frame, extras: number[], propStates: PropState[]): { pulleys?: Record<string, { pos: Vec3 }> } },
  pulley: string,
  attachment: PropDef,
  props: PropDef[],
): { def: TetherDef; state: (frame: Frame, extras: number[], propStates: PropState[]) => TetherState } {
  const index = props.indexOf(attachment);
  if (index < 0) throw new Error(`cableTether ${id}: ${attachment.id} is not in props`);
  return {
    def: { id, kind: "cable", attach: { prop: attachment.id } },
    state: (frame, extras, propStates) => {
      const outlet = machine.atFrame(frame, extras, propStates).pulleys?.[pulley]?.pos;
      if (!outlet) throw new Error(`cableTether ${id}: no pulley "${pulley}"`);
      return { points: [outlet, cableEyeAt(attachment, propStates[index])] };
    },
  };
}

/** Clamp to the middle of each fist, along one strand: a 27-inch triceps rope less its stoppers. */
const ROPE_STRAND = 0.24;

export interface CableRopeOptions {
  /** Clamp to the middle of each fist, in metres: longer for a long rope, or two ropes each pulled to one side. */
  strand?: number;
  /**
   * Which side of the fist the stopper sits on: under the little finger, the rope leaving past the thumb (a pushdown,
   * a cable crunch), or against the index finger and thumb, the rope leaving past the little finger (a face pull).
   */
  stopper?: "little finger" | "thumb";
}
const ROPE_RADIUS = 0.0135;

/** A triceps rope whose two ends spread with the hands; see `cableRope`. */
export interface CableRope {
  /** The clamp and cable eye, where both strands meet. The machine's cable clips to it. */
  knot: PropDef;
  /** The clamp, then the left and right rope ends, each held in its fist. */
  props: PropDef[];
  grasps: Grasp[];
  /** States for `props` this frame: each end in its fist, the clamp where both strands pull taut toward the pulley. */
  states(frame: Frame, pulley: Vec3 | Vector3): PropState[];
  /** The two strands, clamp to fist, as tethers. */
  strands: TetherDef[];
  strandStates(frame: Frame, knot: PropState): TetherState[];
  /** How far the cable eye sits from the midpoint of the hands, toward the pulley, for a distance between the hands. */
  eyeFromHands(span: number): number;
  /** Keeps the hands no further apart than the strands reach, with the clamp still clear of the line between them. */
  spanWithin(weight?: number): Goal;
  /**
   * Turns each fist so the rope leaves it toward the clamp past the side away from the stopper: past the thumb with the
   * stopper under the little finger, past the little finger with it against the thumb.
   * The rope bends where it leaves the fist, so the thumb may point up to `maxDeg` off the strand.
   */
  alongStrands(pulley: Vec3 | Vector3, maxDeg?: number, weight?: number): Goal;
}

/**
 * A triceps rope built from a clamp and two rope ends, with the strands between them drawn as tethers, so the ends
 * spread as the hands do ("spread it apart") where the one-piece `prop-rope` holds them a fixed hand's width apart.
 * Each strand is taut, so the clamp sits on the line from the hands' midpoint to the pulley, a strand's length from
 * each hand: there the cable's pull and the two strands' balance.
 */
export function cableRope(body: Body, id: string, options: CableRopeOptions = {}): CableRope {
  const { strand = ROPE_STRAND, stopper = "little finger" } = options;
  const knot: PropDef = { id, kind: "glb", glbId: "machines/prop-rope-knot", colliders: specColliders("prop-rope-knot", id) };
  // The hand's own grip collider stays out: the fist closes round it.
  const ends = SIDES.map((side): PropDef => {
    const end = `${id}.${side}`;
    return { id: end, kind: "glb", glbId: "machines/prop-rope-end", colliders: specColliders("prop-rope-end", end).filter((p) => !p.id.endsWith(".grip_grip")) };
  });
  const end = propHandles("prop-rope-end").grip;
  // A carried prop lays its handle's axis along the thumb, and the end's axis points away from the stopper.
  const handle = stopper === "little finger" ? end : { ...end, axis: [-end.axis[0], -end.axis[1], -end.axis[2]] as typeof end.axis };
  /** The way along the thumb that the rope leaves the fist toward the clamp. */
  const leaves = stopper === "little finger" ? 1 : -1;
  const grasps = SIDES.map((side, i) => graspProp(side, ends[i].id, handle));
  const eyeHeight = new Vector3(...cableEye("prop-rope-knot")).length();
  const reach = (span: number) => Math.sqrt(Math.max(0, strand ** 2 - (span / 2) ** 2));
  const left = new Vector3();
  const right = new Vector3();
  const mid = new Vector3();
  const toward = new Vector3();
  const across = new Vector3();
  const states = (frame: Frame, pulley: Vec3 | Vector3): PropState[] => {
    gripCenter(body, frame, "L", "neutral", ROPE_RADIUS, left);
    gripCenter(body, frame, "R", "neutral", ROPE_RADIUS, right);
    mid.addVectors(left, right).multiplyScalar(0.5);
    toward.copy(pulley instanceof Vector3 ? pulley : new Vector3(...pulley)).sub(mid).normalize();
    const at = mid.clone().addScaledVector(toward, reach(left.distanceTo(right)));
    across.subVectors(left, right);
    across.addScaledVector(toward, -across.dot(toward));
    if (across.lengthSq() < 1e-8) across.set(1, 0, 0).addScaledVector(toward, -toward.x);
    across.normalize();
    const quat = new Quaternion().setFromRotationMatrix(
      new Matrix4().makeBasis(across, toward, across.clone().cross(toward)),
    );
    return [
      { pos: [at.x, at.y, at.z], quat: [quat.x, quat.y, quat.z, quat.w] },
      ...ends.map((end) => carryProp(body, frame, end, grasps)),
    ];
  };
  return {
    knot,
    props: [knot, ...ends],
    grasps,
    states,
    strands: SIDES.map((side) => ({
      id: `${id}.strand_${side}`,
      kind: "cable",
      radius: ROPE_RADIUS,
      attach: { anchor: `grip_${side}` },
    })),
    strandStates(frame, state) {
      return SIDES.map((side) => {
        const end = anchorPoint(body, frame, `grip_${side}`);
        return { points: [state.pos, [end.x, end.y, end.z]] };
      });
    },
    eyeFromHands: (span) => reach(span) + eyeHeight,
    alongStrands(pulley, maxDeg = 50, weight = 30) {
      const bend = (maxDeg * Math.PI) / 180;
      const thumb = new Vector3();
      const strand = new Vector3();
      const hand = new Vector3();
      return ({ frame, push }) => {
        const clamp = states(frame, pulley)[0].pos;
        for (const side of SIDES) {
          gripCenter(body, frame, side, "neutral", ROPE_RADIUS, hand);
          strand.set(clamp[0], clamp[1], clamp[2]).sub(hand).normalize();
          thumb.set(0, 0, leaves).applyQuaternion(frame.rot[body.index[`wrist_${side}`]]);
          push(weight * Math.max(0, thumb.angleTo(strand) - bend));
        }
      };
    },
    spanWithin(weight = 200) {
      // The clamp stays at least a fist's height clear of the hands, so the strands never pull straight sideways.
      const widest = 2 * Math.sqrt(strand ** 2 - 0.06 ** 2);
      return ({ frame, push }) => {
        gripCenter(body, frame, "L", "neutral", ROPE_RADIUS, left);
        gripCenter(body, frame, "R", "neutral", ROPE_RADIUS, right);
        push(weight * Math.max(0, left.distanceTo(right) - widest));
      };
    },
  };
}

export function medicineBallProp(id: string): PropDef {
  return { id, kind: "glb", glbId: "machines/prop-medicine-ball", colliders: specColliders("prop-medicine-ball", id) };
}

export function stabilityBallProp(id: string): PropDef {
  return { id, kind: "glb", glbId: "machines/prop-stability-ball", colliders: specColliders("prop-stability-ball", id) };
}

export function abWheelProp(id: string): PropDef {
  return { id, kind: "glb", glbId: "machines/prop-ab-wheel", colliders: specColliders("prop-ab-wheel", id) };
}

/**
 * Plates loaded onto a plate-loaded machine's horns (`horn_*` to `hornTip_*` on a moving arm), `kgPerHorn` on each, as
 * visual props that ride the arm: list `props` with the exercise's props and return `states(frame)` from its
 * `propState`. The machine's `drive` must not read prop states, since the plates are placed from it.
 */
export function hornPlates(
  machine: { id: string; atFrame(frame: Frame, extras: number[], propStates: PropState[]): { pointAt(p: Vec3, node?: string): Vec3 } },
  kgPerHorn: number,
): { props: PropDef[]; states(frame: Frame, extras: number[]): PropState[] } {
  const points = machineSpec(machine.id).anchors.points ?? {};
  const horns = Object.keys(points)
    .filter((k) => k.startsWith("horn_"))
    .map((k) => ({ base: points[k], tip: points[`hornTip_${k.slice(5)}`], tag: k.slice(5) }));
  if (!horns.length) throw new Error(`${machine.id} has no plate horns`);
  const stack = platesFor(kgPerHorn);
  const props: PropDef[] = [];
  const offsets: { horn: number; along: number }[] = [];
  horns.forEach((horn, h) => {
    let along = 0;
    stack.forEach(([kg, , thickness], n) => {
      props.push({ id: `plates.${horn.tag}${n}`, kind: "glb", glbId: plateGlb(kg), colliders: [] });
      offsets.push({ horn: h, along: along + thickness / 2 });
      along += thickness + 0.002;
    });
  });
  return {
    props,
    states: (frame, extras) => {
      const at = machine.atFrame(frame, extras, []);
      const ends = horns.map((horn) => {
        const base = at.pointAt(horn.base.pos as Vec3, horn.base.node);
        const tip = at.pointAt(horn.tip.pos as Vec3, horn.tip.node);
        const dir = [tip[0] - base[0], tip[1] - base[1], tip[2] - base[2]];
        const len = Math.hypot(dir[0], dir[1], dir[2]);
        return { base, dir: dir.map((v) => v / len) as Vec3 };
      });
      return offsets.map(({ horn, along }) => {
        const { base, dir } = ends[horn];
        // The plate's disc axis is its local X: turn X onto the horn.
        const w = 1 + dir[0];
        const q: [number, number, number, number] = w < 1e-6 ? [0, 0, 1, 0] : [0, -dir[2], dir[1], w];
        const n = Math.hypot(...q);
        return {
          pos: [base[0] + dir[0] * along, base[1] + dir[1] * along, base[2] + dir[2] * along],
          quat: q.map((v) => v / n) as [number, number, number, number],
        };
      });
    },
  };
}
