import { clamp, deg, rad } from "../math";
import { BACK_PAD, defineMachine, FEET, HANDS, rotX, SEAT_PAD, slideY, specParam, type MachineSpec, type NodeStates } from "./core";

/** An arm's lift range in degrees: its axle turns negatively about +X to lift, from the stop at 0. */
const liftRange = (spec: MachineSpec, pivot: string): [number, number] => {
  const p = spec.anchors.pivots![pivot];
  return [-deg(p.maxAngleRad), -deg(p.minAngleRad)];
};

export interface LeverShrugState {
  /** How far both arms have lifted off their stops (deg, 0..35). */
  liftDeg: number;
  liftDegL?: number;
  liftDegR?: number;
}

/**
 * Plate-loaded lever shrug/deadlift machine: two independent arms pivoted at the base end (-Z), each with a low and
 * a high neutral handle at |x| 0.30 and a plate horn at its free end; the lifter stands on a 4 cm deck between them.
 */
export const leverShrugMachine = defineMachine<LeverShrugState>({
  id: "shrug-machine-lever",
  defaults: { liftDeg: 0 },
  normalize: (s, spec) => {
    const [lo, hi] = liftRange(spec, "arm_L");
    return {
      liftDeg: clamp(s.liftDeg, lo, hi),
      liftDegL: clamp(s.liftDegL ?? s.liftDeg, lo, hi),
      liftDegR: clamp(s.liftDegR ?? s.liftDeg, lo, hi),
    };
  },
  nodes: (s) => ({ arm_L: rotX(-rad(s.liftDegL ?? s.liftDeg)), arm_R: rotX(-rad(s.liftDegR ?? s.liftDeg)) }),
  contacts: (p) => ({ [`${p}.deck`]: FEET, [`${p}.grip_`]: HANDS }),
  cameraHint: { view: "Angle" },
});

export interface SeatedShrugState {
  /** How far the handles have lifted off their stops (deg, 0..18). */
  liftDeg: number;
  liftDegL?: number;
  liftDegR?: number;
  seatOffset: number;
}

/** Stack lift per radian of the pin-loaded lever. */
const SHRUG_CAM = 0.30;

function seatedShrug(id: string, pin: boolean) {
  return defineMachine<SeatedShrugState>({
    id,
    defaults: { liftDeg: 0, seatOffset: 0 },
    normalize: (s, spec) => {
      const [lo, hi] = liftRange(spec, pin ? "lever" : "arm_L");
      const seat = spec.anchors.rails!.seat;
      return {
        liftDeg: clamp(s.liftDeg, lo, hi),
        ...(pin ? {} : { liftDegL: clamp(s.liftDegL ?? s.liftDeg, lo, hi), liftDegR: clamp(s.liftDegR ?? s.liftDeg, lo, hi) }),
        seatOffset: clamp(s.seatOffset, seat.minTravel, seat.maxTravel),
      };
    },
    nodes: (s, spec): NodeStates =>
      pin
        ? {
            lever: rotX(-rad(s.liftDeg)),
            seat: slideY(s.seatOffset),
            stack: slideY(clamp(SHRUG_CAM * rad(s.liftDeg), 0, specParam(spec, "stackTravel"))),
          }
        : {
            arm_L: rotX(-rad(s.liftDegL ?? s.liftDeg)),
            arm_R: rotX(-rad(s.liftDegR ?? s.liftDeg)),
            seat: slideY(s.seatOffset),
          },
    contacts: (p) => ({ [`${p}.seat_pad`]: SEAT_PAD, [`${p}.back_pad`]: BACK_PAD, [`${p}.grip_`]: HANDS }),
    cameraHint: { view: "Angle" },
  });
}

/** Hammer-style seated plate-loaded shrug: independent arms pivoted behind the seat, horns at the front. */
export const seatedShrugMachine = seatedShrug("shrug-machine-seated", false);
/** Seated pin-loaded shrug: one lever carrying both handles, the stack on the lifter's left. */
export const seatedPinShrugMachine = seatedShrug("shrug-machine-seated-pin", true);
