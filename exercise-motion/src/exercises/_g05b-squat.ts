import { Vector3 } from "three";
import { anchorPoint, SIDES, sideSign, type Body, type Frame, type PoseHints, type Side } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { carryProp, graspProp } from "../grasp";
import { deg } from "../math";
import { dumbbellProp, propHandles } from "../machines";
import { checkFlatBack, checkNeutralNeck, plantBothFeet, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, kneeOffFootLine, lockAngle, mirrored, within, type Goal } from "../solver";
import { dumbbellsOffTrunk, feetFlatCheck, solesOnFloor, upperArmOut } from "./_dumbbells";
import { hipKneeMomentRatio, hipShoulderLean, trunkLeanAtBottom } from "./_squat";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";
import { holdShouldersSet } from "./_arms";

/** Hip joint above the knee joint, in metres: zero is a thigh parallel to the floor. */
function thighAboveParallel(body: Body, frame: Frame, side: Side): number {
  return frame.pos[body.index[`hip_${side}`]].y - frame.pos[body.index[`knee_${side}`]].y;
}

const STANCE_X = 0.17;
const TOE_OUT = 0.36;
const HEEL_Z = -0.04;
/** "Let your torso naturally lean forward": the check's window, from squats.md for a load at the hands. */
const LEAN: [number, number] = [20, 45];
/**
 * Where the pose aims inside that window, with the hip just above parallel: a deeper or more bent-over bottom folds
 * the thighs into the belly past what its soft tissue gives.
 */
const LEAN_AIM: [number, number] = [22, 28];
const DEPTH_AIM: [number, number] = [0.028, 0.045];
/** The dossier's arms at the bottom: hands outside the knees, 8–15° out from plumb. */
const ARMS_OUT = 15;

const cues = {
  knees: "Strive to keep each knee aligned with the second toe (the toe next to your big toe) or the third toe of that side’s foot as you avoid letting your knees cave inward relative to your feet.",
  lean: "Let your torso naturally lean forward at your hips to maintain your balance, but keep your back flat and chest up",
  back: "Let your torso naturally lean forward at your hips to maintain your balance, but keep your back flat and chest up, as you avoid rounding your lower back or letting your chest cave down through upper back rounding.",
  neck: "keep your back flat and chest up",
  soles: "Keep the entire sole of each foot (including the heel, outer aspect of the midfoot, and inner aspect of the midfoot) firmly planted on the ground",
  top: "Reverse the movement by progressively standing up as you drive through the ground while extending (straightening) your knees and hips until you have returned to a fully upright position.",
  descent: "Initiate the descent by starting to sit your buttocks back. Progressively bend at your knees and hips to squat down in a controlled manner while keeping your knees aligned with your feet.",
  sides: "Continue holding the dumbbells by your sides throughout your set.",
};

const checks: FormCheck[] = [
  {
    id: "upright-top",
    label: "Returns to fully upright",
    cue: cues.top,
    evaluate: ({ angles, top }) => {
      const a = angles[top];
      const knee = Math.max(deg(a["knee_L.flex"]), deg(a["knee_R.flex"]));
      const hip = Math.max(deg(a["hip_L.flex"]), deg(a["hip_R.flex"]));
      return { pass: knee <= 10 && hip <= 12, measured: `knees ${knee.toFixed(0)}°, hips ${hip.toFixed(0)}° at the top` };
    },
  },
  {
    id: "parallel",
    label: "Thighs reach about parallel",
    cue: "People can often descend at least until their thighs are fairly close to being parallel to the ground",
    evaluate: ({ body, frames, bottom }) => {
      const above = Math.max(...SIDES.map((side) => thighAboveParallel(body, frames[bottom], side)));
      return { pass: above <= 0.05, measured: `hip finishes ${(above * 100).toFixed(1)} cm above the knee` };
    },
  },
  {
    id: "knees-over-toes",
    label: "Knees stay over the feet",
    cue: cues.knees,
    evaluate: (context) =>
      everyFrame(context, (frame) => Math.max(...SIDES.map((side) => Math.abs(kneeOffFootLine(context.body, frame, side)))) * 100, 4, " cm off the toe line"),
  },
  feetFlatCheck(cues.soles),
  trunkLeanAtBottom(cues.lean, LEAN[0], LEAN[1]),
  hipKneeMomentRatio(cues.descent, 0.8, 2),
  checkFlatBack(cues.back, 8),
  checkNeutralNeck(cues.neck),
  checkControlledLowering(cues.descent, "toStart"),
  {
    id: "elbows-straight",
    label: "Arms stay straight",
    cue: cues.sides,
    evaluate: (context) => everyFrame(context, (_, a) => Math.max(deg(a["elbow_L.flex"]), deg(a["elbow_R.flex"])), 10, "° of elbow bend"),
  },
  {
    id: "arms-by-sides",
    label: "Dumbbells stay by the sides",
    cue: cues.sides,
    evaluate: (context) => everyFrame(context, (frame) => Math.max(...SIDES.map((side) => Math.abs(upperArmOut(context.body, frame, side)))), ARMS_OUT, "° off plumb"),
  },
];

const grip = new Vector3();
const knee = new Vector3();
/**
 * Keeps each dumbbell outside its knee as the hands come down beside the legs: a hex head reaches 9 cm round its
 * handle, and a hand hanging plumb from the shoulder sits inside a knee that tracks out over the toes.
 */
function outsideKnees(body: Body, weight: number): Goal {
  return ({ frame, push }) => {
    for (const side of SIDES) {
      anchorPoint(body, frame, `grip_${side}`, grip);
      anchorPoint(body, frame, `kneeOuter_${side}`, knee);
      const hip = frame.pos[body.index[`hip_${side}`]];
      const beside = Math.min(1, Math.max(0, (hip.y - grip.y) / 0.15));
      push(weight * beside * Math.min(0, sideSign(side) * (grip.x - knee.x) - 0.1));
    }
  };
}

export const dumbbellSquat = () =>
  composeExercise({
    id: "dumbbell-squat",
    catalogId: "1a25c6f170d880708256e9a8bf6337bf",
    name: "Dumbbell Squat",
    defaultLoadKg: 20,
    loadUnit: "perSide",
    setup(body) {
      const handle = propHandles("prop-dumbbell").grip;
      const props = [dumbbellProp("dbL"), dumbbellProp("dbR")];
      const grasps = [graspProp("L", "dbL", handle), graspProp("R", "dbR", handle)];
      const tall: PoseHints = {
        ...POSTURE_HINTS.standing,
        "root.pitch": 2,
        "hip.flex": 2,
        "hip.abd": 8,
        "hip.rot": 12,
        "knee.flex": 3,
        "lumbar.flex": 0,
        "thoracic.flex": 0,
        "shoulder.elev": 8,
        "shoulder.plane": 30,
        "elbow.flex": 5,
        "forearm.pron": 0,
        "wrist.flex": 0,
      };
      const bottom: PoseHints = {
        ...tall,
        "root.y": 0.52,
        "root.z": -0.1,
        "root.pitch": 28,
        "hip.flex": 106,
        "hip.abd": 30,
        "hip.rot": 22,
        "knee.flex": 112,
        "ankle.dorsi": 27,
        "shoulder.elev": 26,
        "shoulder.plane": 70,
      };
      return {
        hints: { start: tall, end: bottom },
        goals: [
          ...plantBothFeet(body, STANCE_X, HEEL_Z, TOE_OUT, 0, 290),
          mirrored(body, 40),
          ...SIDES.flatMap((side) => [
            within(({ frame }) => kneeOffFootLine(body, frame, side), -0.025, 0.025, 300),
            angleWithin(body, `elbow_${side}.flex`, 3, 7, 80),
            angleWithin(body, `wrist_${side}.flex`, -10, 10, 20),
            angleWithin(body, `wrist_${side}.dev`, -10, 10, 20),
            angleWithin(body, `forearm_${side}.pron`, -15, 15, 40),
            angleWithin(body, `shoulder_${side}.twist`, -6, 6, 60),
            angleWithin(body, `ankle_${side}.dorsi`, -5, 29, 60),
            angleWithin(body, `ankle_${side}.inv`, -3, 3, 60),
            within(({ frame }) => Math.abs(upperArmOut(body, frame, side)), 0, ARMS_OUT - 2, 4),
          ]),
          outsideKnees(body, 300),
          ...holdShouldersSet(body, SIDES),
          dumbbellsOffTrunk(body, 300, ["thigh_L", "thigh_R", "shank_L", "shank_R"]),
          lockAngle(body, "lumbar.flex", 0, 60),
          lockAngle(body, "thoracic.flex", 0, 60),
          lockAngle(body, "neck.flex", 0, 8),
        ],
        effort: true,
        keyGoals: {
          start: SIDES.flatMap((side) => [angleWithin(body, `knee_${side}.flex`, 0, 6, 60), angleWithin(body, `hip_${side}.flex`, 0, 6, 60)]),
          end: [
            ...SIDES.map((side) => within(({ frame }) => thighAboveParallel(body, frame, side), DEPTH_AIM[0], DEPTH_AIM[1], 300)),
            within(({ frame }) => hipShoulderLean(body, frame), LEAN_AIM[0], LEAN_AIM[1], 30),
          ],
        },
        stiffness: { default: 0.3, root: 0.3 },
        tempo: hypertrophyTempo("toStart"),
        progress: (frame) => -frame.pos[body.index.hip_L].y,
        ground: "heel_L",
        props,
        propState: (frame) => props.map((prop) => carryProp(body, frame, prop, grasps)),
        grasps,
        loads: SIDES.map((side) => ({ anchor: `grip_${side}`, share: 1, grip: "hang" as const })),
        support: { kind: "standing" },
        required: solesOnFloor(),
        checks,
        cameraHint: { view: "Angle", azimuthDeg: -30, elevationDeg: 12 },
      };
    },
  });
