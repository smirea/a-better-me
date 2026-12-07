import { clamp, deg, rad } from "../math";
import { BACK_PAD, defineMachine, FEET, HANDS, machineSpec, type MachineSpec, type NodeStates, rotX, slideY, specParam } from "./core";
import { SHOULDER_PADS } from "./leg-squat-contacts";

export interface LeverSquatState {
  /** How far the pads have risen from the arm's bottom stop (deg); the spec's `lockoutDeg` is the canonical lockout. */
  liftDeg: number;
  /** Footplate angle toes-up from level (deg), where the plate tilts. */
  footplateDeg: number;
}

/**
 * Back-pad squats whose pads ride one arm about world X. `sign` is +1 where positive X rotation raises the pads (an axle
 * in front of the lifter) and -1 where negative rotation does (an axle behind him). A pin-loaded arm lifts its stack
 * `camRadius` metres per radian.
 */
function leverSquat(id: string, node: string, sign: 1 | -1) {
  const range = (spec: MachineSpec): [number, number] => {
    const p = spec.anchors.pivots![node];
    return sign > 0 ? [deg(p.minAngleRad), deg(p.maxAngleRad)] : [-deg(p.maxAngleRad), -deg(p.minAngleRad)];
  };
  const plateRange = (spec: MachineSpec): [number, number] => {
    const base = specParam(spec, "footplateDeg");
    const p = spec.anchors.pivots?.footplate;
    return p ? [base + deg(p.minAngleRad), base + deg(p.maxAngleRad)] : [base, base];
  };
  return defineMachine<LeverSquatState>({
    id,
    defaults: { liftDeg: 0, footplateDeg: specParam(machineSpec(id), "footplateDeg") },
    // The arm sits on its bottom stop at bind.
    rest: { liftDeg: 0 },
    normalize: (s, spec) => {
      const [lo, hi] = range(spec);
      const [plo, phi] = plateRange(spec);
      return { liftDeg: clamp(s.liftDeg, lo, hi), footplateDeg: clamp(s.footplateDeg, plo, phi) };
    },
    nodes: (s, spec) => {
      const nodes: NodeStates = { [node]: rotX(sign * rad(s.liftDeg)) };
      if (spec.anchors.pivots?.footplate) {
        const tilt = s.footplateDeg - specParam(spec, "footplateDeg");
        // Only a non-default plate gets a node state: under `drive` every listed node becomes a moving prop.
        if (Math.abs(tilt) > 1e-9) nodes.footplate = rotX(-rad(tilt));
      }
      if (spec.nodes.stack) {
        nodes.stack = slideY(clamp(specParam(spec, "camRadius") * rad(s.liftDeg), 0, specParam(spec, "stackTravel")));
      }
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
}

/** Pendulum squat: the arm hangs back from an axle high in front, so the pads swing down and forward. */
export const pendulumSquatMachine = leverSquat("pendulum-squat", "arm", 1);
/** Plate-loaded V-squat: the pads ride a lever running back to an axle high behind the lifter. */
export const vSquatMachine = leverSquat("pendulum-squat-v-squat", "lever", -1);
/** Selectorized squat: the pads ride an arm pivoting at the top of the stack tower behind the lifter. */
export const pinLoadedSquatMachine = leverSquat("pendulum-squat-pin-loaded", "arm", -1);
