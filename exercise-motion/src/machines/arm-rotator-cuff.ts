import { ARMS, BACK_PAD, defineMachine, HANDS, SEAT_PAD, slideY } from "./core";
import { clampLever, leverNode, seatTravel, stackRise } from "./arm-levers";

export interface RotatorCuffState {
  /** Forearm turn about the vertical axle through the elbow (deg): + in across the belly, - out; 0 straight ahead. */
  rotateDeg: number;
  rotateDegL?: number;
  rotateDegR?: number;
  /** Which way the stack resists: "external" pulls the forearm in (the lift turns it out), "internal" the reverse. */
  direction: "external" | "internal";
  /** Where the pin rests the arms (deg): across the belly for external rotation, turned out for internal. */
  restDeg: number;
  /**
   * Per arm: each arm has its own pin. Resting across the belly the two handles cross, so a one-arm set pins the idle
   * arm turned out of the way.
   */
  restDegL?: number;
  restDegR?: number;
  seatOffset: number;
}

/**
 * Seated rotator cuff machine: the upper arm by the side against an outer pad, the elbow at 90° on a vertical axle,
 * the hand on an upright handle 0.345 m out. One stack, re-pinned for either direction.
 */
export const armRotatorCuffMachine = defineMachine<RotatorCuffState>({
  id: "arm-rotator-cuff",
  defaults: { rotateDeg: 0, direction: "external", restDeg: 60, seatOffset: 0 },
  normalize: (s, spec) => ({
    rotateDeg: clampLever(spec, "arm_L", s.rotateDeg),
    rotateDegL: clampLever(spec, "arm_L", s.rotateDegL ?? s.rotateDeg),
    rotateDegR: clampLever(spec, "arm_R", s.rotateDegR ?? s.rotateDeg),
    direction: s.direction,
    restDeg: clampLever(spec, "arm_L", s.restDeg),
    restDegL: clampLever(spec, "arm_L", s.restDegL ?? s.restDeg),
    restDegR: clampLever(spec, "arm_R", s.restDegR ?? s.restDeg),
    seatOffset: seatTravel(spec, s.seatOffset),
  }),
  nodes: (s, spec) => {
    const l = s.rotateDegL ?? s.rotateDeg;
    const r = s.rotateDegR ?? s.rotateDeg;
    const away = (a: number, rest: number) => Math.max(0, s.direction === "external" ? rest - a : a - rest);
    return {
      arm_L: leverNode(spec, "arm_L", l),
      arm_R: leverNode(spec, "arm_R", r),
      seat: slideY(s.seatOffset),
      stack: slideY(stackRise(spec, away(l, s.restDegL ?? s.restDeg) + away(r, s.restDegR ?? s.restDeg))),
    };
  },
  contacts: (p) => ({ [`${p}.arm_pad_`]: ARMS, [`${p}.back_pad`]: BACK_PAD, [`${p}.seat_pad`]: SEAT_PAD, [`${p}.grip_`]: HANDS }),
  cameraHint: { view: "Angle" },
});
