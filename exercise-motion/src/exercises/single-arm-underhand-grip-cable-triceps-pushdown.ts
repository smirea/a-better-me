import { Vector3 } from "three";
import { anchorPoint } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { carryProp, graspProp } from "../grasp";
import { deg } from "../math";
import { cableAttachment, cableEyeAt, cableTether, propHandles, singleCableTowerMachine } from "../machines";
import { plantBothFeet, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, within } from "../solver";
import { checkControlledLowering, checkShouldersSet, holdShouldersSet, LIFT_FIRST } from "./_arms";
import { armFromTorso, checkLeanHeld, kneeBend, shinLean, legsAlike, pelvisTilt, spanOf } from "./_standing-cable";
import { torsoLean } from "./_dumbbells";
import { soleContacts } from "./_smith";
import { elbowBend } from "./_arm-lever";

const LOAD_KG = 12;
/** The pulley's outlet in front of the heels: one step back from the column. */
const PULLEY_Z = 0.6;
const HEEL_Z = -0.08;
const REST_CABLE = 0.3;
/** "Slightly lean forward by hinging at your hips", in degrees. */
const LEAN: [number, number] = [5, 20];
/** Upper arm "at your sides": how far forward or back of the torso's line it may sit, in degrees. */
const AT_SIDES: [number, number] = [-20, 20];
/** "Fairly straight" wrist, in degrees either way. */
const WRIST_STRAIGHT = 20;

const handle = cableAttachment("handle", "prop-d-handle");
const grasp = graspProp("R", "handle", propHandles("prop-d-handle").grip);

const checks: FormCheck[] = [
  checkControlledLowering("Reverse the motion by bending your elbow through your available range of motion to raise the handle in a controlled manner until you have returned to the starting position."),
  checkShouldersSet(["R"]),
  checkLeanHeld(
    "Take a step backward and slightly lean forward by hinging at your hips. Maintain this slight torso lean throughout your set.",
    LEAN[0],
    LEAN[1],
  ),
  {
    id: "arm-at-side",
    label: "Upper arm stays at the side",
    cue: "Pull your upper arm down and back until it is positioned at your sides with your elbow being close to fully bent. Maintain this upper arm position throughout your set.",
    evaluate: (context) => {
      const { lo, hi, range } = spanOf(context, (frame) => armFromTorso(context.body, frame, "R"));
      return {
        pass: lo >= AT_SIDES[0] && hi <= AT_SIDES[1] && range <= 12,
        measured: `upper arm sits ${lo.toFixed(0)}° to ${hi.toFixed(0)}° forward of the torso`,
      };
    },
  },
  {
    id: "start-bent",
    label: "Starts with the elbow nearly fully bent",
    cue: "Pull your upper arm down and back until it is positioned at your sides with your elbow being close to fully bent.",
    evaluate: ({ angles, top }) => {
      const elbow = deg(angles[top]["elbow_R.flex"]);
      return { pass: elbow >= 130, measured: `elbow bends ${elbow.toFixed(0)}° at the start` };
    },
  },
  {
    id: "elbow-straight",
    label: "Elbow straightens",
    cue: "Push the handle downward by extending your elbow until it is straightened.",
    evaluate: ({ angles, bottom }) => {
      const elbow = deg(angles[bottom]["elbow_R.flex"]);
      return { pass: elbow <= 10, measured: `elbow finishes ${elbow.toFixed(0)}° from straight` };
    },
  },
  {
    id: "handle-by-side",
    label: "Handle finishes by the side",
    cue: "At the end of this motion, the handle should be situated by your side.",
    evaluate: ({ body, frames, bottom }) => {
      const frame = frames[bottom];
      const hand = anchorPoint(body, frame, "grip_R");
      const hip = frame.pos[body.index.hip_R];
      const outer = anchorPoint(body, frame, "thighOuter_R");
      const ahead = hand.z - hip.z;
      const out = outer.x - hand.x;
      return {
        pass: ahead >= -0.05 && ahead <= 0.2 && out >= -0.12 && hand.y <= hip.y,
        measured: `handle finishes ${(ahead * 100).toFixed(0)} cm in front of the hip, ${(-out * 100).toFixed(0)} cm inside the outer thigh`,
      };
    },
  },
  {
    id: "underhand",
    label: "Underhand grip",
    cue: "Reach up with your closer hand to grasp the handle with an underhand grip such that your palm is facing back and toward you while keeping your wrist fairly straight.",
    evaluate: (context) => {
      const { hi } = spanOf(context, (_frame, i) => deg(context.angles[i]["forearm_R.pron"]));
      return { pass: hi <= -50, measured: `forearm turned at least ${(-hi).toFixed(0)}° toward underhand` };
    },
  },
  {
    id: "wrist-straight",
    label: "Wrist stays fairly straight",
    cue: "Keep your wrist in a fairly straight position throughout your set.",
    evaluate: (context) =>
      everyFrame(
        context,
        (_frame, angles) => Math.max(Math.abs(deg(angles["wrist_R.flex"])), Math.abs(deg(angles["wrist_R.dev"]))),
        WRIST_STRAIGHT,
        "° of wrist bend",
      ),
  },
];

const top = {
  ...POSTURE_HINTS.standing,
  "root.pitch": 12,
  "hip.flex": 14,
  "knee.flex": 8,
  "neck.flex": -4,
  "shoulder_L.elev": 10,
  "shoulder_L.plane": 20,
  "elbow_L.flex": 10,
  "shoulder_R.elev": 10,
  "shoulder_R.plane": 70,
  "shoulder_R.twist": 20,
  "elbow_R.flex": 125,
  "forearm_R.pron": -75,
  "wrist.flex": 0,
  "wrist.dev": 0,
};

export const spec = composeExercise({
  id: "single-arm-underhand-grip-cable-triceps-pushdown",
  catalogId: "1b15c6f170d880fa97f2f6bce5cfa350",
  name: "Single Arm Underhand Grip Cable Triceps Pushdown",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  laterality: "unilateral",
  machines: (body) =>
    singleCableTowerMachine({
      pulleyY: 5,
      // In front of the working shoulder.
      pos: [body.joints[body.index.shoulder_R].offset.x - 0.04, 0, PULLEY_Z + 0.31],
      restCable: REST_CABLE,
      handle: (_frame, _extras, propStates) => cableEyeAt(handle, propStates[0]),
    }),
  setup(body, ctx) {
    const machine = ctx.machine!;
    const pulley = machine.pulleys!.pulley.pos;
    const cable = cableTether("cable", machine as unknown as Parameters<typeof cableTether>[1], "pulley", handle, [handle]);
    return {
      hints: {
        start: top,
        end: { ...top, "shoulder_R.elev": 12, "shoulder_R.plane": 40, "shoulder_R.twist": 10, "elbow_R.flex": 4 },
      },
      goals: [
        ...plantBothFeet(body, 0.13, HEEL_Z, 0.1, 0, 140),
        within(({ frame }) => torsoLean(body, frame), 12, LEAN[1] - 3, 4),
        within(({ frame }) => armFromTorso(body, frame, "R"), 2, AT_SIDES[1] - 4, 4),
        angleWithin(body, "knee_L.flex", 2, 12, 60),
        angleWithin(body, "knee_R.flex", 2, 12, 60),
        angleWithin(body, "forearm_R.pron", -85, -60, 80),
        angleWithin(body, "wrist_R.flex", -WRIST_STRAIGHT + 5, WRIST_STRAIGHT - 5, 80),
        angleWithin(body, "wrist_R.dev", -WRIST_STRAIGHT + 5, WRIST_STRAIGHT - 5, 80),
        ...holdShouldersSet(body, ["R"]),
        // Elbow beside the ribs, not flared or pressed into them.
        within(({ frame }) => frame.pos[body.index.shoulder_R].x - frame.pos[body.index.elbow_R].x, -0.01, 0.05, 200),
        // The free arm hangs relaxed at the side.
        lockAngle(body, "shoulder_L.elev", 8, 40),
        lockAngle(body, "shoulder_L.plane", 40, 20),
        lockAngle(body, "shoulder_L.twist", 10, 20),
        lockAngle(body, "elbow_L.flex", 12, 40),
        lockAngle(body, "forearm_L.pron", 20, 20),
        lockAngle(body, "wrist_L.flex", 5, 20),
        lockAngle(body, "neck.twist", 0, 20),
        legsAlike(40),
        // The handle's loop sits in front of the forearm: the cable leaves it at an angle, not running up the arm.
        within(({ frame }) => {
          const grip = anchorPoint(body, frame, "grip_R");
          const elbow = frame.pos[body.index.elbow_R].clone().sub(grip);
          return deg(elbow.angleTo(new Vector3(pulley[0], pulley[1], pulley[2]).sub(grip)));
        }, 30, 180, 4),
        // The handle passes just in front of the thigh, never into it.
        within(({ frame }) => anchorPoint(body, frame, "grip_R").z - anchorPoint(body, frame, "thighFrontMid_R").z, 0.02, 1, 300),
        lockAngle(body, "lumbar.flex", 0, 60),
        lockAngle(body, "thoracic.flex", 0, 60),
        lockAngle(body, "lumbar.twist", 0, 60),
        lockAngle(body, "thoracic.twist", 0, 40),
        lockAngle(body, "lumbar.bend", 0, 60),
        lockAngle(body, "thoracic.bend", 0, 40),
        lockAngle(body, "neck.flex", -4, 8),
      ],
      effort: true,
      steady: [
        (frame) => torsoLean(body, frame),
        (frame) => pelvisTilt(body, frame),
        (frame) => kneeBend(body, frame),
        (frame) => shinLean(body, frame),
        (frame) => armFromTorso(body, frame, "R"),
      ],
      keyGoals: {
        start: [
          angleWithin(body, "elbow_R.flex", 135, 145, 60),
          within(({ frame }) => anchorPoint(body, frame, "grip_R").z - anchorPoint(body, frame, "sternum").z, 0.1, 0.25, 300),
          within(({ frame }) => anchorPoint(body, frame, "grip_R").y - anchorPoint(body, frame, "sternum").y, -0.12, 0.05, 300),
        ],
        end: [angleWithin(body, "elbow_R.flex", 0, 6, 150)],
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => -elbowBend(body, frame, "R"),
      tempo: LIFT_FIRST,
      phaseLabels: ["Push", "Lockout", "Return", "Stretch"],
      ground: "heel_L",
      props: [handle],
      propState: (frame) => [carryProp(body, frame, handle, [grasp], { toward: pulley })],
      grasps: [grasp],
      tethers: [cable.def],
      tetherState: (frame, extras, propStates) => [cable.state(frame, extras, propStates)],
      loads: [
        {
          anchor: "grip_R",
          share: 1,
          // The cable pulls the handle up and the hand pushes it down: a press, not a hang.
          grip: "press",
          pulley: [pulley[0], pulley[1], pulley[2]],
          rest: REST_CABLE,
        },
      ],
      support: { kind: "standing" },
      required: soleContacts(),
      checks,
      cameraHint: { view: "Angle", azimuthDeg: -60, elevationDeg: 12, zoom: 1.2 },
    };
  },
});
