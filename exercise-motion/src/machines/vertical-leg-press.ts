import { clamp } from "../math";
import { BACK_PAD, defineMachine, FEET, HANDS, slideAlong } from "./core";

export interface VerticalLegPressState {
  /** Sled travel straight up from its bottom stop (m, 0..0.62). */
  sledTravel: number;
}

/** Vertical leg press: the lifter lies under a footplate that rides two vertical rails overhead. */
export const verticalLegPressMachine = defineMachine<VerticalLegPressState>({
  id: "vertical-leg-press",
  defaults: { sledTravel: 0 },
  normalize: (s, spec) => {
    const r = spec.anchors.rails!.sled;
    return { sledTravel: clamp(s.sledTravel, r.minTravel, r.maxTravel) };
  },
  nodes: (s, spec) => ({ sled: slideAlong(spec.anchors.rails!.sled.dir, s.sledTravel) }),
  contacts: (p) => ({
    [`${p}.back_pad`]: BACK_PAD,
    [`${p}.head_pad`]: BACK_PAD,
    [`${p}.footplate`]: FEET,
    [`${p}.grip_`]: HANDS,
  }),
  cameraHint: { view: "Side" },
});
