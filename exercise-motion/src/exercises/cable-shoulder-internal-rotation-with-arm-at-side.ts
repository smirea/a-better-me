import { Vector3 } from "three";
import { anchorPoint, type Body, type Frame } from "../body";
import type { FormCheck } from "../exercise";
import { carryProp, graspProp, holdGrasp } from "../grasp";
import { deg, rad } from "../math";
import { cableAttachment, cableEye, cableEyeAt, cableTether, propHandles, singleCableTowerMachine } from "../machines";
import { plantBothFeet, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { kneeBend, legsAlike, shinLean, torsoTilt } from "./_standing-cable";
import { angleWithin, lockAngle, within, type Goal } from "../solver";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";
import { upperArm, forearmHeading, pelvisYaw, palmOffBack, forearmToAbdomen, armAtSideChecks, pivotChecks, stillGoals } from "./_shoulder-rotation";
import { feetFlatCheck, solesOnFloor } from "./_dumbbells";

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

const elbow = new Vector3();
/** Where the working elbow sits from its shoulder, in the chest's frame. */
function elbowFromShoulder(body: Body, frame: Frame) {
  return elbow
    .subVectors(frame.pos[body.index.elbow_R], frame.pos[body.index.shoulder_R])
    .applyQuaternion(frame.rot[body.index.thoracic].clone().invert());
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
  ...armAtSideChecks,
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
  ...pivotChecks,
  feetFlatCheck("While standing with your chest facing near a 135-degree angle away from the cable station, grasp the handle with your hand on the side closer to the cable."),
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
        ...holdGrasp(body, gR, ctx.live, { style: "neutral", weight: 90, align: 16 }),
        restHandBesideThigh(body, 200),
        lockAngle(body, "elbow_L.flex", 10, 20),
        lockAngle(body, "wrist_L.flex", 0, 10),
        lockAngle(body, "wrist_L.dev", 0, 10),
        ...stillGoals(body),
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
      required: solesOnFloor(),
      checks: [...checks, checkControlledLowering("Reverse the motion by rotating your forearm outward as you bring the handle closer toward the cable station in a controlled manner until you have returned to the starting position.", "toEnd")],
      cameraHint: { view: "Front", azimuthDeg: 15, elevationDeg: 30, zoom: 1.1 },
    };
  },
});
