import { Vector3 } from "three";
import { anchorPoint, SIDES, type Body, type Frame } from "../body";
import { everyFrame } from "../checks";
import { footContact, type FormCheck } from "../exercise";
import { holdGrasp } from "../grasp";
import { leverAngle } from "../lever-force";
import { leverageSquatMachine } from "../machines";
import { machineSpec } from "../machines/core";
import { deg, type Vec3 } from "../math";
import { checkFlatBack, checkJointWithinAt, checkNeutralNeck, plantBothFeetOnPlate, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { kneeOffFootLine, lockAngle, mirrored } from "../solver";
import { restOnMovingPad, turnAbout } from "./_leg-machines";

const KG = 80;
const STANCE_X = 0.17;
const TOE_OUT = 0.25;
/** Heels this far up the platform from its rear edge: the middle of the feet under the yoke's path. */
const HEEL_ALONG = 0.23;

const anchors = machineSpec("leverage-squat").anchors;
const vec3 = (a: number[]): Vec3 => [a[0], a[1], a[2]];
const pivot = anchors.pivots!.lever;
const axle = vec3(pivot.origin);
const yoke = vec3(anchors.points!.yoke.pos);

/**
 * The lever's turn off its stopper, read from where the shoulders are: the yoke rides on them, so the lever follows
 * the trunk through the whole rep instead of being interpolated on its own and drifting off the lifter.
 */
function shoulderTurn(body: Body): (frame: Frame) => number {
  const mid = new Vector3();
  const other = new Vector3();
  return (frame) => {
    anchorPoint(body, frame, "shoulderTop_L", mid).add(anchorPoint(body, frame, "shoulderTop_R", other)).multiplyScalar(0.5);
    return leverAngle(axle, vec3(pivot.axis), yoke, [mid.x, mid.y, mid.z]);
  };
}

let turn: (frame: Frame) => number = () => 0;
const machine = leverageSquatMachine({ drive: (frame) => ({ liftDeg: deg(turn(frame)) }) });

const checks = (body: Body): FormCheck[] => [
  ...SIDES.flatMap((side) => [
    checkJointWithinAt(
      `depth-${side}`,
      `${side === "L" ? "Left" : "Right"} knee bends past 90°`,
      "People can commonly descend until their knees are bent by at least 90 degrees.",
      `knee_${side}.flex`,
      "peak",
      90,
      130,
    ),
    checkJointWithinAt(
      `lockout-${side}`,
      `${side === "L" ? "Left" : "Right"} knee straight or just bent at the top`,
      "Based on your preference, you can finish with your knees fully straightened or ever so slightly bent.",
      `knee_${side}.flex`,
      "start",
      0,
      15,
    ),
  ]),
  {
    id: "knees-track-toes",
    label: "Knees track over the toes",
    cue: "Strive to keep each knee aligned with the second toe (the toe next to your big toe) or the third toe of that side’s foot as you avoid letting your knees cave inward relative to your feet.",
    evaluate: (context) =>
      everyFrame(context, (frame) => Math.max(...SIDES.map((s) => Math.abs(kneeOffFootLine(body, frame, s)))) * 100, 4, " cm off the foot line"),
  },
  checkFlatBack("Simultaneously bend at your hips and knees to squat down in a controlled manner while keeping your chest up and lower back flat."),
  checkNeutralNeck("Continue keeping your feet fully on the footplate, knees aligned over your feet, chest up, and lower back flat."),
];

const ARMS = { "clavicle.elev": 4, "clavicle.prot": 0, "shoulder.elev": 45, "shoulder.plane": 70, "shoulder.twist": 0, "elbow.flex": 110, "forearm.pron": 0 };

export const spec = composeExercise({
  id: "leverage-machine-squat",
  catalogId: "2fe5c6f170d8809c9102d308364d3f41",
  name: "Leverage Machine Squat",
  defaultLoadKg: KG,
  loadUnit: "total",
  machines: machine,
  setup(body, ctx) {
    turn = shoulderTurn(body);
    const plate = machine.footplates!.footplate.surface;
    const surfaces = machine.surfaces!;
    const grasps = [machine.grasp("L", "handle_L"), machine.grasp("R", "handle_R")];
    const motion = turnAbout(pivot.origin, turn);
    const stand = { ...POSTURE_HINTS.standing, ...ARMS, "hip.abd": 10, "hip.rot": 12 };
    return {
      hints: {
        start: { ...stand, "root.y": 1.04, "root.z": -0.04, "root.pitch": 4, "hip.flex": 6, "knee.flex": 6, "ankle.dorsi": 2 },
        end: { ...stand, "root.y": 0.6, "root.z": -0.3, "root.pitch": 35, "hip.flex": 105, "knee.flex": 110, "ankle.dorsi": 25 },
      },
      extras: 0,
      extraStart: [],
      goals: [
        restOnMovingPad(body, "shoulderTop_L", surfaces.shoulder_L, motion, 40, 0.01),
        restOnMovingPad(body, "shoulderTop_R", surfaces.shoulder_R, motion, 40, 0.01),
        ...plantBothFeetOnPlate(body, plate, STANCE_X, HEEL_ALONG, TOE_OUT, 40),
        ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live)),
        mirrored(body, 6),
        lockAngle(body, "lumbar.flex", -4, 16),
        lockAngle(body, "thoracic.flex", -4, 14),
        lockAngle(body, "neck.flex", 0, 6),
      ],
      keyGoals: {
        start: [lockAngle(body, "knee_L.flex", 5, 40), lockAngle(body, "hip_L.flex", 8, 30)],
        end: [lockAngle(body, "knee_L.flex", 110, 30)],
      },
      stiffness: { default: 1, lumbar: 10, thoracic: 10, neck: 4, clavicle: 12 },
      progress: (frame) => anchorPoint(body, frame, "sacrum").y,
      ground: "heel_L",
      grasps,
      loads: [],
      support: {
        kind: "supported",
        passive: ["lumbar", "thoracic", "neck"],
        // The yoke presses the shoulders down with the lever's load.
        contacts: [{ kind: "rest", anchors: ["shoulderTop_L", "shoulderTop_R"], normal: [0, -1, 0], share: 1 }, ...SIDES.map((side) => footContact(side))],
      },
      required: [
        { label: "Left shoulder pad", anchor: "shoulderTop_L", part: "leverage-squat.shoulder_pad_L" },
        { label: "Right shoulder pad", anchor: "shoulderTop_R", part: "leverage-squat.shoulder_pad_R" },
        { label: "Left heel", anchor: "heel_L", part: "leverage-squat.platform" },
        { label: "Right heel", anchor: "heel_R", part: "leverage-squat.platform" },
        { label: "Left forefoot", anchor: "ballIn_L", part: "leverage-squat.platform" },
        { label: "Right forefoot", anchor: "ballIn_R", part: "leverage-squat.platform" },
      ],
      checks: checks(body),
      cameraHint: { view: "Side", elevationDeg: 10, zoom: 0.9 },
    };
  },
});
