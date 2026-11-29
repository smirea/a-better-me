import { clamp } from "../math";
import { BACK_PAD, defineMachine, FEET, HANDS, SEAT_PAD, slideAlong, slideY, specParam } from "./core";

export interface SeatedLegPressState {
  /** Sled travel away from the lifter, from the stack resting on its pin (m, 0..0.48). */
  sledTravel: number;
}

/** A pin-loaded seated leg press: the footplate's sled rolls away on level rails and lifts the stack one for one. */
export const seatedLegPressMachine = defineMachine<SeatedLegPressState>({
  id: "seated-leg-press",
  defaults: { sledTravel: 0 },
  normalize: (s, spec) => {
    const r = spec.anchors.rails!.sled;
    return { sledTravel: clamp(s.sledTravel, r.minTravel, r.maxTravel) };
  },
  nodes: (s, spec) => ({
    sled: slideAlong(spec.anchors.rails!.sled.dir, s.sledTravel),
    stack: slideY(Math.min(s.sledTravel * specParam(spec, "stackRatio"), specParam(spec, "stackTravel"))),
  }),
  contacts: (p) => ({
    [`${p}.back_pad`]: BACK_PAD,
    [`${p}.seat_pad`]: SEAT_PAD,
    [`${p}.footplate`]: FEET,
    [`${p}.grip_`]: HANDS,
  }),
  cameraHint: { view: "Side" },
});
