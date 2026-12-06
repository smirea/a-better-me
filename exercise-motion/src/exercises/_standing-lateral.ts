import { anchorPoint, SIDES, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { holdGrasp } from "../grasp";
import { deg } from "../math";
import { armStandingLateralRaiseMachine, armStandingLateralRaisePlateMachine } from "../machines";
import { checkFeetPlanted, plantBothFeet, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, within } from "../solver";
import { checkOnAxle, handleReach, holdOnAxle, hornLoads, leverAngles, stackLoads, type AnyMachine, type LeverRig } from "./_arm-lever";
import { checkWristsNeutral } from "./_arms";
import { spanOf } from "./_standing-cable";
import { checkControlledLowering } from "./_tempo";

/** The foot plate's height (m) that puts the 1.78 m lifter's shoulders on the 1.60 m axles. */
const PLATE_Y = 0.164;
/** "Slightly bent elbows", in degrees. */
const ELBOW = [8, 22] as const;
/** "Close to parallel with the ground": how far the upper arm may finish from level, in degrees. */
const LEVEL = 8;

export interface StandingLateralOptions {
  id: string;
  catalogId: string;
  name: string;
  loadKg: number;
  /** Plate-loaded: a horn on each arm. Pin-loaded: both arms lift one stack. */
  plate: boolean;
}

/** How far the upper arm is raised from hanging, in degrees: 90 is level with the floor. */
function armRaised(body: Body, frame: Frame, side: Side): number {
  const shoulder = frame.pos[body.index[`shoulder_${side}`]];
  const elbow = frame.pos[body.index[`elbow_${side}`]];
  return deg(Math.atan2(Math.hypot(elbow.x - shoulder.x, elbow.z - shoulder.z), shoulder.y - elbow.y));
}

const baseCues = {
  pivot: "Adjust the machine’s foot plate to a height that aligns the machine’s pivot points with the height of your shoulders once you are standing on the foot plate.",
  grip: "Firmly grasp the handles with slightly bent elbows as your palms are facing in toward each other.",
  raise: "Lift the handles by driving your elbows out and away from your sides until your upper arms are close to parallel with the ground.",
  still: "Maintain your preferred torso position throughout your set, as you subsequently move your shoulders without moving your lower body or torso.",
  lower: "Reverse the motion in a controlled manner by lowering your elbows in toward your sides to return the handles to the starting position.",
  feet: "Select your desired weight with the loading pin, and stand on the foot plate with the handles situated just in front of your thighs.",
};

/** The standing lateral raise machines (`arm-lateral-raise.ts`): facing the machine, shoulders on the axles. */
export function standingLateralExercise(o: StandingLateralOptions) {
  const factory = o.plate ? armStandingLateralRaisePlateMachine : armStandingLateralRaiseMachine;
  const machineId = o.plate ? "arm-standing-lateral-raise-plate" : "arm-standing-lateral-raise";
  const rig: LeverRig = { still: factory({ footPlateY: PLATE_Y }), pivot: { L: "arm_L", R: "arm_R" }, handle: { L: "handle_L", R: "handle_R" } };
  const cues = o.plate
    ? { ...baseCues, feet: "Add weight plates of your desired load to the machine, and stand on the foot plate with the handles situated just in front of your thighs." }
    : baseCues;
  return composeExercise({
  id: o.id,
  catalogId: o.catalogId,
  name: o.name,
  defaultLoadKg: o.loadKg,
  // One stack lifted by each arm on its own, or one horn per arm.
  loadUnit: o.plate ? "perSide" : "total",
  machines: (body) => {
    const angles = leverAngles(body, rig);
    return factory({
      footPlateY: PLATE_Y,
      drive: (frame) => {
        const a = angles(frame);
        return { raiseDegL: a.L, raiseDegR: a.R };
      },
    });
  },
  setup(body, ctx) {
    const machine = ctx.machine!;
    const plate = machine.surfaces!.foot_plate;
    const grasps = SIDES.map((side) => machine.grasp(side, `handle_${side}`));
    // The load falls back by lowering the arm.
    const load = o.plate
      ? hornLoads(rig, machine as AnyMachine, grasps, o.loadKg, "hang")
      : { loads: stackLoads(rig, machineId, grasps, handleReach(rig, "L"), -1, "hang"), props: undefined, propState: undefined };
    const checks: FormCheck[] = [
      checkOnAxle(body, rig, "shoulder", cues.pivot, 5),
      {
        id: "start-at-sides",
        label: "Starts with the handles in front of the thighs",
        cue: cues.feet,
        evaluate: ({ frames }) => {
          const raised = Math.max(...SIDES.map((s) => armRaised(body, frames[0], s)));
          return { pass: raised <= 22, measured: `upper arms ${raised.toFixed(0)}° from hanging at the start` };
        },
      },
      {
        id: "arms-level",
        label: "Upper arms raised close to level",
        cue: cues.raise,
        evaluate: ({ frames, sequence }) => {
          const top = Math.min(...SIDES.map((s) => armRaised(body, frames[sequence.phases[0].to], s)));
          return { pass: top >= 90 - LEVEL, measured: `upper arms ${top.toFixed(0)}° from hanging at the top` };
        },
      },
      {
        id: "elbows-slightly-bent",
        label: "Elbows slightly bent",
        cue: cues.grip,
        evaluate: (context) =>
          everyFrame(context, (_, a) => Math.max(0, ...SIDES.flatMap((s) => [ELBOW[0] - 3 - deg(a[`elbow_${s}.flex`]), deg(a[`elbow_${s}.flex`]) - ELBOW[1] - 5])), 0, "° outside a slight bend"),
      },
      {
        id: "palms-in",
        label: "Palms facing each other",
        cue: cues.grip,
        evaluate: (context) => everyFrame(context, (_, a) => Math.max(...SIDES.map((s) => Math.abs(deg(a[`forearm_${s}.pron`])))), 30, "° of forearm turn from neutral"),
      },
      checkWristsNeutral(cues.grip, SIDES),
      {
        id: "body-still",
        label: "Torso and legs stay still",
        cue: cues.still,
        evaluate: (context) => {
          const { lo, hi } = spanOf(context, (frame) => anchorPoint(body, frame, "sternum").z);
          return { pass: (hi - lo) * 100 <= 3, measured: `chest moves ${((hi - lo) * 100).toFixed(1)} cm fore and aft` };
        },
      },
      checkFeetPlanted(cues.feet, SIDES, plate.origin[1]),
      checkControlledLowering(cues.lower, "toEnd"),
    ];
    const hang = {
      ...POSTURE_HINTS.standing,
      "root.y": POSTURE_HINTS.standing["root.y"] + PLATE_Y,
      "root.z": -0.02,
      "root.pitch": 3,
      "hip.flex": 4,
      "knee.flex": 6,
      "clavicle.elev": 4,
      "shoulder.elev": 16,
      "shoulder.plane": 5,
      "shoulder.twist": 0,
      "elbow.flex": 15,
      "forearm.pron": 0,
      "lumbar.flex": 0,
      "thoracic.flex": 0,
      "neck.flex": 0,
    };
    return {
      hints: { start: hang, end: { ...hang, "clavicle.elev": 14, "shoulder.elev": 88 } },
      goals: [
        ...plantBothFeet(body, 0.15, plate.origin[2] - 0.12, 0.12, plate.origin[1], 140),
        ...holdOnAxle(body, rig, "shoulder", 0.02, 400),
        ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { weight: 400, align: 16 })),
        mirrored(body, 60),
        ...SIDES.flatMap((s) => [
          angleWithin(body, `elbow_${s}.flex`, ELBOW[0], ELBOW[1], 60),
          angleWithin(body, `knee_${s}.flex`, 3, 12, 40),
          angleWithin(body, `wrist_${s}.flex`, -10, 10, 40),
          angleWithin(body, `forearm_${s}.pron`, -20, 20, 40),
        ]),
        // Scapulohumeral rhythm: the collarbones rise as the arms near level.
        ({ angles: a, push }) => {
          for (const s of SIDES) push(30 * (a[`clavicle_${s}.elev`] - (a[`shoulder_${s}.elev`] * 0.15)));
        },
        within(({ frame }) => anchorPoint(body, frame, "sternum").z - frame.pos[body.index.pelvis].z, 0.0, 0.12, 40),
        lockAngle(body, "lumbar.flex", 0, 20),
        lockAngle(body, "thoracic.flex", 0, 20),
        lockAngle(body, "neck.flex", 0, 8),
      ],
      effort: true,
      steady: [(frame) => anchorPoint(body, frame, "sternum").z, (frame) => frame.pos[body.index.pelvis].y],
      keyGoals: {
        start: SIDES.map((s) => within(({ frame }) => armRaised(body, frame, s), 10, 18, 3)),
        end: SIDES.map((s) => within(({ frame }) => armRaised(body, frame, s), 90 - LEVEL + 2, 92, 3)),
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => anchorPoint(body, frame, "grip_L").y,
      ground: "heel_L",
      grasps,
      loads: load.loads,
      props: load.props,
      propState: load.propState,
      support: { kind: "standing" },
      required: SIDES.flatMap((side) =>
        (["heel", "ballIn"] as const).map((p) => ({ label: `${side === "L" ? "Left" : "Right"} ${p}`, anchor: `${p}_${side}`, part: `${machineId}.foot_plate` })),
      ),
      checks,
      tempo: { lower: 1.4, bottom: 0.3, raise: 1.8, top: 0.35 },
      phaseLabels: ["Raise", "Top", "Lower", "Bottom"],
      cameraHint: { view: "Back", azimuthDeg: -160, elevationDeg: 12 },
    };
  },
});
}
