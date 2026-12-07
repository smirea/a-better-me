import { Quaternion, Vector3 } from "three";
import type { Body, Frame } from "../body";
import type { Part, PropDef, PropState } from "../equipment";
import { carryProp, gripCenter, type Grasp } from "../grasp";
import type { Vec3 } from "../math";
import { machineSpec } from "./core";

/**
 * Loading for the specialty bars, strongman implements and trap-bar siblings in `scripts/machines/defs/specialty-bars.py`
 * (and for any other bar, so a rep can pick its plates): plates go on each `sleeve_*` → `sleeveTip_*` of the GLB,
 * whatever way the sleeve points (a cambered bar's dropped sleeves, a yoke's horns, a T-bell's upright post).
 */

export type PlateMaterial = "iron" | "bumper";

export interface PlateOptions {
  /**
   * `bumper` puts every 10 kg and heavier plate at the full 450 mm (a light floor pull still starts at 0.225 m); iron
   * plates shrink with their weight. Below 10 kg both use the iron change plates.
   */
  plates?: PlateMaterial;
  /** Heaviest plate allowed, in kg: "plates that do not weigh more than 10 kg" so they clear the floor. */
  maxPlateKg?: number;
}

export interface Plate {
  kg: number;
  glb: string;
  radius: number;
  thickness: number;
}

const IRON = [25, 20, 15, 10, 5, 2.5, 1.25];
const BUMPER = [25, 20, 15, 10];
/** Gap between plates on a sleeve, as `loadedBar`. */
const PLATE_GAP = 0.002;

const plateId = (kg: number, material: PlateMaterial) => `prop-${material === "bumper" ? "bumper" : "plate"}-${String(kg).replace(".", "_")}`;

function plate(kg: number, material: PlateMaterial): Plate {
  const glb = plateId(kg, material);
  const spec = machineSpec(glb);
  return { kg, glb, radius: spec.params.radius as number, thickness: spec.params.thickness as number };
}

/** The plates for one sleeve, heaviest first, for `kg` on it. Throws when the load can't be made from whole plates. */
export function plateStack(kg: number, options: PlateOptions = {}): Plate[] {
  const { plates = "iron", maxPlateKg = Infinity } = options;
  const sizes = [
    ...(plates === "bumper" ? BUMPER.map((k) => ({ k, m: "bumper" as const })) : []),
    ...IRON.filter((k) => plates === "iron" || k < 10).map((k) => ({ k, m: "iron" as const })),
  ].filter(({ k }) => k <= maxPlateKg);
  const out: Plate[] = [];
  let left = kg;
  for (const { k, m } of sizes) {
    while (left >= k - 1e-6) {
      out.push(plate(k, m));
      left -= k;
    }
  }
  if (left > 0.01) throw new Error(`plateStack: ${kg} kg per sleeve leaves ${left.toFixed(2)} kg no plate makes`);
  return out;
}

export interface Sleeve {
  tag: string;
  /** Where the first plate's inner face sits, in the implement's frame. */
  base: Vec3;
  /** Unit vector along the sleeve, outward. */
  dir: Vec3;
  length: number;
}

/** An implement's plate sleeves: its `sleeve_*` points, or for a straight bar without them, the ends past its collars. */
export function implementSleeves(glb: string): Sleeve[] {
  const spec = machineSpec(glb);
  const points = spec.anchors.points ?? {};
  const tags = Object.keys(points)
    .filter((k) => k.startsWith("sleeve_"))
    .map((k) => k.slice(7));
  if (tags.length) {
    return tags.map((tag) => {
      const base = points[`sleeve_${tag}`].pos as Vec3;
      const tip = points[`sleeveTip_${tag}`]?.pos as Vec3 | undefined;
      if (!tip) throw new Error(`${glb}: sleeve_${tag} has no sleeveTip_${tag}`);
      const d = new Vector3(...tip).sub(new Vector3(...base));
      const length = d.length();
      d.normalize();
      return { tag, base, dir: [d.x, d.y, d.z], length };
    });
  }
  const collarX = spec.params.collarX;
  const length = spec.params.length;
  if (typeof collarX !== "number" || typeof length !== "number") throw new Error(`${glb}: no sleeves to load`);
  return [1, -1].map((s) => ({
    tag: s > 0 ? "L" : "R",
    base: [s * (collarX + 0.02), 0, 0],
    dir: [s, 0, 0],
    length: length / 2 - collarX - 0.02,
  }));
}

const xOnto = (dir: Vec3): [number, number, number, number] => {
  const q = new Quaternion().setFromUnitVectors(new Vector3(1, 0, 0), new Vector3(...dir));
  return [q.x, q.y, q.z, q.w];
};

function glbColliders(glb: string, id: string): Part[] {
  return machineSpec(glb).parts.map((p) => ({
    id: `${id}.${p.id}`,
    shape: p.shape,
    size: p.size as Vec3,
    pos: p.pos as Vec3,
    quat: p.quat as [number, number, number, number],
    material: p.material as Part["material"],
    collide: p.collide,
  }));
}

/** A loaded implement: the implement first, then its plates, all sharing the implement's state. */
export interface LoadedImplement {
  props: PropDef[];
  states(implement: PropState): PropState[];
  /** The implement's own weight, in kg. */
  implementKg: number;
  totalKg: number;
  /** Centre of mass of implement and plates, in the implement's frame: where the load acts, and what hangs plumb. */
  com: Vec3;
  plates: { sleeve: string; plate: Plate; centre: Vec3 }[];
}

/**
 * Any loadable implement with `loadKg` in total (implement included), the rest split evenly over its sleeves. The
 * plates are visual props; their colliders ride on the implement, as `loadedBar` does.
 */
export function loadedImplement(id: string, glb: string, loadKg: number, options: PlateOptions = {}): LoadedImplement {
  const spec = machineSpec(glb);
  if (spec.kind !== "prop") throw new Error(`${glb} is not a prop`);
  const implementKg = spec.params.barKg as number;
  if (typeof implementKg !== "number") throw new Error(`${glb}: no barKg`);
  if (loadKg < implementKg - 1e-6) throw new Error(`${glb}: ${loadKg} kg is lighter than the empty implement (${implementKg} kg)`);
  const sleeves = implementSleeves(glb);
  const perSleeve = (loadKg - implementKg) / sleeves.length;
  const colliders = glbColliders(glb, id);
  const plates: LoadedImplement["plates"] = [];
  const plateProps: PropDef[] = [];
  const com = new Vector3(...((spec.params.com as Vec3 | undefined) ?? [0, 0, 0])).multiplyScalar(implementKg);
  const stack = plateStack(perSleeve, options);
  for (const sleeve of sleeves) {
    let along = 0;
    const dir = new Vector3(...sleeve.dir);
    const quat = xOnto(sleeve.dir);
    stack.forEach((p, n) => {
      const c = new Vector3(...sleeve.base).addScaledVector(dir, along + p.thickness / 2);
      const centre: Vec3 = [c.x, c.y, c.z];
      plates.push({ sleeve: sleeve.tag, plate: p, centre });
      plateProps.push({ id: `${id}.plate${sleeve.tag}${n}`, kind: "glb", glbId: `machines/${p.glb}`, offset: centre, quat, colliders: [] });
      colliders.push({ id: `${id}.plate${sleeve.tag}${n}`, shape: "cylinder", size: [p.radius, p.thickness, 0], pos: centre, quat, material: "plate", collide: true });
      com.addScaledVector(c, p.kg);
      along += p.thickness + PLATE_GAP;
    });
    if (along - PLATE_GAP > sleeve.length + 1e-6) {
      throw new Error(`${glb}: ${perSleeve} kg needs ${(along * 100).toFixed(1)} cm of sleeve ${sleeve.tag}, which is ${(sleeve.length * 100).toFixed(1)} cm`);
    }
  }
  com.multiplyScalar(1 / loadKg);
  const bar: PropDef = { id, kind: "glb", glbId: `machines/${glb}`, colliders };
  return {
    props: [bar, ...plateProps],
    states: (s) => [s, ...plateProps.map(() => s)],
    implementKg,
    totalKg: loadKg,
    com: [com.x, com.y, com.z],
    plates,
  };
}

export const loadedCamberedSquatBar = (id: string, kg: number, o?: PlateOptions) => loadedImplement(id, "prop-cambered-squat-bar", kg, o);
export const loadedCamberedBenchBar = (id: string, kg: number, o?: PlateOptions) => loadedImplement(id, "prop-cambered-bench-bar", kg, o);
export const loadedBuffaloBar = (id: string, kg: number, o?: PlateOptions) => loadedImplement(id, "prop-buffalo-bar", kg, o);
export const loadedSwissBar = (id: string, kg: number, o?: PlateOptions) => loadedImplement(id, "prop-swiss-bar", kg, o);
export const loadedMarrsBar = (id: string, kg: number, o?: PlateOptions) => loadedImplement(id, "prop-marrs-bar", kg, o);
export const loadedLog = (id: string, kg: number, o?: PlateOptions) => loadedImplement(id, "prop-log", kg, o);
/** One farmer's handle with `kg` on it, handle included; carry one per hand. */
export const loadedFarmerHandle = (id: string, kg: number, o?: PlateOptions) => loadedImplement(id, "prop-farmer-handle", kg, o);
export const loadedYoke = (id: string, kg: number, o?: PlateOptions) => loadedImplement(id, "prop-yoke", kg, o);
export const loadedTBell = (id: string, kg: number, o?: PlateOptions) => loadedImplement(id, "prop-t-bell", kg, o);
export const loadedTrapBarHigh = (id: string, kg: number, o?: PlateOptions) => loadedImplement(id, "prop-trap-bar-high", kg, o);
export const loadedOpenTrapBar = (id: string, kg: number, o?: PlateOptions) => loadedImplement(id, "prop-open-trap-bar", kg, o);

const pivotWorld = new Vector3();
const comWorld = new Vector3();
const down = new Vector3();
const arm = new Vector3();

/**
 * Turns a prop's state about the world line through `pivot` along `axis` until its centre of mass `comLocal` hangs
 * straight below that line, as a free bar does in the hands or on the back: a cambered bar's U and dropped plates, a
 * farmer's handle's pipe, a T-bell's post. A centre of mass within 2 cm of the line leaves the state as it is: a closed
 * grip holds that small a torque, and rolling a trap bar 90° for its frame's 1 cm offset would hang it on edge.
 */
export function rollPlumb(state: PropState, pivot: Vector3, axis: Vector3, comLocal: Vec3): PropState {
  const q = new Quaternion(...state.quat);
  const a = axis.clone().normalize();
  comWorld.set(...comLocal).applyQuaternion(q).add(new Vector3(...state.pos));
  arm.copy(comWorld).sub(pivot).addScaledVector(a, -comWorld.clone().sub(pivot).dot(a));
  down.set(0, -1, 0).addScaledVector(a, a.y);
  if (arm.lengthSq() < 0.02 ** 2 || down.lengthSq() < 1e-8) return state;
  arm.normalize();
  down.normalize();
  const angle = Math.atan2(arm.clone().cross(down).dot(a), arm.dot(down));
  const r = new Quaternion().setFromAxisAngle(a, angle);
  const pos = new Vector3(...state.pos).sub(pivot).applyQuaternion(r).add(pivot);
  const quat = r.multiply(q);
  return { pos: [pos.x, pos.y, pos.z], quat: [quat.x, quat.y, quat.z, quat.w] };
}

/**
 * `carryProp` for a hand-held implement whose weight sits off its grip line: placed in the hands, then rolled about
 * the line through the grips (or one grip's handle axis) so its centre of mass hangs plumb under it.
 */
export function carryPlumb(body: Body, frame: Frame, loaded: LoadedImplement, grasps: Grasp[]): PropState {
  const prop = loaded.props[0];
  const held = grasps.filter((g) => g.prop === prop.id);
  const state = carryProp(body, frame, prop, held);
  const centres = held.map((g) => gripCenter(body, frame, g.side, g.grip, g.handle.radius));
  pivotWorld.copy(centres[0]);
  const axis =
    centres.length === 2 && centres[0].distanceTo(centres[1]) > 0.02
      ? centres[1].clone().sub(centres[0])
      : new Vector3(...held[0].handle.axis).applyQuaternion(new Quaternion(...state.quat));
  return rollPlumb(state, pivotWorld, axis, loaded.com);
}

/** World centre of mass of a loaded implement in a state: where its weight acts. */
export function implementComAt(loaded: LoadedImplement, state: PropState): Vec3 {
  const p = new Vector3(...loaded.com).applyQuaternion(new Quaternion(...state.quat)).add(new Vector3(...state.pos));
  return [p.x, p.y, p.z];
}
