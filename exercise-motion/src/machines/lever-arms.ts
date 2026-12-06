import { clamp, deg, rad } from "../math";
import { ARMS, BACK_PAD, defineMachine, HANDS, rotX, SEAT_PAD, slideY, specParam, THIGHS, type MachineSpec } from "./core";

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
  /**
   * The combo machine's two settings. "extension" re-pins the plate horn 155° round the axle, behind and below it with
   * the elbows bent, so the plates resist straightening them: the same pad, axle and bar serve a triceps extension.
   */
  mode: "curl" | "extension";
  seatOffset: number;
}

/** How far the horn arm turns round the axle (deg, the curl's sense) for the triceps extension. */
export const PREACHER_EXTENSION_HORN_DEG = 155;

/** Plate-loaded preacher curl / triceps extension combo: one lever on an axle through the elbows, a plate horn on the lifter's left. */
export const preacherCurlMachine = defineMachine<PreacherCurlState>({
  id: "preacher-curl-machine",
  defaults: { curlDeg: 0, mode: "curl", seatOffset: 0 },
  normalize: (s, spec) => {
    const [lo, hi] = range(spec, "lever", -1);
    return { curlDeg: clamp(s.curlDeg, lo, hi), mode: s.mode, seatOffset: seatTravel(s, spec) };
  },
  nodes: (s) => ({
    lever: rotX(-rad(s.curlDeg)),
    horn_arm: rotX(s.mode === "extension" ? -rad(PREACHER_EXTENSION_HORN_DEG) : 0),
    seat: slideY(s.seatOffset),
  }),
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
  /** Thigh roller height change from bind (m); bind leaves it 3 cm over the lifter's thighs at seat 0. */
  thighPadOffset?: number;
}

/** Stack lift per radian the pin-loaded dip's arms push down. */
export const DIP_LIFT = 0.35;

/**
 * Seated dip: see-saw arms on axles behind the seat, narrow grips (`handle_*`, triceps) and wide ones (`wide_*`,
 * chest) beside the torso, a thigh roller on its own rail. `seated-dip-machine` carries plate horns at the back,
 * `pin-loaded-seated-dip` a stack.
 */
function seatedDip(id: string) {
  return defineMachine<SeatedDipState>({
    id,
    defaults: { dipDeg: 0, seatOffset: 0, thighPadOffset: 0 },
    normalize: (s, spec) => {
      const [lo, hi] = range(spec, "arm_L", 1);
      const pad = spec.anchors.rails!.thigh_pad;
      return {
        dipDeg: clamp(s.dipDeg, lo, hi),
        dipDegL: clamp(s.dipDegL ?? s.dipDeg, lo, hi),
        dipDegR: clamp(s.dipDegR ?? s.dipDeg, lo, hi),
        seatOffset: seatTravel(s, spec),
        thighPadOffset: clamp(s.thighPadOffset ?? 0, pad.minTravel, pad.maxTravel),
      };
    },
    nodes: (s, spec) => {
      const l = s.dipDegL ?? s.dipDeg;
      const r = s.dipDegR ?? s.dipDeg;
      return {
        arm_L: rotX(rad(l)),
        arm_R: rotX(rad(r)),
        seat: slideY(s.seatOffset),
        thigh_pad: slideY(s.thighPadOffset ?? 0),
        ...(spec.nodes.stack ? { stack: slideY(clamp(DIP_LIFT * rad(Math.max(0, (l + r) / 2)), 0, specParam(spec, "stackTravel"))) } : {}),
      };
    },
    contacts: (p) => ({ [`${p}.back_pad`]: BACK_PAD, [`${p}.seat_pad`]: SEAT_PAD, [`${p}.grip_`]: HANDS, [`${p}.thigh_pad_`]: THIGHS }),
    cameraHint: { view: "Side" },
  });
}

export const seatedDipMachine = seatedDip("seated-dip-machine");
export const pinLoadedSeatedDipMachine = seatedDip("pin-loaded-seated-dip");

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
