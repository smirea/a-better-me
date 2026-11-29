import { clamp, deg, rad } from "../math";
import { ARMS, BACK_PAD, defineMachine, HANDS, rotX, SEAT_PAD, slideY, specParam, type MachineSpec } from "./core";

const seatTravel = (s: { seatOffset: number }, spec: MachineSpec) => {
  const seat = spec.anchors.rails!.seat;
  return clamp(s.seatOffset, seat.minTravel, seat.maxTravel);
};

/** An axle's limits in degrees, for a state angle that turns the node by `sign` times itself about world X. */
const range = (spec: MachineSpec, pivot: string, sign: 1 | -1): [number, number] => {
  const p = spec.anchors.pivots![pivot];
  const ends = [sign * deg(p.minAngleRad), sign * deg(p.maxAngleRad)];
  return [Math.min(...ends), Math.max(...ends)];
};

export interface PreacherCurlState {
  /** How far the handle lever has curled up from straight elbows (deg). */
  curlDeg: number;
  seatOffset: number;
}

/** Plate-loaded preacher curl: one lever on an axle through the elbows, with a plate horn on the lifter's left. */
export const preacherCurlMachine = defineMachine<PreacherCurlState>({
  id: "preacher-curl-machine",
  defaults: { curlDeg: 0, seatOffset: 0 },
  normalize: (s, spec) => {
    const [lo, hi] = range(spec, "lever", -1);
    return { curlDeg: clamp(s.curlDeg, lo, hi), seatOffset: seatTravel(s, spec) };
  },
  nodes: (s) => ({ lever: rotX(-rad(s.curlDeg)), seat: slideY(s.seatOffset) }),
  contacts: (p) => ({
    [`${p}.arm_pad`]: { ...ARMS, chest: 0.03, abdomen: 0.02 },
    [`${p}.seat_pad`]: SEAT_PAD,
    [`${p}.grip_`]: HANDS,
  }),
  cameraHint: { view: "Side" },
});

export interface SeatedDipState {
  /** How far both see-saw arms have pushed the grips down from bind (deg). */
  dipDeg: number;
  dipDegL?: number;
  dipDegR?: number;
  seatOffset: number;
}

/** Plate-loaded seated dip: see-saw arms on axles behind the seat, grips beside the torso, plate horns at the back. */
export const seatedDipMachine = defineMachine<SeatedDipState>({
  id: "seated-dip-machine",
  defaults: { dipDeg: 0, seatOffset: 0 },
  normalize: (s, spec) => {
    const [lo, hi] = range(spec, "arm_L", 1);
    return {
      dipDeg: clamp(s.dipDeg, lo, hi),
      dipDegL: clamp(s.dipDegL ?? s.dipDeg, lo, hi),
      dipDegR: clamp(s.dipDegR ?? s.dipDeg, lo, hi),
      seatOffset: seatTravel(s, spec),
    };
  },
  nodes: (s) => ({
    arm_L: rotX(rad(s.dipDegL ?? s.dipDeg)),
    arm_R: rotX(rad(s.dipDegR ?? s.dipDeg)),
    seat: slideY(s.seatOffset),
  }),
  contacts: (p) => ({ [`${p}.back_pad`]: BACK_PAD, [`${p}.seat_pad`]: SEAT_PAD, [`${p}.grip_`]: HANDS }),
  cameraHint: { view: "Side" },
});

export interface AbCrunchState {
  /** How far the handle and elbow-pad frame has turned forward from bind (deg). */
  crunchDeg: number;
  seatOffset: number;
}

/** Stack lift per radian the frame turns forward. */
const CRUNCH_LIFT = 0.35;

/** Pin-loaded ab crunch: handles beside the head and pads in front of the elbows, on one frame that turns forward. */
export const abCrunchMachine = defineMachine<AbCrunchState>({
  id: "ab-crunch-machine",
  defaults: { crunchDeg: 0, seatOffset: 0 },
  normalize: (s, spec) => {
    const [lo, hi] = range(spec, "arm", 1);
    return { crunchDeg: clamp(s.crunchDeg, lo, hi), seatOffset: seatTravel(s, spec) };
  },
  nodes: (s, spec) => ({
    arm: rotX(rad(s.crunchDeg)),
    seat: slideY(s.seatOffset),
    stack: slideY(clamp(CRUNCH_LIFT * rad(Math.max(0, s.crunchDeg)), 0, specParam(spec, "stackTravel"))),
  }),
  contacts: (p) => ({
    [`${p}.back_pad`]: BACK_PAD,
    [`${p}.seat_pad`]: SEAT_PAD,
    [`${p}.grip_`]: HANDS,
    [`${p}.elbow_pad_`]: ARMS,
  }),
  cameraHint: { view: "Side" },
});
