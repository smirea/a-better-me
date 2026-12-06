import { clamp, deg, rad } from "../math";
import { BACK_PAD, defineMachine, FEET, HANDS, rotX, SEAT_PAD } from "./core";

export interface LeverageLegPressState {
  /** How far the arm has swung away from its stop (deg, 0..40); negative X rotation presses the plate away. */
  pressDeg: number;
}

/** Plate-loaded leverage leg press: the footplate rides an arm pivoting low in front of it. */
export const leverageLegPressMachine = defineMachine<LeverageLegPressState>({
  id: "leverage-leg-press",
  defaults: { pressDeg: 0 },
  normalize: (s, spec) => {
    const p = spec.anchors.pivots!.arm;
    return { pressDeg: clamp(s.pressDeg, -deg(p.maxAngleRad), -deg(p.minAngleRad)) };
  },
  nodes: (s) => ({ arm: rotX(-rad(s.pressDeg)) }),
  contacts: (p) => ({
    [`${p}.back_pad`]: BACK_PAD,
    [`${p}.seat_pad`]: SEAT_PAD,
    [`${p}.footplate`]: FEET,
    [`${p}.grip_`]: HANDS,
  }),
  cameraHint: { view: "Side" },
});
