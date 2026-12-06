import { clamp, deg, rad } from "../math";
import { defineMachine, FEET, HANDS, type NodeStates, rotX, rotY, slideY } from "./core";

export interface BeltSquatLeverState {
  /** Lever angle from level (deg, -12..22); positive raises the chain hook under the hips. */
  leverDeg: number;
  /** How far the safety arm has swung out from under the lever (deg, 0..90). */
  safetyDeg: number;
}

/** Lever-arm belt squat: the lever runs back between the feet from a pivot at the platform's front; plates on its horn. */
export const beltSquatLeverMachine = defineMachine<BeltSquatLeverState>({
  id: "belt-squat-lever",
  defaults: { leverDeg: 0, safetyDeg: 0 },
  normalize: (s, spec) => {
    const p = spec.anchors.pivots!.lever;
    const a = spec.anchors.pivots!.safety_arm;
    return {
      leverDeg: clamp(s.leverDeg, deg(p.minAngleRad), deg(p.maxAngleRad)),
      safetyDeg: clamp(s.safetyDeg, deg(a.minAngleRad), deg(a.maxAngleRad)),
    };
  },
  nodes: (s) => {
    const nodes: NodeStates = { lever: rotX(rad(s.leverDeg)) };
    // Only a swung arm gets a node state: under `drive` every listed node becomes a moving prop.
    if (s.safetyDeg !== 0) nodes.safety_arm = rotY(rad(s.safetyDeg));
    return nodes;
  },
  contacts: (p) => ({ [`${p}.platform`]: FEET, [`${p}.grip_`]: HANDS }),
  cameraHint: { view: "Side" },
});

export interface BeltSquatPulleyState {
  /** Trolley height above its rest (m, 0..0.9), one for one with the cable drawn out of the platform. */
  trolleyTravel: number;
}

/** Pulley belt squat: the cable rises out of the platform between the feet and lifts a plate trolley behind. */
export const beltSquatPulleyMachine = defineMachine<BeltSquatPulleyState>({
  id: "belt-squat-pulley",
  defaults: { trolleyTravel: 0 },
  normalize: (s, spec) => {
    const r = spec.anchors.rails!.trolley;
    return { trolleyTravel: clamp(s.trolleyTravel, r.minTravel, r.maxTravel) };
  },
  nodes: (s) => ({ trolley: slideY(s.trolleyTravel) }),
  contacts: (p) => ({ [`${p}.platform`]: FEET, [`${p}.grip_`]: HANDS }),
  cameraHint: { view: "Side" },
});
