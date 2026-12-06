import { clamp, rad } from "../math";
import { defineMachine, FEET, HANDS, rotX, SEAT_PAD, slideY, specParam, THIGHS, type MachineSpec } from "./core";
import { legCalfPivotRange, legCalfRail } from "./leg-curl-calf-range";

export interface CalfMachineState {
  /** How far the lever has turned in the raising direction from bind (deg); 0 is the bottom of the stretch at the default pad height. */
  raiseDeg: number;
  /** The pad's height setting from its default (m), on the models whose pad slides on the lever. */
  padOffset: number;
}

/** The yoke rests on the traps and the tops of the deltoids, which the arm capsules stand in for. */
const SHOULDERS = { girdle: 0.03, neck: 0.02, chest: 0.02, upperarm_L: 0.04, upperarm_R: 0.04 };
const HIPS = { pelvis: 0.03, abdomen: 0.02 };

const FOREARMS = { forearm_L: 0.03, forearm_R: 0.03, hand_L: 0.02, hand_R: 0.02 };

/**
 * One calf model. `sign` is how the lever turns about world X when the load rises: the pin models' levers and the
 * plate models' levers sit on opposite sides of the lifter, so a raise is positive on some and negative on others.
 * `padNode` is the pad that slides on the lever for the height setting, on the models that have one.
 */
function calfDefinition(id: string, sign: 1 | -1, padNode: string | null, pads: Record<string, Record<string, number>>) {
  return defineMachine<CalfMachineState>({
    id,
    defaults: { raiseDeg: 0, padOffset: 0 },
    normalize: (s, spec) => {
      const [lo, hi] = legCalfPivotRange(spec, "lever", sign);
      return { raiseDeg: clamp(s.raiseDeg, lo, hi), padOffset: padNode ? legCalfRail(spec, padNode, s.padOffset).t : 0 };
    },
    nodes: (s, spec: MachineSpec) => ({
      lever: rotX(sign * rad(s.raiseDeg)),
      ...(padNode ? { [padNode]: slideY(s.padOffset) } : {}),
      ...(spec.nodes.stack
        ? { stack: slideY(clamp(specParam(spec, "stackPerRad") * rad(Math.max(0, s.raiseDeg)), 0, specParam(spec, "stackTravel"))) }
        : {}),
    }),
    contacts: (p) => ({
      [`${p}.block`]: FEET,
      [`${p}.grip_`]: HANDS,
      ...Object.fromEntries(Object.entries(pads).map(([part, allow]) => [`${p}.${part}`, allow])),
    }),
    cameraHint: { view: "Side" },
  });
}

const YOKE = { yoke_pad_: SHOULDERS };
const DONKEY = { hip_pad: HIPS, forearm_pad: FOREARMS };
const SEATED = { seat_pad: SEAT_PAD, thigh_pad: THIGHS };

/** Pin-loaded standing calf raise: yoke on a lever whose axle is on the front column, stack ahead of the lifter. */
export const standingCalfMachine = calfDefinition("standing-calf", 1, "yoke", YOKE);
/** Plate-loaded standing calf raise: yoke on side arms from an axle behind the lifter, plate horns ahead of his face. */
export const standingCalfPlateMachine = calfDefinition("standing-calf-plate", -1, null, YOKE);
/** Pin-loaded donkey calf raise: forearm pad ahead, hip pad on a lever from the stack tower behind. */
export const donkeyCalfMachine = calfDefinition("donkey-calf", -1, "hip_pad", DONKEY);
/** Plate-loaded donkey calf raise: hip pad on a lever from an axle beside the forearm pad, plate horn behind the hips. */
export const donkeyCalfPlateMachine = calfDefinition("donkey-calf-plate", 1, null, DONKEY);
/** Pin-loaded seated calf raise: thigh roller on a lever whose axle is beside the hips; stack behind on the right. */
export const seatedCalfMachine = calfDefinition("seated-calf", -1, "thigh_pad", SEATED);
/** Plate-loaded seated calf raise: the same lever with a plate horn at its front end. */
export const seatedCalfPlateMachine = calfDefinition("seated-calf-plate", -1, "thigh_pad", SEATED);
