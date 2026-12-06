import { clamp } from "../math";
import { defineMachine, FEET, HANDS, slideY, specParam } from "./core";
import { clampLever, leverNode, stackRise } from "./arm-levers";

export interface MultiFlightState {
  /** Height of each carriage's axle above the floor (m), 0.85-1.75: on the working shoulder. */
  axleYL: number;
  axleYR: number;
  /** Each arm's swing from hanging straight down (deg), positive swinging its handle out to its own side. */
  swingDegL: number;
  swingDegR: number;
  /** Where each arm's start pin rests it (deg), set in 15° steps on the real machine. */
  restDegL: number;
  restDegR: number;
}

/**
 * Standing multi flight: a column at the back with two carriages that slide on Y, each carrying an arm that swings in
 * the plane parallel to the column face (axle along Z) and ends in a long handle pointing +Z. One stack, lifted by
 * both arms' travel away from their start pins.
 */
export const armMultiFlightMachine = defineMachine<MultiFlightState>({
  id: "arm-multi-flight",
  defaults: { axleYL: 1.536, axleYR: 1.536, swingDegL: 0, swingDegR: 0, restDegL: 0, restDegR: 0 },
  normalize: (s, spec) => {
    const rail = spec.anchors.rails!.carriage_L;
    const bind = specParam(spec, "bindAxleY");
    const y = (v: number) => bind + clamp(v - bind, rail.minTravel, rail.maxTravel);
    return {
      axleYL: y(s.axleYL),
      axleYR: y(s.axleYR),
      swingDegL: clampLever(spec, "arm_L", s.swingDegL),
      swingDegR: clampLever(spec, "arm_R", s.swingDegR),
      restDegL: clampLever(spec, "arm_L", s.restDegL),
      restDegR: clampLever(spec, "arm_R", s.restDegR),
    };
  },
  nodes: (s, spec) => {
    const bind = specParam(spec, "bindAxleY");
    return {
      carriage_L: slideY(s.axleYL - bind),
      carriage_R: slideY(s.axleYR - bind),
      arm_L: leverNode(spec, "arm_L", s.swingDegL),
      arm_R: leverNode(spec, "arm_R", s.swingDegR),
      stack: slideY(stackRise(spec, Math.abs(s.swingDegL - s.restDegL) + Math.abs(s.swingDegR - s.restDegR))),
    };
  },
  contacts: (p) => ({ [`${p}.deck`]: FEET, [`${p}.grip_`]: HANDS }),
  cameraHint: { view: "Angle" },
});
