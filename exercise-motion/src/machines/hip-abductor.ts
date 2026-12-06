import { Euler, Quaternion, Vector3 } from "three";
import { clamp, deg, rad } from "../math";
import { BACK_PAD, defineMachine, FEET, HANDS, SEAT_PAD, SHINS, slideAlong, slideY, specParam, THIGHS, type MachineSpec, type NodeState } from "./core";

/** The limits of pivot `key` in degrees. */
export const pivotRange = (spec: MachineSpec, key: string): [number, number] => {
  const p = spec.anchors.pivots?.[key];
  if (!p) throw new Error(`${spec.id}: no pivot "${key}"`);
  return [deg(p.minAngleRad), deg(p.maxAngleRad)];
};

/**
 * Pivot `key`'s node turned `degrees` about the pivot's own axis, clamped to its limits. The pivots here run along
 * tilted or mirrored axes (each arm's axis points so that a positive turn opens it), which `rotX`/`rotY` can't say.
 */
export function pivotTurn(spec: MachineSpec, key: string, degrees: number): NodeState {
  const [lo, hi] = pivotRange(spec, key);
  const axis = new Vector3(...spec.anchors.pivots![key].axis).normalize();
  const q = new Quaternion().setFromAxisAngle(axis, rad(clamp(degrees, lo, hi)));
  const e = new Euler().setFromQuaternion(q, "XYZ");
  return { rotOffset: [e.x, e.y, e.z] };
}

const KNEE_PADS = { ...THIGHS, shank_L: 0.03, shank_R: 0.03 };

export interface HipAbductorAdductorState {
  /** How far both arms have opened from bind (deg; bind is the knees hip-width apart, thighs straight ahead). */
  openDeg: number;
  /** One arm's opening when the sides differ; unset follows `openDeg`. */
  openDegL?: number;
  openDegR?: number;
  /** Knee pads swivelled about their posts: 0 faces the outer knees (abduction), 180 the inner knees (adduction). */
  padDeg: number;
  /** Where the start selector stops the arms (deg of opening): the load begins as the arms leave it. */
  startDeg: number;
  /** Backrest recline from bind (deg, 0..25; bind is 10° behind vertical). */
  reclineDeg: number;
}

const adducting = (s: { padDeg: number }) => s.padDeg >= 90;

/** Mean angle (rad) the arms have travelled from the start stop in the working direction. */
const loadAngle = (s: HipAbductorAdductorState): number => {
  const sides = [s.openDegL ?? s.openDeg, s.openDegR ?? s.openDeg];
  const away = sides.map((a) => Math.max(0, adducting(s) ? s.startDeg - a : a - s.startDeg));
  return rad((away[0] + away[1]) / 2);
};

function hipAbductorAdductor(id: string, plate: boolean) {
  return defineMachine<HipAbductorAdductorState>({
    id,
    defaults: { openDeg: 0, padDeg: 0, startDeg: 0, reclineDeg: 0 },
    normalize: (s, spec) => {
      const [lo, hi] = pivotRange(spec, "arm_L");
      const [rLo, rHi] = pivotRange(spec, "backrest");
      return {
        openDeg: clamp(s.openDeg, lo, hi),
        ...(s.openDegL === undefined ? {} : { openDegL: clamp(s.openDegL, lo, hi) }),
        ...(s.openDegR === undefined ? {} : { openDegR: clamp(s.openDegR, lo, hi) }),
        padDeg: s.padDeg >= 90 ? 180 : 0,
        startDeg: clamp(s.startDeg, lo, hi),
        reclineDeg: clamp(s.reclineDeg, -rHi, -rLo),
      };
    },
    nodes(s, spec) {
      const load = loadAngle(s);
      return {
        arm_L: pivotTurn(spec, "arm_L", s.openDegL ?? s.openDeg),
        arm_R: pivotTurn(spec, "arm_R", s.openDegR ?? s.openDeg),
        pad_L: pivotTurn(spec, "pad_L", s.padDeg),
        pad_R: pivotTurn(spec, "pad_R", s.padDeg),
        backrest: pivotTurn(spec, "backrest", -s.reclineDeg),
        ...(plate
          ? { weight_arm: pivotTurn(spec, "weight_arm", specParam(spec, "weightArmRatio") * deg(load)) }
          : { stack: slideY(clamp(specParam(spec, "stackPerRad") * load, 0, specParam(spec, "stackTravel"))) }),
      };
    },
    contacts: (p) => ({
      [`${p}.seat_pad`]: SEAT_PAD,
      [`${p}.back_pad`]: BACK_PAD,
      [`${p}.knee_pad_`]: KNEE_PADS,
      [`${p}.footrest_`]: FEET,
      [`${p}.grip_`]: HANDS,
    }),
    cameraHint: { view: "Angle" },
  });
}

/** Seated abductor/adductor combination with its selector stack in front of the feet. */
export const hipAbductorAdductorMachine = hipAbductorAdductor("hip-abductor-adductor", false);
/** The same seat, arms and pads; plates on a lever behind the backrest (`hornPlates`). */
export const hipAbductorAdductorPlateMachine = hipAbductorAdductor("hip-abductor-adductor-plate", true);

export interface StandingHipAbductorState {
  /** How far both pads have swung out from bind (deg about the ankle-line axles; bind is the knees against them). */
  openDeg: number;
  openDegL?: number;
  openDegR?: number;
  /** Pad height change from bind on each arm (m, -0.20..0.10). */
  padOffset: number;
}

function standingHipAbductor(id: string, plate: boolean) {
  return defineMachine<StandingHipAbductorState>({
    id,
    defaults: { openDeg: 0, padOffset: 0 },
    normalize: (s, spec) => {
      const [lo, hi] = pivotRange(spec, "arm_L");
      const rail = spec.anchors.rails!.pad_L;
      return {
        openDeg: clamp(s.openDeg, lo, hi),
        ...(s.openDegL === undefined ? {} : { openDegL: clamp(s.openDegL, lo, hi) }),
        ...(s.openDegR === undefined ? {} : { openDegR: clamp(s.openDegR, lo, hi) }),
        padOffset: clamp(s.padOffset, rail.minTravel, rail.maxTravel),
      };
    },
    nodes(s, spec) {
      const l = s.openDegL ?? s.openDeg;
      const r = s.openDegR ?? s.openDeg;
      const load = rad((Math.max(0, l) + Math.max(0, r)) / 2);
      const rail = spec.anchors.rails!.pad_L;
      return {
        arm_L: pivotTurn(spec, "arm_L", l),
        arm_R: pivotTurn(spec, "arm_R", r),
        pad_L: slideAlong(rail.dir, s.padOffset),
        pad_R: slideAlong(rail.dir, s.padOffset),
        ...(plate
          ? { weight_arm: pivotTurn(spec, "weight_arm", specParam(spec, "weightArmRatio") * deg(load)) }
          : { stack: slideY(clamp(specParam(spec, "stackPerRad") * load, 0, specParam(spec, "stackTravel"))) }),
      };
    },
    contacts: (p) => ({ [`${p}.footplate_`]: FEET, [`${p}.knee_pad_`]: KNEE_PADS, [`${p}.grip_`]: HANDS }),
    cameraHint: { view: "Angle" },
  });
}

/** Standing abductor, selector stack behind the lifter. */
export const standingHipAbductorMachine = standingHipAbductor("standing-hip-abductor", false);
/** Standing abductor with plates on a lever behind the deck. */
export const standingHipAbductorPlateMachine = standingHipAbductor("standing-hip-abductor-plate", true);

export interface HipAbductor3dState {
  /** How far both lower-leg pads have turned out and down about the tilted axles (deg). */
  openDeg: number;
  openDegL?: number;
  openDegR?: number;
  /** Backrest recline from bind (deg, 0..25). */
  reclineDeg: number;
}

/** 3D abductor: hips belted, the pads on the outer shins turn the whole leg about axes through the hip joints. */
export const hipAbductor3dMachine = defineMachine<HipAbductor3dState>({
  id: "hip-abductor-3d",
  defaults: { openDeg: 0, reclineDeg: 0 },
  normalize: (s, spec) => {
    const [lo, hi] = pivotRange(spec, "arm_L");
    const [rLo, rHi] = pivotRange(spec, "backrest");
    return {
      openDeg: clamp(s.openDeg, lo, hi),
      ...(s.openDegL === undefined ? {} : { openDegL: clamp(s.openDegL, lo, hi) }),
      ...(s.openDegR === undefined ? {} : { openDegR: clamp(s.openDegR, lo, hi) }),
      reclineDeg: clamp(s.reclineDeg, -rHi, -rLo),
    };
  },
  nodes(s, spec) {
    const l = s.openDegL ?? s.openDeg;
    const r = s.openDegR ?? s.openDeg;
    const load = (Math.max(0, l) + Math.max(0, r)) / 2;
    return {
      arm_L: pivotTurn(spec, "arm_L", l),
      arm_R: pivotTurn(spec, "arm_R", r),
      backrest: pivotTurn(spec, "backrest", -s.reclineDeg),
      weight_arm: pivotTurn(spec, "weight_arm", specParam(spec, "weightArmRatio") * load),
    };
  },
  contacts: (p) => ({ [`${p}.seat_pad`]: SEAT_PAD, [`${p}.back_pad`]: BACK_PAD, [`${p}.shin_pad_`]: SHINS, [`${p}.grip_`]: HANDS }),
  cameraHint: { view: "Angle" },
});
