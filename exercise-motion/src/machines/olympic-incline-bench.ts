import { clamp } from "../math";
import { BACK_PAD, defineMachine, HANDS, SEAT_PAD, slideY, specParam } from "./core";

export interface OlympicInclineBenchState {
  /** Height of the cradles, where a racked bar's underside rests (1.15–1.60 m). About 5 cm under the locked-out bar. */
  hookY: number;
}

export const olympicInclineBenchMachine = defineMachine<OlympicInclineBenchState>({
  id: "olympic-incline-bench",
  defaults: { hookY: 1.43 },
  normalize: (s, spec) => ({ hookY: clamp(s.hookY, specParam(spec, "hookMin"), specParam(spec, "hookMax")) }),
  nodes(s, spec) {
    const dh = s.hookY - specParam(spec, "hookY");
    return { jhook_L: slideY(dh), jhook_R: slideY(dh) };
  },
  contacts: (p) => ({ [`${p}.back_pad`]: BACK_PAD, [`${p}.seat_pad`]: SEAT_PAD, [`${p}.catch_`]: HANDS }),
  cameraHint: { view: "Side" },
});
