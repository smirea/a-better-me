import { Vector3 } from "three";
import { anchorPoint, SIDES, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { carryProp, graspProp, gripCenter, keepGraspSpan, type Grasp } from "../grasp";
import { deg } from "../math";
import { propHandles } from "../machines";
import { machineSpec } from "../machines/core";
import { canonicalProp, plateGlbId, plateRimContacts } from "../machines/existing-equipment-props";
import { plantBothFeet, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, within } from "../solver";
import { bothWithin, solesOnFloor, torsoLean } from "./_dumbbells";
import { checkControlledLowering } from "./_tempo";

const LOAD_KG = 10;
const STANCE_X = 0.15;
/** "Approximately parallel to the ground": how far the arms may finish from level, in degrees. */
const LEVEL = 8;

/** How far the arm, shoulder to wrist, is raised from hanging, in degrees: 90 is level with the floor. */
function armRaised(body: Body, frame: Frame, side: Side): number {
  const shoulder = frame.pos[body.index[`shoulder_${side}`]];
  const wrist = frame.pos[body.index[`wrist_${side}`]];
  return deg(Math.atan2(Math.hypot(wrist.x - shoulder.x, wrist.z - shoulder.z), shoulder.y - wrist.y));
}

/** How far forward of hanging the arm points, seen from the side, in degrees. */
function armForward(body: Body, frame: Frame, side: Side): number {
  const shoulder = frame.pos[body.index[`shoulder_${side}`]];
  const wrist = frame.pos[body.index[`wrist_${side}`]];
  return deg(Math.atan2(wrist.z - shoulder.z, shoulder.y - wrist.y));
}

/**
 * How upright the thumbs point together, 1 straight up. `carryProp` takes the plate's roll from the thumbs when the
 * palms face each other; left free, they swung forward partway up and laid the plate flat. Their sum seen from the
 * side, where mirrored thumbs' outward tilts cancel; once they turn in toward each other that sum shrinks to nothing
 * and its direction flips with the smallest move, which froze the path solve, so it is never scaled up from under 1.
 */
function thumbsUp(body: Body, frame: Frame): number {
  const sum = new Vector3();
  for (const side of SIDES) sum.add(new Vector3(0, 0, 1).applyQuaternion(frame.rot[body.index[`wrist_${side}`]]));
  return sum.y / Math.max(Math.hypot(sum.y, sum.z), 1);
}

const plate = canonicalProp("plate", plateGlbId(LOAD_KG));
const rims = propHandles(plateGlbId(LOAD_KG));
const grasps: Grasp[] = [graspProp("L", "plate", rims.rim_L), graspProp("R", "plate", rims.rim_R)];
const THICKNESS = machineSpec(plateGlbId(LOAD_KG)).params.thickness as number;

/** How far the plate's back face stands in front of the thighs, in metres: it hangs between the hands. */
function plateOffThighs(body: Body, frame: Frame): number {
  const centre = gripCenter(body, frame, "L", grasps[0].grip, rims.rim_L.radius).add(gripCenter(body, frame, "R", grasps[1].grip, rims.rim_R.radius)).multiplyScalar(0.5);
  const thighs = Math.max(...SIDES.map((side) => anchorPoint(body, frame, `thighFront_${side}`).z));
  return centre.z - THICKNESS / 2 - thighs;
}

const checks: FormCheck[] = [
  {
    id: "straight-elbows",
    label: "Elbows stay straight",
    cue: "Keep your elbows straight throughout the set.",
    evaluate: (context) =>
      everyFrame(context, (_frame, a) => Math.max(...SIDES.map((side) => deg(a[`elbow_${side}.flex`]))), 12, "° of elbow bend"),
  },
  {
    id: "arms-level",
    label: "Arms reach level",
    cue: "Raise the plate out in front of you until your arms are approximately parallel to the ground.",
    evaluate: ({ body, frames, bottom }) => {
      const raised = SIDES.map((side) => armRaised(body, frames[bottom], side));
      const off = Math.max(...raised.map((r) => Math.abs(90 - r)));
      return { pass: off <= LEVEL, measured: `arms ${raised.map((r) => r.toFixed(0)).join("° and ")}° from hanging at the top` };
    },
  },
  {
    id: "in-front-of-legs",
    label: "Starts in front of the legs",
    cue: "With straight elbows and wrists, firmly hold the plate directly in front of your legs while standing upright.",
    evaluate: ({ body, frames, top }) => {
      const raised = Math.max(...SIDES.map((side) => armRaised(body, frames[top], side)));
      return { pass: raised <= 30, measured: `arms ${raised.toFixed(0)}° from hanging at the start` };
    },
  },
  {
    id: "upright",
    label: "Stands upright",
    cue: "With straight elbows and wrists, firmly hold the plate directly in front of your legs while standing upright.",
    evaluate: (context) => everyFrame(context, (frame) => Math.abs(torsoLean(context.body, frame)), 6, "° of torso lean"),
  },
  {
    id: "torso-still",
    label: "Torso stays still",
    cue: "All the movement should occur from shoulder motion while you keep your legs and torso stationary throughout the exercise.",
    evaluate: (context) => {
      const leans = context.frames.map((frame) => torsoLean(context.body, frame));
      const range = Math.max(...leans) - Math.min(...leans);
      return { pass: range <= 4, measured: `torso lean moves ${range.toFixed(1)}° over the rep` };
    },
  },
];

export const spec = composeExercise({
  id: "plate-front-raise",
  catalogId: "2955c6f170d88026baf6d53c5bd19bc3",
  name: "Plate Front Raise",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  setup(body) {
    const hang = {
      ...POSTURE_HINTS.standing,
      "knee.flex": 4,
      "shoulder.elev": 22,
      "shoulder.plane": 80,
      "shoulder.twist": 10,
      "elbow.flex": 4,
      "forearm.pron": 0,
      "lumbar.flex": 0,
      "thoracic.flex": 0,
      "neck.flex": 0,
    };
    return {
      hints: {
        start: hang,
        end: { ...hang, "shoulder.elev": 90, "shoulder.plane": 82 },
      },
      goals: [
        ...plantBothFeet(body, STANCE_X, -0.04, 0.12, 0, 140),
        mirrored(body, 300),
        keepGraspSpan(body, grasps[0], grasps[1], plate, 300),
        within(({ frame }) => plateOffThighs(body, frame), 0.01, 1, 300),
        // The hands' shafts run square to the forearms, so at the start, arms 20-28° forward, the thumbs tip that far
        // off vertical; asking more leaned the lifter back off the heels.
        within(({ frame }) => thumbsUp(body, frame), 0.8, 1, 200),
        ...SIDES.flatMap((side) => [
          angleWithin(body, `elbow_${side}.flex`, 4, 10, 60),
          angleWithin(body, `knee_${side}.flex`, 0, 8, 40),
          angleWithin(body, `wrist_${side}.flex`, -8, 8, 60),
          angleWithin(body, `wrist_${side}.dev`, -10, 10, 60),
        ]),
        // Left to balance the plate alone, the lifter arched back 15°, hips forward, through the whole set.
        within(({ frame }) => torsoLean(body, frame), -4, 3, 60),
        ...SIDES.map((side) => angleWithin(body, `hip_${side}.flex`, -4, 6, 40)),
        lockAngle(body, "lumbar.flex", 0, 20),
        lockAngle(body, "thoracic.flex", 0, 20),
        lockAngle(body, "neck.flex", 0, 8),
      ],
      effort: true,
      steady: [(frame) => torsoLean(body, frame)],
      keyGoals: {
        // Hanging straighter, the disc tips back under the hands into the thighs below the point plateOffThighs reads.
        start: [bothWithin((frame, side) => armForward(body, frame, side), 20, 28, 30)],
        end: [bothWithin((frame, side) => armRaised(body, frame, side), 90 - LEVEL + 2, 94, 3)],
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => frame.pos[body.index.wrist_L].y,
      ground: "heel_L",
      props: [plate],
      propState: (frame) => [carryProp(body, frame, plate, grasps)],
      grasps,
      contacts: plateRimContacts(plate),
      loads: [{ anchor: "grip_L", with: "grip_R", share: 1, grip: "hang" }],
      support: { kind: "standing", bars: [["grip_L", "grip_R"]] },
      tempo: { lower: 1.6, bottom: 0.3, raise: 1.6, top: 0.3 },
      phaseLabels: ["Raise", "Top", "Lower", "Bottom"],
      required: solesOnFloor(),
      checks: [
        ...checks,
        checkControlledLowering("Reverse the motion by lowering the plate in a controlled manner until it is directly in front of your legs.", "toEnd"),
      ],
      cameraHint: { view: "Angle", azimuthDeg: -45, elevationDeg: 10 },
    };
  },
});
