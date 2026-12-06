import { clamp, deg, rad } from "../math";
import { defineMachine, FEET, HANDS, rotX, slideAlong } from "./core";

export interface StandingHipThrustState {
  /** Lever swing from the hinged start (deg); positive carries the pad forward and up as the hips drive through. */
  thrustDeg: number;
  /** Pad height along the arms off its bind (m, -0.10..0.10). */
  padOffset: number;
}

/** Standing hip thrust: a roller pad across the front of the hips on arms from low front axles, tall handles ahead. */
export const standingHipThrustMachine = defineMachine<StandingHipThrustState>({
  id: "standing-hip-thrust",
  defaults: { thrustDeg: 0, padOffset: 0 },
  normalize: (s, spec) => {
    const p = spec.anchors.pivots!.lever;
    const r = spec.anchors.rails!.pad;
    return {
      thrustDeg: clamp(s.thrustDeg, deg(p.minAngleRad), deg(p.maxAngleRad)),
      padOffset: clamp(s.padOffset, r.minTravel, r.maxTravel),
    };
  },
  nodes: (s, spec) => ({ lever: rotX(rad(s.thrustDeg)), pad: slideAlong(spec.anchors.rails!.pad.dir, s.padOffset) }),
  contacts: (p) => ({
    [`${p}.pad`]: { pelvis: 0.03, abdomen: 0.03, thigh_L: 0.03, thigh_R: 0.03, hand_L: 0.02, hand_R: 0.02 },
    [`${p}.platform`]: FEET,
    [`${p}.grip_`]: HANDS,
  }),
  cameraHint: { view: "Side" },
});
