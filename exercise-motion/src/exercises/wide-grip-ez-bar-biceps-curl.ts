import { anchorPoint, SIDES } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { carryProp, graspProp, holdGrasp, keepGraspSpan } from "../grasp";
import { loadedEzBar, propHandles } from "../machines";
import { checkJointWithinAt, plantBothFeet, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, balance, lockAngle, mirrored, within } from "../solver";
import { bothWithin, solesOnFloor, torsoLean, upperArmForward, upperArmOut } from "./_dumbbells";
import { checkControlledLowering, holdShouldersSet, LIFT_FIRST } from "./_arms";

const LOAD_KG = 25;

const cues = {
  grip: "Grasp the bar with approximately a wider than shoulder width grip and a semi-underhand grip (AKA semi-neutral grip) such that your palms are directed at an angle that is facing forward and inward.",
  curl: "Curl the bar upward by bending at your elbows while keeping your upper arms fixed at your sides (rather than allowing your upper arms to swing forward).",
  lower: "After your elbows have fully flexed, reverse the motion by lowering the bar in a controlled manner until your elbows have returned to an extended position.",
  upright: "While keeping your elbows extended, stand fully upright while gripping the bar.",
};

export const spec = composeExercise({
  id: "wide-grip-ez-bar-biceps-curl",
  catalogId: "1a15c6f170d880da9085c9c6ed1ec342",
  name: "Wide Grip EZ Bar Biceps Curl",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  setup(body, ctx) {
    const handles = propHandles("prop-ez-bar");
    const bar = loadedEzBar("bar", LOAD_KG);
    // The outer camber: hands wider than the shoulders, palms turned forward and in.
    const grasps = [graspProp("L", "bar", handles.outerAngled_L), graspProp("R", "bar", handles.outerAngled_R)];
    const hang = {
      ...POSTURE_HINTS.standing,
      "hip.abd": 5,
      "shoulder.elev": 16,
      "shoulder.plane": 20,
      "elbow.flex": 6,
      "forearm.pron": -60,
    };
    const checks: FormCheck[] = [
      ...SIDES.map((side) =>
        checkJointWithinAt(`straight-${side}`, `${side === "L" ? "Left" : "Right"} elbow straightens`, cues.lower, `elbow_${side}.flex`, "start", 0, 12),
      ),
      ...SIDES.map((side) =>
        checkJointWithinAt(`curled-${side}`, `${side === "L" ? "Left" : "Right"} elbow bends fully`, cues.lower, `elbow_${side}.flex`, "peak", 120, 150),
      ),
      {
        id: "arms-fixed",
        label: "Upper arms stay at the sides",
        cue: cues.curl,
        evaluate: (context) => everyFrame(context, (frame) => Math.max(...SIDES.map((s) => upperArmForward(body, frame, s))), 15, "° of upper arm swing forward"),
      },
      {
        id: "upright",
        label: "Stands upright",
        cue: cues.upright,
        evaluate: (context) => everyFrame(context, (frame) => Math.abs(torsoLean(body, frame)), 8, "° of torso lean"),
      },
      {
        id: "grip-width",
        label: "Hands wider than the shoulders",
        cue: cues.grip,
        evaluate: ({ frames }) => {
          const width = anchorPoint(body, frames[0], "grip_L").distanceTo(anchorPoint(body, frames[0], "grip_R"));
          return { pass: width >= 0.45, measured: `hands ${(width * 100).toFixed(0)} cm apart` };
        },
      },
      checkControlledLowering(cues.lower),
    ];
    return {
      hints: { start: hang, end: { ...hang, "shoulder.elev": 14, "shoulder.plane": 50, "elbow.flex": 136 } },
      goals: [
        ...plantBothFeet(body, 0.12, -0.04, 0.12, 0, 400),
        // The weight over the balls of the feet, so the calves hold steady as the bar swings out and back.
        balance(body, [{ anchor: "grip_L", kg: LOAD_KG / 2 }, { anchor: "grip_R", kg: LOAD_KG / 2 }], 0.06, 60),
        ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { style: "underhand", weight: 150, align: 16, wrist: 1 })),
        keepGraspSpan(body, grasps[0], grasps[1], bar.props[0], 80),
        // The shaft crosses in front of the thighs, not through them: the hands hang wider than the legs.
        within(({ frame }) => anchorPoint(body, frame, "grip_L").z - anchorPoint(body, frame, "thighFront_L").z, 0.03, 1, 200),
        mirrored(body, 80),
        ...SIDES.flatMap((side) => [
          // The bar's camber, not the lifter, sets how far each hand turns.
          angleWithin(body, `forearm_${side}.pron`, -90, -30, 20),
          angleWithin(body, `knee_${side}.flex`, 3, 10, 40),
          angleWithin(body, `wrist_${side}.flex`, -10, 10, 60),
          angleWithin(body, `wrist_${side}.dev`, -12, 8, 40),
        ]),
        ...holdShouldersSet(body, SIDES),
        bothWithin((frame, side) => upperArmForward(body, frame, side), 2, 8, 3),
        bothWithin((frame, side) => upperArmOut(body, frame, side), 6, 16, 3),
        within(({ frame }) => torsoLean(body, frame), -4, 4, 2),
        lockAngle(body, "lumbar.flex", 0, 20),
        lockAngle(body, "thoracic.flex", 0, 20),
        lockAngle(body, "neck.flex", 0, 8),
      ],
      effort: true,
      keyGoals: {
        start: SIDES.map((side) => angleWithin(body, `elbow_${side}.flex`, 3, 8, 60)),
        end: SIDES.map((side) => angleWithin(body, `elbow_${side}.flex`, 128, 145, 60)),
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => anchorPoint(body, frame, "grip_L").y,
      ground: "heel_L",
      props: bar.props,
      propState: (frame) => bar.states(carryProp(body, frame, bar.props[0], grasps)),
      grasps,
      loads: [{ anchor: "grip_L", with: "grip_R", share: 1, grip: "hang" as const }],
      support: { kind: "standing", bars: [["grip_L", "grip_R"]] },
      tempo: LIFT_FIRST,
      phaseLabels: ["Curl", "Top", "Lower", "Bottom"],
      required: solesOnFloor(),
      checks,
      cameraHint: { view: "Angle", azimuthDeg: -40, elevationDeg: 10, zoom: 1.15 },
    };
  },
});
