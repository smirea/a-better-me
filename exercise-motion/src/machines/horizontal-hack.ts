import { clamp } from "../math";
import { BACK_PAD, defineMachine, FEET, HANDS, PRESS_BACK_PAD, SEAT_PAD, slideAlong, slideY, specParam } from "./core";
import { SHOULDER_PADS } from "./leg-squat-contacts";

export interface HorizontalHackState {
  /** Carriage travel away from the footplate (m), from its stop nearest the plate. */
  carriageTravel: number;
}

/** Horizontal hack squat: the lifter lies on a carriage under shoulder pads and presses himself away from an upright plate. */
export const horizontalHackMachine = defineMachine<HorizontalHackState>({
  id: "horizontal-hack",
  defaults: { carriageTravel: 0 },
  // The selected plates sit on the stack with the carriage on its stop nearest the plate.
  rest: { carriageTravel: 0 },
  normalize: (s, spec) => {
    const r = spec.anchors.rails!.carriage;
    return { carriageTravel: clamp(s.carriageTravel, r.minTravel, r.maxTravel) };
  },
  nodes: (s, spec) => ({
    carriage: slideAlong(spec.anchors.rails!.carriage.dir, s.carriageTravel),
    stack: slideY(Math.min(s.carriageTravel * specParam(spec, "stackRatio"), specParam(spec, "stackTravel"))),
  }),
  contacts: (p) => ({
    [`${p}.back_pad`]: BACK_PAD,
    [`${p}.head_pad`]: BACK_PAD,
    [`${p}.shoulder_pad_`]: SHOULDER_PADS,
    [`${p}.footplate`]: FEET,
    [`${p}.grip_`]: HANDS,
  }),
  cameraHint: { view: "Side" },
});

/** Seated hack squat: seat and back ride a carriage up and back along 35° rails, away from a fixed ramp footplate. */
export const seatedHackMachine = defineMachine<HorizontalHackState>({
  id: "horizontal-hack-seated",
  defaults: { carriageTravel: 0 },
  // The loaded carriage sits on its bottom stop, nearest the plate.
  rest: { carriageTravel: 0 },
  normalize: (s, spec) => {
    const r = spec.anchors.rails!.carriage;
    return { carriageTravel: clamp(s.carriageTravel, r.minTravel, r.maxTravel) };
  },
  nodes: (s, spec) => ({ carriage: slideAlong(spec.anchors.rails!.carriage.dir, s.carriageTravel) }),
  contacts: (p) => ({
    // Seated, the hands hold the grips at the hips and the backs of the upper arms rest on the backrest.
    [`${p}.back_pad`]: PRESS_BACK_PAD,
    [`${p}.seat_pad`]: SEAT_PAD,
    [`${p}.footplate`]: FEET,
    [`${p}.grip_`]: HANDS,
  }),
  cameraHint: { view: "Side" },
});
