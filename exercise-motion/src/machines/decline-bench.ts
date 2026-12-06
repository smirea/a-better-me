import { clamp } from "../math";
import { BACK_PAD, defineMachine, SEAT_PAD, SHINS, slideAlong, slideY, specParam, THIGHS } from "./core";

export interface DeclineBenchState {
  /** Height of the J-cradles (0.90–1.22 m); the locked-out bar sits near 1.07 m, so about 1.0 m puts them 5 cm under it. */
  hookY: number;
  /**
   * Where the second leg roller sits: 0 behind the calves just under the knees (the press station's shin hold), 1 over
   * the front of the ankles with the knees bent about 90° over the seat's end (the sit-up and crunch hold).
   */
  legRoller: number;
}

export const declineBenchMachine = defineMachine<DeclineBenchState>({
  id: "decline-bench",
  defaults: { hookY: 1.12, legRoller: 0 },
  normalize: (s, spec) => ({
    hookY: clamp(s.hookY, specParam(spec, "hookMin"), specParam(spec, "hookMax")),
    legRoller: clamp(s.legRoller, 0, 1),
  }),
  nodes(s, spec) {
    const dh = s.hookY - specParam(spec, "hookY");
    const slide = spec.anchors.rails!.leg_slide;
    return {
      jhook_L: slideY(dh),
      jhook_R: slideY(dh),
      leg_slide: slideAlong(slide.dir, s.legRoller * specParam(spec, "legSlide")),
      leg_roller: slideAlong([0, 0, 1], s.legRoller * specParam(spec, "legOut")),
    };
  },
  contacts: (p) => ({
    [`${p}.back_pad`]: BACK_PAD,
    // The calves hang over the seat's front edge with the knees bent round it.
    [`${p}.seat_pad`]: { ...SEAT_PAD, ...SHINS },
    [`${p}.roller_`]: { ...SHINS, ...THIGHS, foot_L: 0.02, foot_R: 0.02 },
  }),
  cameraHint: { view: "Side" },
});
