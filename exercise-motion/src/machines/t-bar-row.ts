import { clamp, rad } from "../math";
import { defineMachine, FEET, HANDS, rotX } from "./core";

export interface TBarRowState {
  /** How far the lever has lifted off its stop, in degrees (0..30): the handles rise with it. */
  liftDeg: number;
}

export const tBarRowMachine = defineMachine<TBarRowState>({
  id: "t-bar-row",
  defaults: { liftDeg: 0 },
  normalize: (s) => ({ liftDeg: clamp(s.liftDeg, 0, 30) }),
  nodes: (s) => ({ lever: rotX(rad(s.liftDeg)) }),
  contacts: (p) => ({
    [`${p}.chest_pad`]: { chest: 0.04, abdomen: 0.03, girdle: 0.03 },
    [`${p}.footplate`]: FEET,
    [`${p}.grip_`]: HANDS,
  }),
  cameraHint: { view: "Side" },
});
