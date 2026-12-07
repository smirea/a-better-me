import { anchorPoint, SIDES, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { deg } from "../math";
import { checkFlatBack, checkNeutralNeck, plantBothFeet, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, kneeOffFootLine, lockAngle, mirrored, within } from "../solver";
import { hipKneeMomentRatio, hipShoulderLean } from "./_squat";

/**
 * The weight-vest squat (`weight-vest-squat.ts`) without the vest: the two catalog entries give the same stance, arms,
 * depth and cues. The photos clasp the hands at the chest; the catalog asks for the arms held out level, which wins.
 */
const STANCE_X = 0.2;
const HEEL_Z = -0.04;

/** Hip joint above the knee joint, in metres. Zero is a thigh parallel to the floor; negative is below parallel. */
function thighAboveParallel(body: Body, frame: Frame, side: Side): number {
  return frame.pos[body.index[`hip_${side}`]].y - frame.pos[body.index[`knee_${side}`]].y;
}

/** How far the upper arm points below horizontal, in degrees. */
function armBelowLevel(body: Body, frame: Frame, side: Side): number {
  const shoulder = frame.pos[body.index[`shoulder_${side}`]];
  const elbow = frame.pos[body.index[`elbow_${side}`]];
  return deg(Math.atan2(shoulder.y - elbow.y, Math.hypot(elbow.x - shoulder.x, elbow.z - shoulder.z)));
}

const checks: FormCheck[] = [
  {
    id: "upright-top",
    label: "Returns to fully upright",
    cue: "extending (straightening) your knees and hips until you have returned to a fully upright position.",
    evaluate: ({ angles, top }) => {
      const a = angles[top];
      const knee = Math.max(deg(a["knee_L.flex"]), deg(a["knee_R.flex"]));
      const hip = Math.max(deg(a["hip_L.flex"]), deg(a["hip_R.flex"]));
      return { pass: knee <= 12 && hip <= 15, measured: `knees ${knee.toFixed(0)}°, hips ${hip.toFixed(0)}° at the top` };
    },
  },
  {
    id: "parallel",
    label: "Thighs reach about parallel",
    cue: "People can often descend at least until their thighs are fairly close to being parallel to the ground",
    evaluate: ({ body, frames, bottom }) => {
      const above = Math.max(...SIDES.map((side) => thighAboveParallel(body, frames[bottom], side)));
      return { pass: above <= 0.06, measured: `hip finishes ${(above * 100).toFixed(1)} cm above the knee` };
    },
  },
  {
    id: "arms-level",
    label: "Arms held out level",
    cue: "Raise your arms out in front of you until they are approximately parallel to the ground.",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) => Math.max(...SIDES.map((side) => Math.abs(armBelowLevel(context.body, frame, side)))),
        15,
        "° off level",
      ),
  },
  {
    id: "knees-over-toes",
    label: "Knees stay over the feet",
    cue: "Strive to keep each knee aligned with the second toe (the toe next to your big toe) or the third toe of that side’s foot as you avoid letting your knees cave inward relative to your feet.",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) => Math.max(...SIDES.map((side) => Math.abs(kneeOffFootLine(context.body, frame, side)))) * 100,
        4,
        " cm off the toe line",
      ),
  },
  {
    id: "soles-planted",
    label: "Soles stay planted",
    cue: "Keep the entire sole of each foot (including the heel, outer aspect of the midfoot, and inner aspect of the midfoot) firmly planted on the ground",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) => {
          let worst = 0;
          for (const side of SIDES) {
            for (const part of ["heel", "ballIn", "ballOut", "toe"]) {
              worst = Math.max(worst, Math.abs(anchorPoint(context.body, frame, `${part}_${side}`).y));
            }
          }
          return worst * 1000;
        },
        12,
        " mm off the floor",
      ),
  },
];

export const spec = composeExercise({
  id: "bodyweight-squat",
  catalogId: "1a25c6f170d880728a49e54a8d583742",
  name: "Bodyweight Squat",
  defaultLoadKg: 0,
  loadUnit: "total",
  setup(body) {
    const arms = {
      "clavicle.prot": 6,
      "clavicle.elev": 6,
      "shoulder.elev": 88,
      "shoulder.plane": 88,
      "shoulder.twist": 0,
      "elbow.flex": 6,
      "forearm.pron": 80,
      "wrist.flex": 0,
    };
    const tall = {
      ...POSTURE_HINTS.standing,
      "root.pitch": 4,
      "hip.flex": 4,
      "hip.abd": 12,
      "hip.rot": 10,
      "knee.flex": 4,
      "lumbar.flex": -4,
      "thoracic.flex": -4,
      ...arms,
    };
    return {
      hints: {
        start: tall,
        end: {
          ...tall,
          "root.y": 0.5,
          "root.z": -0.1,
          "root.pitch": 34,
          "hip.flex": 112,
          "hip.abd": 22,
          "hip.rot": 18,
          "knee.flex": 120,
          "ankle.dorsi": 30,
          "shoulder.elev": 62,
        },
      },
      goals: [
        ...plantBothFeet(body, STANCE_X, HEEL_Z, 0.45, 0, 140),
        mirrored(body, 40),
        ...SIDES.flatMap((side) => [
          within(({ frame }) => kneeOffFootLine(body, frame, side), -0.025, 0.025, 300),
          within(({ frame }) => armBelowLevel(body, frame, side), -10, 10, 20),
          lockAngle(body, `elbow_${side}.flex`, 6, 20),
          lockAngle(body, `forearm_${side}.pron`, 80, 6),
          lockAngle(body, `wrist_${side}.flex`, 0, 6),
        ]),
        angleWithin(body, "clavicle_L.elev", -4, 14, 30),
        angleWithin(body, "clavicle_R.elev", -4, 14, 30),
        angleWithin(body, "clavicle_L.prot", 0, 12, 40),
        angleWithin(body, "clavicle_R.prot", 0, 12, 40),
        lockAngle(body, "lumbar.flex", -4, 60),
        lockAngle(body, "thoracic.flex", -4, 60),
        lockAngle(body, "neck.flex", 0, 8),
      ],
      effort: true,
      keyGoals: {
        start: [lockAngle(body, "knee_L.flex", 4, 60), lockAngle(body, "knee_R.flex", 4, 60), lockAngle(body, "hip_L.flex", 4, 30), lockAngle(body, "hip_R.flex", 4, 30)],
        end: [
          ...SIDES.map((side) => within(({ frame }) => thighAboveParallel(body, frame, side), -0.02, 0.04, 300)),
          within(({ frame }) => hipShoulderLean(body, frame), 20, 45, 30),
        ],
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => -frame.pos[body.index.hip_L].y,
      ground: "heel_L",
      // Added weight would be held at the chest; the catalog logs none.
      loads: [{ anchor: "chestFront", share: 1, grip: "rest" }],
      support: { kind: "standing" },
      required: SIDES.flatMap((side) =>
        (["heel", "ballIn", "ballOut", "toe"] as const).map((part) => ({
          label: `${side === "L" ? "Left" : "Right"} ${part}`,
          anchor: `${part}_${side}`,
          surfaceY: 0,
        })),
      ),
      checks: [
        ...checks,
        hipKneeMomentRatio("Initiate the descent by starting to sit your buttocks back.", 0.6, 1.7),
        checkNeutralNeck("keep your back flat and chest up"),
        checkFlatBack("Let your torso naturally lean forward at your hips to maintain your balance, but keep your back flat and chest up, as you avoid rounding your lower back or letting your chest cave down through upper back rounding.", 8),
      ],
      cameraHint: { view: "Angle", azimuthDeg: 35, elevationDeg: 12 },
    };
  },
});
