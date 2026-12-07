import { clamp, deg, rad } from "../math";
import { defineMachine, HANDS, PRESS_BACK_PAD, rotX, SEAT_PAD, slideY, specParam, type MachineSpec } from "./core";

export interface LeverPressState {
  /** How far both arms have turned from bind toward the press (deg). */
  pressDeg: number;
  pressDegL?: number;
  pressDegR?: number;
  /** Seat height change from bind (m), inside the seat rail's travel. */
  seatOffset: number;
}

/** The press range in degrees: the axle's limits, which turn the other way (negative X lifts the handles). */
const pressRange = (spec: MachineSpec): [number, number] => {
  const p = spec.anchors.pivots!.arm_L;
  return [-deg(p.maxAngleRad), -deg(p.minAngleRad)];
};

/**
 * Two press arms on rear or overhead axles, turned about world X. Pin-loaded ones (`lift`, metres of stack per
 * radian of press) raise their selector stack; plate-loaded ones carry plate horns instead (`hornPlates`).
 */
function leverPress(id: string, lift?: number) {
  return defineMachine<LeverPressState>({
    id,
    defaults: { pressDeg: 0, seatOffset: 0 },
    normalize: (s, spec) => {
      const [lo, hi] = pressRange(spec);
      const seat = spec.anchors.rails!.seat;
      return {
        pressDeg: clamp(s.pressDeg, lo, hi),
        pressDegL: clamp(s.pressDegL ?? s.pressDeg, lo, hi),
        pressDegR: clamp(s.pressDegR ?? s.pressDeg, lo, hi),
        seatOffset: clamp(s.seatOffset, seat.minTravel, seat.maxTravel),
      };
    },
    nodes(s, spec) {
      const l = s.pressDegL ?? s.pressDeg;
      const r = s.pressDegR ?? s.pressDeg;
      return {
        arm_L: rotX(-rad(l)),
        arm_R: rotX(-rad(r)),
        seat: slideY(s.seatOffset),
        ...(lift ? { stack: slideY(clamp(lift * rad(Math.max(0, (l + r) / 2)), 0, specParam(spec, "stackTravel"))) } : {}),
      };
    },
    rest: { pressDeg: 0, pressDegL: 0, pressDegR: 0 },
    contacts: (p) => ({ [`${p}.back_pad`]: PRESS_BACK_PAD, [`${p}.seat_pad`]: SEAT_PAD, [`${p}.grip_`]: HANDS }),
    cameraHint: { view: "Angle" },
  });
}

/** Pin-loaded shoulder press with forward-pointing neutral grips. */
export const shoulderPressMachine = leverPress("shoulder-press-machine", 0.3);
/** Plate-loaded shoulder press with overhand grips out to the sides. */
export const plateLoadedShoulderPressMachine = leverPress("plate-loaded-shoulder-press");
/** Plate-loaded seated incline press: the arms come down from axles above and behind the head. */
export const plateLoadedInclinePressMachine = leverPress("plate-loaded-incline-press");
/** The pin-loaded shoulder press with overhand grips out to the sides, where the plate-loaded one has them. */
export const shoulderPressMachineOverhand = leverPress("shoulder-press-machine-overhand", 0.3);
/** The plate-loaded shoulder press with forward-pointing neutral grips, where the pin-loaded one has them. */
export const plateLoadedShoulderPressNeutralMachine = leverPress("plate-loaded-shoulder-press-neutral");
/** The seated incline press with a selector stack in place of the horns. */
export const pinLoadedInclinePressMachine = leverPress("pin-loaded-incline-press", 0.3);
