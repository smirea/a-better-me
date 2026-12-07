import { clamp, deg, rad } from "../math";
import { defineMachine, FEET, HANDS, rotX } from "./core";
import { SHOULDER_PADS } from "./leg-squat-contacts";

export interface LeverageSquatState {
  /** How far the yoke has risen from the lever's stopper (deg); the spec's `lockoutDeg` is the canonical lifter standing. */
  liftDeg: number;
}

/** Leverage squat: a yoke of shoulder pads and handles on a lever pivoting on the column the lifter faces. */
export const leverageSquatMachine = defineMachine<LeverageSquatState>({
  id: "leverage-squat",
  defaults: { liftDeg: 0 },
  // The lever rests on its stopper at bind.
  rest: { liftDeg: 0 },
  normalize: (s, spec) => {
    const p = spec.anchors.pivots!.lever;
    return { liftDeg: clamp(s.liftDeg, deg(p.minAngleRad), deg(p.maxAngleRad)) };
  },
  nodes: (s) => ({ lever: rotX(rad(s.liftDeg)) }),
  contacts: (p) => ({
    [`${p}.shoulder_pad_`]: SHOULDER_PADS,
    [`${p}.platform`]: FEET,
    [`${p}.grip_`]: HANDS,
  }),
  cameraHint: { view: "Side" },
});
