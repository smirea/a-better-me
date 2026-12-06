import { defineMachine, FEET, SHINS, slideY } from "./core";
import { legCalfRail } from "./leg-curl-calf-range";

export interface SissySquatState {
  /** Calf pad height from its default (m, -0.09..0.01; the pad's top 0.31..0.41 above the deck, 0.41..0.51 above the floor). */
  calfPadOffset: number;
  /** Foot rollers' height from their lowest, snug over this lifter's insteps (m, 0..0.085). */
  footRollerOffset: number;
}

/** Sissy squat stand: deck, a calf pad behind the upper calves and foot rollers over the insteps. Static during a rep. */
export const sissySquatMachine = defineMachine<SissySquatState>({
  id: "sissy-squat",
  defaults: { calfPadOffset: 0, footRollerOffset: 0 },
  normalize: (s, spec) => ({
    calfPadOffset: legCalfRail(spec, "calf_pad", s.calfPadOffset).t,
    footRollerOffset: legCalfRail(spec, "foot_roller", s.footRollerOffset).t,
  }),
  nodes: (s) => ({ calf_pad: slideY(s.calfPadOffset), foot_roller: slideY(s.footRollerOffset) }),
  contacts: (p) => ({
    [`${p}.deck`]: FEET,
    [`${p}.calf_pad`]: { ...SHINS, thigh_L: 0.02, thigh_R: 0.02 },
    [`${p}.foot_roller_`]: FEET,
  }),
  cameraHint: { view: "Side" },
});
