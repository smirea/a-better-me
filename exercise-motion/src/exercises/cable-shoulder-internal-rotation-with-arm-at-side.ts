import { Vector3 } from "three";
import { anchorPoint, SIDES, type Body, type Frame } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { carryProp, graspProp, holdGrasp } from "../grasp";
import { deg, rad } from "../math";
import { cableAttachment, cableEye, cableEyeAt, cableTether, propHandles, singleCableTowerMachine } from "../machines";
import { plantBothFeet, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { kneeBend, legsAlike, shinLean } from "./_standing-cable";
import { angleWithin, lockAngle, within, type Goal } from "../solver";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

const LOAD_KG = 7.5;
/**
 * The station sits this many degrees round from where the chest faces, on the right, the working side. The
 * instructions say near 135°, but the rep ends with the forearm across the abdomen, and from there a cable that
 * reaches behind the lifter runs back along the forearm and through the elbow. The cable, and the D-handle's frame
 * round the wrist, clear the forearm only with the pulley well in front of side-on.
 */
const STATION_DEG = 50;
/** Pulley to the working elbow, in the floor plane. */
const STATION_DISTANCE = 1.15;
/** Elbow height with the arms at the sides. */
const PULLEY_Y = 1.07;
/** Cable paid out with the stack on its pin: short of where the rep starts, so the stack is lifted throughout. */
const REST_CABLE = 0.64;
/** The D-handle's cable eye, ahead of the fist toward the pulley. */
const EYE = new Vector3(...cableEye("prop-d-handle")).length();
const STANCE_X = 0.12;

const handle = cableAttachment("handle", "prop-d-handle");
const grip = propHandles("prop-d-handle").grip;

const facing = rad(STATION_DEG);
const toStation = new Vector3(-Math.sin(facing), 0, Math.cos(facing));
const pulleyTarget = new Vector3(-0.19, PULLEY_Y, 0.02).addScaledVector(toStation, STATION_DISTANCE);

/** The working (right) upper arm's angles from hanging straight down, against the chest: forward of it, and out to the side. */
function upperArm(body: Body, frame: Frame) {
  const d = new Vector3()
    .subVectors(frame.pos[body.index.elbow_R], frame.pos[body.index.shoulder_R])
    .applyQuaternion(frame.rot[body.index.thoracic].clone().invert());
  return { forward: deg(Math.atan2(d.z, -d.y)), out: deg(Math.atan2(-d.x, -d.y)) };
}

const forearm = new Vector3();
/** How far the working forearm points above level, in degrees. */
function forearmPitch(body: Body, frame: Frame) {
  forearm.subVectors(frame.pos[body.index.wrist_R], frame.pos[body.index.elbow_R]);
  return deg(Math.asin(forearm.y / forearm.length()));
}

/** The forearm's heading round the elbow seen from above, in radians: 0 points across the body, π/2 straight ahead. */
function forearmHeading(body: Body, frame: Frame) {
  forearm.subVectors(frame.pos[body.index.wrist_R], frame.pos[body.index.elbow_R]);
  return Math.atan2(forearm.z, forearm.x);
}

const torsoUp = new Vector3();
/** How far the torso tips from upright, any way, in degrees. */
function torsoTilt(body: Body, frame: Frame) {
  torsoUp.set(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(Math.acos(Math.min(1, torsoUp.y)));
}

const elbow = new Vector3();
/** Where the working elbow sits from its shoulder, in the chest's frame. */
function elbowFromShoulder(body: Body, frame: Frame) {
  return elbow
    .subVectors(frame.pos[body.index.elbow_R], frame.pos[body.index.shoulder_R])
    .applyQuaternion(frame.rot[body.index.thoracic].clone().invert());
}

const ahead = new Vector3();
/** Which way the hips face, in radians about the vertical. */
function pelvisYaw(body: Body, frame: Frame) {
  ahead.set(0, 0, 1).applyQuaternion(frame.rot[body.index.pelvis]);
  return Math.atan2(ahead.x, ahead.z);
}

const palm = new Vector3();
/** How far the working palm turns from facing straight backward, in degrees. */
function palmOffBack(body: Body, frame: Frame) {
  palm.set(1, 0, 0).applyQuaternion(frame.rot[body.index.wrist_R]);
  return deg(Math.acos(Math.max(-1, Math.min(1, -palm.z))));
}

/** How far in front of the abdomen the middle of the working forearm sits, in metres. */
function forearmToAbdomen(body: Body, frame: Frame) {
  return anchorPoint(body, frame, "forearmMid_R").z - anchorPoint(body, frame, "belly").z;
}

/** The free arm hangs relaxed, its hand by the outside of the thigh. Its angles are undefined while it hangs. */
function restHandBesideThigh(body: Body, weight: number): Goal {
  const hand = new Vector3();
  const thigh = new Vector3();
  return ({ frame, push }) => {
    anchorPoint(body, frame, "palm_L", hand);
    anchorPoint(body, frame, "thighOuter_L", thigh);
    push(weight * (hand.x - thigh.x - 0.03));
    push(weight * (hand.y - thigh.y - 0.06));
    push(weight * (hand.z - thigh.z));
  };
}

const checks: FormCheck[] = [
  {
    id: "upper-arm-still",
    label: "Upper arm stays at the side, slightly forward",
    cue: "On the side holding the handle, position your upper arm by your side and slightly forward while bending your elbow to approximately 90 degrees and keeping your wrist in a fairly straight position. Maintain this position throughout your set.",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) => {
          const { forward, out } = upperArm(context.body, frame);
          return Math.max(0, 2 - forward, forward - 30, out - 15);
        },
        0,
        "° outside a slightly forward upper arm at the side",
      ),
  },
  {
    id: "elbow-90",
    label: "Elbow stays near 90°",
    cue: "Bending your elbow to approximately 90 degrees and keeping your wrist in a fairly straight position. Maintain this position throughout your set.",
    evaluate: (context) =>
      everyFrame(context, (_, a) => Math.abs(deg(a["elbow_R.flex"]) - 90), 15, "° from a right-angled elbow"),
  },
  {
    id: "wrist-straight",
    label: "Wrist stays fairly straight",
    cue: "Keeping your wrist in a fairly straight position. Maintain this position throughout your set.",
    evaluate: (context) =>
      everyFrame(
        context,
        (_, a) => Math.max(Math.abs(deg(a["wrist_R.flex"])), Math.abs(deg(a["wrist_R.dev"]))),
        20,
        "° of wrist bend",
      ),
  },
  {
    id: "across-abdomen",
    label: "Forearm finishes across the abdomen, palm back",
    cue: "At the end of this motion, your forearm should be contacting or close to contacting your abdomen while your palm is facing backward.",
    evaluate: ({ body, frames, bottom }) => {
      const gap = forearmToAbdomen(body, frames[bottom]) * 100;
      const back = palmOffBack(body, frames[bottom]);
      return {
        pass: gap <= 8 && back <= 35,
        measured: `forearm ${gap.toFixed(1)} cm from the abdomen, palm ${back.toFixed(0)}° off facing backward`,
      };
    },
  },
  {
    id: "rotates-in",
    label: "Forearm rotates inward through the shoulder's range",
    cue: "Rotate your forearm inward by pulling the handle away from the cable station and across the front of your torso while moving through your shoulder's available range of motion as you continue to keep your upper arm positioned slightly in front of your side.",
    evaluate: ({ angles, top, bottom }) => {
      const start = deg(angles[top]["shoulder_R.twist"]);
      const end = deg(angles[bottom]["shoulder_R.twist"]);
      return { pass: end - start >= 80, measured: `the shoulder turns in ${(end - start).toFixed(0)}° (${start.toFixed(0)}° to ${end.toFixed(0)}°)` };
    },
  },
  {
    id: "upright",
    label: "Stands upright and still",
    cue: "All of this movement should occur from shoulder rotation, and your upper arm should not raise away from your torso.",
    evaluate: (context) => everyFrame(context, (frame) => torsoTilt(context.body, frame), 8, "° of torso tilt"),
  },
  {
    id: "clock-hand",
    label: "The forearm sweeps level, like a clock's hand",
    cue: "When thinking about this technique, it can be helpful to view your forearm as a clock's hand, while your elbow is the center about which rotation occurs without any side-to-side motion.",
    evaluate: (context) => everyFrame(context, (frame) => Math.abs(forearmPitch(context.body, frame)), 15, "° of forearm tilt from level"),
  },
  {
    id: "elbow-pivot",
    label: "The elbow stays put as the pivot",
    cue: "It can be helpful to view your forearm as a clock's hand, while your elbow is the center about which rotation occurs without any side-to-side motion.",
    evaluate: (context) => {
      const start = context.frames[context.top].pos[context.body.index.elbow_R];
      return everyFrame(context, (frame) => frame.pos[context.body.index.elbow_R].distanceTo(start) * 100, 4, " cm of elbow travel");
    },
  },
  {
    id: "feet-flat",
    label: "Feet stay flat",
    cue: "While standing with your chest facing near a 135-degree angle away from the cable station, grasp the handle with your hand on the side closer to the cable.",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) =>
          Math.max(
            ...SIDES.flatMap((side) =>
              ["heel", "ballIn", "ballOut", "toe"].map((part) => Math.abs(anchorPoint(context.body, frame, `${part}_${side}`).y)),
            ),
          ) * 1000,
        12,
        " mm off the floor",
      ),
  },
];

export const spec = composeExercise({
  id: "cable-shoulder-internal-rotation-with-arm-at-side",
  catalogId: "1a15c6f170d88049b559fb117498028e",
  name: "Cable Shoulder Internal Rotation With Arm At Side",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  laterality: "unilateral",
  machines: () =>
    singleCableTowerMachine({
      pos: [pulleyTarget.x + 0.31 * toStation.x, 0, pulleyTarget.z + 0.31 * toStation.z],
      yawDeg: -STATION_DEG,
      pulleyY: PULLEY_Y,
      restCable: REST_CABLE,
      handle: (_frame, _extras, propStates) => cableEyeAt(handle, propStates[0]),
    }),
  setup(body, ctx) {
    const machine = ctx.machine!;
    const p = machine.pulleys!.pulley.pos;
    const pulley: [number, number, number] = [p[0], p[1], p[2]];
    const gR = graspProp("R", "handle", grip);
    const cable = cableTether("cable", machine as unknown as Parameters<typeof cableTether>[1], "pulley", handle, [handle]);
    const s = POSTURE_HINTS.standing;
    const outward = {
      ...s,
      "lumbar.flex": -2,
      "thoracic.flex": -2,
      "shoulder_R.elev": 14,
      "shoulder_R.plane": 85,
      "shoulder_R.twist": -30,
      "elbow_R.flex": 90,
      "forearm_R.pron": 0,
      "wrist_R.flex": 0,
      "shoulder_L.elev": 8,
      "shoulder_L.plane": 70,
      "elbow_L.flex": 10,
    };
    return {
      hints: {
        start: outward,
        end: { ...outward, "shoulder_R.twist": 65 },
      },
      goals: [
        ...plantBothFeet(body, STANCE_X, -0.05, 0.15, 0, 140),
        legsAlike(40),
        within(({ frame }) => upperArm(body, frame).forward, 12, 24, 6),
        // The elbow is the clock's centre: it holds its place by the side through the rep.
        // Held against the shoulder in the chest's frame, so the lifter can lean into the cable without moving it.
        within(({ frame }) => elbowFromShoulder(body, frame).x, -0.115, -0.095, 300),
        within(({ frame }) => elbowFromShoulder(body, frame).z, 0.135, 0.155, 300),
        // Palm facing backward with the forearm across the body is a thumb-up hand, held that way through the turn.
        angleWithin(body, "forearm_R.pron", -12, 12, 60),
        within(({ frame }) => upperArm(body, frame).out, 0, 10, 6),
        angleWithin(body, "elbow_R.flex", 82, 98, 60),
        angleWithin(body, "wrist_R.flex", -10, 10, 60),
        angleWithin(body, "wrist_R.dev", -10, 10, 60),
        within(({ frame }) => torsoTilt(body, frame) / 57, 0, 6 / 57, 300),
        angleWithin(body, "hip_L.flex", 0, 8, 60),
        angleWithin(body, "hip_R.flex", 0, 8, 60),
        angleWithin(body, "knee_L.flex", 2, 10, 60),
        angleWithin(body, "knee_R.flex", 2, 10, 60),
        ...holdGrasp(body, gR, ctx.live, { style: "neutral", weight: 90, align: 16, wrist: 1 }),
        restHandBesideThigh(body, 200),
        lockAngle(body, "elbow_L.flex", 10, 20),
        lockAngle(body, "wrist_L.flex", 0, 10),
        lockAngle(body, "wrist_L.dev", 0, 10),
        lockAngle(body, "lumbar.flex", -2, 22),
        lockAngle(body, "thoracic.flex", -2, 20),
        lockAngle(body, "lumbar.twist", 0, 60),
        lockAngle(body, "thoracic.twist", 0, 60),
        within(({ frame }) => pelvisYaw(body, frame), -0.05, 0.05, 200),
        lockAngle(body, "neck.flex", 0, 8),
        lockAngle(body, "neck.bend", 0, 20),
        lockAngle(body, "neck.twist", 0, 10),
        lockAngle(body, "lumbar.bend", 0, 40),
        lockAngle(body, "thoracic.bend", 0, 40),
        within(({ frame }) => forearmPitch(body, frame) / 57, -8 / 57, 8 / 57, 300),
      ],
      effort: true,
      steady: [
        (frame) => kneeBend(body, frame),
        (frame) => shinLean(body, frame),
        (frame) => elbowFromShoulder(body, frame).x,
        (frame) => elbowFromShoulder(body, frame).z,
        (frame) => pelvisYaw(body, frame),
        // The body leans into the cable once for the set and stays there; tenfold so a centimetre counts.
        (frame) => 10 * frame.pos[body.index.pelvis].x,
        (frame) => 10 * frame.pos[body.index.pelvis].z,
      ],
      keyGoals: {
        start: [angleWithin(body, "shoulder_R.twist", -40, -25, 200)],
        end: [
          within(({ frame }) => forearmHeading(body, frame), -0.1, 0.45, 300),
          within(({ frame }) => palmOffBack(body, frame) / 57, 0, 30 / 57, 300),
        ],
      },
      tempo: hypertrophyTempo("toEnd"),
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => -forearmHeading(body, frame),
      ground: "heel_L",
      props: [handle],
      propState: (frame) => [carryProp(body, frame, handle, [gR], { toward: pulley })],
      grasps: [gR],
      tethers: [cable.def],
      tetherState: (frame, extras, propStates) => [cable.state(frame, extras, propStates)],
      // A 2:1 pulley: the hand feels the pinned weight times the cable's travel ratio.
      loads: [{ anchor: "grip_R", share: machine.pulleys!.pulley.travelRatio ?? 1, grip: "hang", pulley, eye: EYE, rest: REST_CABLE }],
      support: { kind: "standing" },
      required: SIDES.flatMap((side) =>
        (["heel", "ballIn", "ballOut", "toe"] as const).map((part) => ({
          label: `${side === "L" ? "Left" : "Right"} ${part}`,
          anchor: `${part}_${side}`,
          surfaceY: 0,
        })),
      ),
      checks: [...checks, checkControlledLowering("Reverse the motion by rotating your forearm outward as you bring the handle closer toward the cable station in a controlled manner until you have returned to the starting position.", "toEnd")],
      cameraHint: { view: "Front", azimuthDeg: 15, elevationDeg: 30, zoom: 1.1 },
    };
  },
});
