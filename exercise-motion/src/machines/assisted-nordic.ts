import { clamp, rad } from "../math";
import { defineMachine, FEET, HANDS, rotX, SHINS, slideAlong, slideY, THIGHS } from "./core";
import { legCalfPivotRange, legCalfRail } from "./leg-curl-calf-range";

export interface AssistedNordicState {
  /** How far the lever and the lifter's body have leaned forward from the bind pose (deg, -5..80). */
  leanDeg: number;
  /** Chest pad setting along the lever from its default (m, -0.22..0.06; + away from the knees). */
  padOffset: number;
  /** Ankle roller height from its default (m, -0.02..0.05). */
  rollerOffset: number;
}

/** Assisted Nordic curl: knee pads on the axle line, ankle roller behind, chest pad on a counterweighted lever. */
export const assistedNordicMachine = defineMachine<AssistedNordicState>({
  id: "assisted-nordic",
  defaults: { leanDeg: 0, padOffset: 0, rollerOffset: 0 },
  normalize: (s, spec) => {
    const [lo, hi] = legCalfPivotRange(spec, "lever", 1);
    return {
      leanDeg: clamp(s.leanDeg, lo, hi),
      padOffset: legCalfRail(spec, "chest_pad", s.padOffset).t,
      rollerOffset: legCalfRail(spec, "ankle_roller", s.rollerOffset).t,
    };
  },
  nodes: (s, spec) => {
    const pad = legCalfRail(spec, "chest_pad", s.padOffset);
    return { lever: rotX(rad(s.leanDeg)), chest_pad: slideAlong(pad.dir, pad.t), ankle_roller: slideY(s.rollerOffset) };
  },
  contacts: (p): Record<string, Record<string, number>> => ({
    [`${p}.knee_pad_`]: { ...SHINS, ...THIGHS, ...FEET },
    [`${p}.ankle_roller`]: { ...SHINS, ...FEET },
    [`${p}.chest_pad`]: { chest: 0.03, abdomen: 0.03, girdle: 0.02, forearm_L: 0.02, forearm_R: 0.02 },
    [`${p}.grip_`]: HANDS,
  }),
  cameraHint: { view: "Side" },
});
