import { clamp, deg, rad } from "../math";
import { BACK_PAD, defineMachine, FEET, HANDS, type NodeStates, rotX, slideAlong, specParam } from "./core";
import { SHOULDER_PADS } from "./leg-squat-contacts";

export interface HackSquatState {
  /** Carriage travel up the rails from its bottom stop (m, 0..0.70); about 0.55 is the canonical lifter's lockout. */
  carriageTravel: number;
  /** Footplate angle toes-up from level (deg, 20..30). */
  footplateDeg: number;
}

/** A 45° plate-loaded hack squat: back and shoulder pads, handles and horns ride one carriage up and back on the rails. */
export const hackSquatMachine = defineMachine<HackSquatState>({
  id: "hack-squat",
  defaults: { carriageTravel: 0, footplateDeg: 25 },
  // The loaded carriage sits on its bottom stops.
  rest: { carriageTravel: 0 },
  normalize: (s, spec) => {
    const r = spec.anchors.rails!.carriage;
    const p = spec.anchors.pivots!.footplate;
    const base = specParam(spec, "footplateDeg");
    return {
      carriageTravel: clamp(s.carriageTravel, r.minTravel, r.maxTravel),
      footplateDeg: clamp(s.footplateDeg, base + deg(p.minAngleRad), base + deg(p.maxAngleRad)),
    };
  },
  nodes: (s, spec) => {
    const nodes: NodeStates = { carriage: slideAlong(spec.anchors.rails!.carriage.dir, s.carriageTravel) };
    const tilt = s.footplateDeg - specParam(spec, "footplateDeg");
    // Only a non-default plate gets a node state: under `drive` every listed node becomes a moving prop.
    if (Math.abs(tilt) > 1e-9) nodes.footplate = rotX(-rad(tilt));
    return nodes;
  },
  contacts: (p) => ({
    [`${p}.back_pad`]: BACK_PAD,
    [`${p}.head_pad`]: BACK_PAD,
    [`${p}.shoulder_pad_`]: SHOULDER_PADS,
    [`${p}.footplate`]: FEET,
    [`${p}.grip_`]: HANDS,
  }),
  cameraHint: { view: "Side" },
});
