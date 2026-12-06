import { Matrix4, Quaternion, Vector3 } from "three";
import type { Body, Frame } from "../body";
import { platesFor, type PadSurface, type PropDef, type PropState } from "../equipment";
import { carryProp, gripCenter, type Grasp } from "../grasp";
import type { Vec3 } from "../math";
import type { Goal } from "../solver";
import type { AdjustableBenchState } from "./adjustable-bench";
import { machineSpec, type MachineInstance } from "./core";
import type { LandmineState } from "./landmine";

type Quat = [number, number, number, number];

const glbOf = (prop: PropDef) => {
  if (prop.kind !== "glb") throw new Error(`${prop.id}: not a canonical prop`);
  return prop.glbId.replace(/^machines\//, "");
};

const stateMatrix = (s: PropState) => new Matrix4().compose(new Vector3(...s.pos), new Quaternion(...s.quat), new Vector3(1, 1, 1));

const toState = (m: Matrix4): PropState => {
  const pos = new Vector3();
  const quat = new Quaternion();
  m.decompose(pos, quat, new Vector3());
  return { pos: [pos.x, pos.y, pos.z], quat: [quat.x, quat.y, quat.z, quat.w] };
};

/** A canonical prop whose colliders are its GLB's own parts. */
export function canonicalProp(id: string, glb: string): PropDef {
  const spec = machineSpec(glb);
  if (spec.kind !== "prop") throw new Error(`${glb} is not a prop`);
  return {
    id,
    kind: "glb",
    glbId: `machines/${glb}`,
    colliders: spec.parts.map((p) => ({
      id: `${id}.${p.id}`,
      shape: p.shape,
      size: p.size as Vec3,
      pos: p.pos as Vec3,
      quat: p.quat as Quat,
      material: p.material as "steel",
      collide: p.collide,
    })),
  };
}

/** A surface a prop exports (a plate's face, the medicine ball's top, a dumbbell's end), in the world for its state. */
export function propSurfaceAt(prop: PropDef, state: PropState, key: string): PadSurface {
  const s = machineSpec(glbOf(prop)).anchors.surfaces?.[key];
  if (!s) throw new Error(`${prop.id}: no surface "${key}"`);
  const m = stateMatrix(state);
  const q = new Quaternion(...state.quat);
  const dir = (d: number[]) => new Vector3(d[0], d[1], d[2]).applyQuaternion(q).toArray() as Vec3;
  return {
    origin: new Vector3(...(s.origin as Vec3)).applyMatrix4(m).toArray() as Vec3,
    normal: dir(s.normal),
    up: dir(s.up),
    left: dir([1, 0, 0]),
  };
}

/** A point a prop exports (a kettlebell's bell centre, a bar's tip, a plate's hole), in the world for its state. */
export function propPointAt(prop: PropDef, state: PropState, key: string): Vec3 {
  const p = machineSpec(glbOf(prop)).anchors.points?.[key];
  if (!p) throw new Error(`${prop.id}: no point "${key}"`);
  return new Vector3(...(p.pos as Vec3)).applyMatrix4(stateMatrix(state)).toArray() as Vec3;
}

/**
 * Carries a prop rigidly in the hands, each grasp fixing it to its hand. `carryProp` hangs a kettlebell's bell under
 * its handle whichever handle is held; held by the horns (goblet, halo, hammer curl) or in the rack the bell goes where
 * the hands put it, which this does. Same placement as `carryProp` for every other prop.
 */
export function carryRigid(body: Body, frame: Frame, prop: PropDef, grasps: Grasp[]): PropState {
  if (prop.kind !== "glb") return carryProp(body, frame, prop, grasps);
  // carryProp's kettlebell rule keys off the GLB id; the same mesh under another key is placed by the hands alone.
  return carryProp(body, frame, { ...prop, glbId: `${prop.glbId}#held` }, grasps);
}

/**
 * What a pinch on a plate's rim (`rim_L`, `rim_R`, `rim_top`, `rim_bottom`) lets the hand overlap: thumb on one face,
 * fingers on the other, the hand's capsule straddles the plate's whole thickness. Pass as the spec's `contacts`.
 */
export function plateRimContacts(prop: PropDef): Record<string, Record<string, number>> {
  const t = machineSpec(glbOf(prop)).params.thickness as number;
  return { [`${prop.id}.`]: { hand_L: t, hand_R: t } };
}

/** The world turn that lays a plate flat: its disc axis (local X) straight up. */
export const PLATE_FLAT: Quat = [0, 0, Math.SQRT1_2, Math.SQRT1_2];

export function plateGlbId(kg: number): string {
  const id = `prop-plate-${String(kg).replace(".", "_")}`;
  machineSpec(id);
  return id;
}

/**
 * Plates lying flat in a stack on the floor (a hand platform for a deficit push-up, a step under a foot), centred on
 * `at` (x, z), with `surfaces.top` their top face.
 */
export function plateStack(id: string, kg: number, count: number, at: [number, number]): { props: PropDef[]; states: PropState[]; top: PadSurface } {
  const glb = plateGlbId(kg);
  const t = machineSpec(glb).params.thickness as number;
  const props: PropDef[] = [];
  const states: PropState[] = [];
  for (let k = 0; k < count; k++) {
    props.push(canonicalProp(`${id}.${k}`, glb));
    states.push({ pos: [at[0], t / 2 + k * (t + 0.002), at[1]], quat: PLATE_FLAT });
  }
  return { props, states, top: propSurfaceAt(props[count - 1], states[count - 1], "face_L") };
}

/** How far a bench pitches head-down with a plate of `kg` flat under its front foot. */
export function riserDeclineDeg(kg: number): number {
  const bench = machineSpec("adjustable-bench").anchors.points!;
  const span = (bench.foot_front.pos as number[])[2] - (bench.tip_rear.pos as number[])[2];
  const t = machineSpec(plateGlbId(kg)).params.thickness as number;
  return (Math.atan2(t, span) * 180) / Math.PI;
}

/**
 * The plate under a declined bench's front foot (the catalog's slight decline: "a weight plate under the base of a flat
 * exercise bench, on the end where you place your feet"). Build the bench with `declineDeg: riserDeclineDeg(kg)`.
 */
export function benchRiserPlate(bench: MachineInstance<AdjustableBenchState>, id: string, kg: number): { prop: PropDef; state: PropState } {
  const glb = plateGlbId(kg);
  const t = machineSpec(glb).params.thickness as number;
  const foot = bench.pointAt(machineSpec("adjustable-bench").anchors.points!.foot_front.pos as Vec3);
  return { prop: canonicalProp(id, glb), state: { pos: [foot[0], t / 2, foot[2]], quat: PLATE_FLAT } };
}

/**
 * A stability ball rolling along Z under the heels or shins (ball leg curls): its state with its centre moved `dz` from
 * `start` (on the floor, `y` its radius), turned about X by the distance rolled over its radius.
 */
export function rollingBall(id: string, start: [number, number]): { prop: PropDef; at(dz: number): PropState; radius: number } {
  const radius = machineSpec("prop-stability-ball").params.radius as number;
  return {
    prop: canonicalProp(id, "prop-stability-ball"),
    radius,
    at: (dz) => {
      const q = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), dz / radius);
      return { pos: [start[0], radius, start[1] + dz], quat: [q.x, q.y, q.z, q.w] };
    },
  };
}

/** A foam pad round a bar's middle (hip thrusts, a Smith bar under a rear foot); give it the bar's state. */
export const barPadProp = (id: string) => canonicalProp(id, "prop-bar-pad");

const BAR = "prop-barbell";

/**
 * An Olympic bar for a landmine, loaded to `loadKg` with every plate on its free (+X) sleeve, from the collar out: the
 * other sleeve sits in the landmine.
 */
export function loadedLandmineBar(id: string, loadKg: number): { props: PropDef[]; states(bar: PropState): PropState[] } {
  const spec = machineSpec(BAR);
  const barKg = spec.params.barKg as number;
  const collarX = spec.params.collarX as number;
  const bar = canonicalProp(id, BAR);
  const plates: PropDef[] = [];
  let x = collarX + 0.02;
  platesFor(Math.max(0, loadKg - barKg)).forEach(([kg, , thickness], n) => {
    plates.push({ id: `${id}.plate${n}`, kind: "glb", glbId: `machines/${plateGlbId(kg)}`, offset: [x + thickness / 2, 0, 0], colliders: [] });
    x += thickness + 0.002;
  });
  if (x > (spec.params.length as number) / 2) throw new Error(`loadedLandmineBar ${id}: ${loadKg} kg does not fit on one sleeve`);
  return { props: [bar, ...plates], states: (s) => [s, ...plates.map(() => s)] };
}

const tipX = () => (machineSpec(BAR).anchors.points!.tip_L.pos as number[])[0];

/**
 * A bar seated in a landmine and pointing through `toward` (a hand's grip centre, or the free end): its -X tip rests
 * on the sleeve's stop, its +X sleeve is the free end, and it rolls so its local +Y stays in the vertical plane through
 * it (the side a landmine handle hangs from is down). Drive the landmine with `barEnd` set to the same point.
 */
export function landmineBarState(landmine: MachineInstance<LandmineState>, toward: Vec3): PropState {
  const pivot = new Vector3(...landmine.pivots!.sleeve.origin);
  const offset = machineSpec("landmine").params.barEndOffset as number;
  const dir = new Vector3(...toward).sub(pivot).normalize();
  const centre = pivot.clone().addScaledVector(dir, offset + tipX());
  const side = new Vector3(0, 1, 0).cross(dir);
  if (side.lengthSq() < 1e-8) side.set(1, 0, 0);
  side.normalize();
  const up = dir.clone().cross(side).normalize();
  return toState(new Matrix4().makeBasis(dir, up, side.clone().negate()).setPosition(centre));
}

/** Distance from a landmine's pivot to a point on the bar `alongFromTip` metres in from the free end's tip. */
export function landmineRadius(alongFromTip = 0): number {
  return (machineSpec("landmine").params.barEndOffset as number) + 2 * tipX() - alongFromTip;
}

/**
 * Holds a hand on the landmine bar's arc: its grip centre stays `radius` from the pivot (the bar is rigid and pinned),
 * within 5 mm.
 */
export function onLandmineArc(body: Body, grasp: Grasp, landmine: MachineInstance<LandmineState>, radius: number, weight = 300): Goal {
  const pivot = new Vector3(...landmine.pivots!.sleeve.origin);
  const at = new Vector3();
  return ({ frame, push }) => {
    gripCenter(body, frame, grasp.side, grasp.grip, grasp.handle.radius, at);
    const d = at.distanceTo(pivot) - radius;
    push(weight * Math.max(0, Math.abs(d) - 0.005));
  };
}

/**
 * What a hand on a landmine bar holds up: the bar's and plates' moment about the pivot over the hand's lever, as kg
 * pushing perpendicular to the bar (g15 dossier, "A lever load about a ball joint"). The pivot takes the rest.
 */
export function landmineHandKg(loadKg: number, handRadius: number, pitchDeg: number): number {
  const spec = machineSpec(BAR);
  const barKg = spec.params.barKg as number;
  const plates = Math.max(0, loadKg - barKg);
  const offset = machineSpec("landmine").params.barEndOffset as number;
  const barArm = offset + tipX();
  const plateArm = offset + tipX() + (spec.params.collarX as number) + 0.02 + 0.06;
  return (Math.cos((pitchDeg * Math.PI) / 180) * (barKg * barArm + plates * plateArm)) / handRadius;
}

/** Handles that slide onto a landmine bar's free sleeve: a Viking press frame or a row handle with grips across. */
export type LandmineAttachment = "prop-landmine-viking-handle" | "prop-landmine-row-handle";

/** A landmine attachment seated on the free end of a bar whose state is `bar` (see `landmineBarState`). */
export function landmineAttachmentState(bar: PropState): PropState {
  return toState(stateMatrix(bar).multiply(new Matrix4().makeTranslation(tipX(), 0, 0)));
}

export const landmineAttachmentProp = (id: string, kind: LandmineAttachment) => canonicalProp(id, kind);
