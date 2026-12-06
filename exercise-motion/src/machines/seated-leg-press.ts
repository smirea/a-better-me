import { clamp } from "../math";
import { BACK_PAD, defineMachine, FEET, HANDS, type NodeStates, SEAT_PAD, slideAlong, slideY, specParam } from "./core";

export interface SeatedLegPressState {
  /** Sled travel away from the lifter, from the stack resting on its pin (m, 0..0.48). */
  sledTravel: number;
  /** Seat carriage's shift toward the plate from its bind notch (m, -0.20..0.12). */
  seatOffset?: number;
}

/** A pin-loaded seated leg press: the footplate's sled rolls away on level rails and lifts the stack one for one. */
export const seatedLegPressMachine = defineMachine<SeatedLegPressState>({
  id: "seated-leg-press",
  defaults: { sledTravel: 0 },
  normalize: (s, spec) => {
    const r = spec.anchors.rails!.sled;
    const seat = spec.anchors.rails!.seat;
    return {
      ...s,
      sledTravel: clamp(s.sledTravel, r.minTravel, r.maxTravel),
      seatOffset: clamp(s.seatOffset ?? 0, seat.minTravel, seat.maxTravel),
    };
  },
  nodes: (s, spec) => {
    const nodes: NodeStates = {
      sled: slideAlong(spec.anchors.rails!.sled.dir, s.sledTravel),
      stack: slideY(Math.min(s.sledTravel * specParam(spec, "stackRatio"), specParam(spec, "stackTravel"))),
    };
    // Only a moved seat gets a node state: under `drive` every listed node becomes a moving prop.
    if (s.seatOffset) nodes.seat = slideAlong(spec.anchors.rails!.seat.dir, s.seatOffset);
    return nodes;
  },
  contacts: (p) => ({
    [`${p}.back_pad`]: BACK_PAD,
    [`${p}.seat_pad`]: SEAT_PAD,
    [`${p}.footplate`]: FEET,
    [`${p}.grip_`]: HANDS,
  }),
  cameraHint: { view: "Side" },
});
