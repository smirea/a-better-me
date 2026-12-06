import { clamp, rad } from "../math";
import { defineMachine, FEET, rotX, SHINS, slideY, specParam } from "./core";

export interface SplitSquatStandState {
  /** Height of the roller's axis (m, 0.30..0.64). Its top is `rollerRadius` higher. */
  rollerY: number;
  /** The roller's turn as the foot rolls on it (deg about +X). */
  rollerDeg: number;
}

/** Split squat roller stand: a padded roller between two uprights, set to about knee height behind the lifter. */
export const splitSquatStandMachine = defineMachine<SplitSquatStandState>({
  id: "split-squat-stand",
  defaults: { rollerY: 0.45, rollerDeg: 0 },
  normalize: (s, spec) => {
    const rail = spec.anchors.rails!.carriage;
    const rest = specParam(spec, "rollerY");
    return { rollerY: clamp(s.rollerY, rest + rail.minTravel, rest + rail.maxTravel), rollerDeg: s.rollerDeg };
  },
  nodes: (s, spec) => ({ carriage: slideY(s.rollerY - specParam(spec, "rollerY")), roller: rotX(rad(s.rollerDeg)) }),
  contacts: (p) => ({ [`${p}.roller`]: { ...FEET, ...SHINS } }),
  cameraHint: { view: "Side" },
});
