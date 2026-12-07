import { clamp, deg, rad } from "../math";
import { defineMachine, FEET, HANDS, rotX, slideAlong } from "./core";

export interface LungeMachineState {
  /** How far the linked levers have lifted the handles from their stops (deg, 0..35). */
  liftDeg: number;
  /** Rear slider's travel along +Z from its centre (m, -0.35..0.30). */
  sliderTravel: number;
}

/** Lunge machine: front foot on a fixed platform, rear forefoot on a slider, hands on low handles of two linked levers. */
export const lungeMachine = defineMachine<LungeMachineState>({
  id: "lunge-machine",
  defaults: { liftDeg: 0, sliderTravel: 0 },
  normalize: (s, spec) => {
    const p = spec.anchors.pivots!.lever_L;
    const r = spec.anchors.rails!.slider;
    return {
      liftDeg: clamp(s.liftDeg, -deg(p.maxAngleRad), -deg(p.minAngleRad)),
      sliderTravel: clamp(s.sliderTravel, r.minTravel, r.maxTravel),
    };
  },
  nodes: (s, spec) => ({
    lever_L: rotX(-rad(s.liftDeg)),
    lever_R: rotX(-rad(s.liftDeg)),
    slider: slideAlong(spec.anchors.rails!.slider.dir, s.sliderTravel),
  }),
  contacts: (p) => ({ [`${p}.platform`]: FEET, [`${p}.slider`]: FEET, [`${p}.grip_`]: HANDS }),
  cameraHint: { view: "Side" },
});
