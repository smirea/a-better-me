import { clamp, rad } from "../math";
import { defineMachine, HANDS, PRESS_BACK_PAD, rotY, SEAT_PAD, slideY, specParam } from "./core";

export interface PecDeckState {
  /**
   * How far each arm has swung out from straight ahead of the pad (+Z), in degrees: about -17 brings the handles
   * together in front of a lifter sitting against the pad, 90 is the flye's T, and about 190 brings them together
   * in front of a lifter facing the pad.
   */
  openDeg: number;
  openDegL?: number;
  openDegR?: number;
  /** Where the selector pins stop the arms, the angle the stack rests at (deg). */
  restDeg: number;
  /** Seat height change from bind (m). */
  seatOffset: number;
}

/** Stack lift per radian an arm turns away from its stop; the flyes size what each handle carries from it. */
export const PEC_DECK_LIFT = 0.24;

export const pecDeckMachine = defineMachine<PecDeckState>({
  id: "pec-deck",
  defaults: { openDeg: 0, restDeg: 90, seatOffset: 0 },
  normalize: (s, spec) => {
    const p = spec.anchors.pivots!.arm_L;
    const [lo, hi] = [(p.minAngleRad * 180) / Math.PI, (p.maxAngleRad * 180) / Math.PI];
    const seat = spec.anchors.rails!.seat;
    return {
      openDeg: clamp(s.openDeg, lo, hi),
      openDegL: clamp(s.openDegL ?? s.openDeg, lo, hi),
      openDegR: clamp(s.openDegR ?? s.openDeg, lo, hi),
      restDeg: clamp(s.restDeg, lo, hi),
      seatOffset: clamp(s.seatOffset, seat.minTravel, seat.maxTravel),
    };
  },
  nodes(s, spec) {
    const l = s.openDegL ?? s.openDeg;
    const r = s.openDegR ?? s.openDeg;
    const away = (Math.abs(rad(l - s.restDeg)) + Math.abs(rad(r - s.restDeg))) / 2;
    return {
      arm_L: rotY(rad(l)),
      arm_R: rotY(-rad(r)),
      seat: slideY(s.seatOffset),
      stack: slideY(clamp(PEC_DECK_LIFT * away, 0, specParam(spec, "stackTravel"))),
    };
  },
  contacts: (p) => ({ [`${p}.back_pad`]: { ...PRESS_BACK_PAD, thigh_L: 0.02, thigh_R: 0.02 }, [`${p}.seat_pad`]: SEAT_PAD, [`${p}.grip_`]: HANDS }),
  cameraHint: { view: "Angle" },
});
