import { clamp, rad } from "../math";
import { defineMachine, FEET, HANDS, rotX } from "./core";
import { pullRange } from "./lever-row";

export interface StandingTBarRowState {
  /** How far the lever has lifted off its stop, in degrees (0..35): the handles rise and come back with it. */
  liftDeg: number;
}

/** Unsupported standing T-bar row: one floor lever pivoting behind the heels, a handle yoke and a plate sleeve in front. */
export const standingTBarRowMachine = defineMachine<StandingTBarRowState>({
  id: "standing-t-bar-row",
  defaults: { liftDeg: 0 },
  normalize: (s, spec) => {
    const [lo, hi] = pullRange(spec, -1, "lever");
    return { liftDeg: clamp(s.liftDeg, lo, hi) };
  },
  nodes: (s) => ({ lever: rotX(-rad(s.liftDeg)) }),
  contacts: (p) => ({ [`${p}.footplate_`]: FEET, [`${p}.grip_`]: HANDS }),
  cameraHint: { view: "Side" },
});
