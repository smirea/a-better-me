import { clamp, rad } from "../math";
import { defineMachine, HANDS, PRESS_BACK_PAD, rotX, SEAT_PAD, slideY, specParam } from "./core";

export interface ChestPressState {
  /** Forward swing of both arms from the chest (deg, -10..40). */
  pressDeg: number;
  pressDegL?: number;
  pressDegR?: number;
  /** Seat height change from bind (m), inside the seat rail's travel. */
  seatOffset?: number;
}

/** Stack lift per radian of arm swing (lever ratio). */
const LIFT = 0.42;
/** The arms' stop, where the stack sits on its pin (deg). */
const REST = -10;

export const chestPressMachine = defineMachine<ChestPressState>({
  id: "chest-press-machine",
  defaults: { pressDeg: 0, seatOffset: 0 },
  normalize: (s, spec) => {
    const seat = spec.anchors.rails!.seat;
    return {
      pressDeg: clamp(s.pressDeg, -10, 40),
      pressDegL: clamp(s.pressDegL ?? s.pressDeg, -10, 40),
      pressDegR: clamp(s.pressDegR ?? s.pressDeg, -10, 40),
      seatOffset: clamp(s.seatOffset ?? 0, seat.minTravel, seat.maxTravel),
    };
  },
  nodes(s, spec) {
    const l = s.pressDegL ?? s.pressDeg;
    const r = s.pressDegR ?? s.pressDeg;
    const lift = LIFT * rad(Math.max(0, (l + r) / 2 - REST));
    return {
      arm_L: rotX(-rad(l)),
      arm_R: rotX(-rad(r)),
      stack: slideY(clamp(lift, 0, specParam(spec, "stackTravel"))),
      seat: slideY(s.seatOffset ?? 0),
    };
  },
  contacts: (p) => ({ [`${p}.back_pad`]: PRESS_BACK_PAD, [`${p}.seat_pad`]: SEAT_PAD, [`${p}.grip_`]: HANDS }),
});
