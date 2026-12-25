import { Vector3 } from "three";
import { anchorPoint, worldPoint, type Body } from "../body";
import type { FormCheck } from "../exercise";
import { carryProp, graspProp, holdGrasp } from "../grasp";
import { deg, rad } from "../math";
import { cableAttachment, cableEye, cableEyeAt, cableTether, propHandles, singleCableTowerMachine } from "../machines";
import { plantBothFeet, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, within, type Goal } from "../solver";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";
import { upperArm, forearmHeading, pelvisYaw, palmOffBack, forearmToAbdomen, armAtSideChecks, pivotChecks, stillGoals } from "./_shoulder-rotation";
import { torsoTilt } from "./_standing-cable";
import { feetFlatCheck, solesOnFloor } from "./_dumbbells";

const LOAD_KG = 7.5;
/**
 * The station sits this many degrees round from where the chest faces, on the left: just behind side-on. The
 * instructions say near 135°, but from a hand held in front of the abdomen a cable that far behind runs straight
 * through the near flank. The further behind the station stands, the sooner the turning hand's cable meets the
 * abdomen: at 110° the turn stops at 25° outward, short of the 60 to 90° a healthy shoulder turns at the side.
 * Standing near side-on, as coaching sources set it up, lets the forearm turn about 50° out with the cable clear.
 */
const STATION_DEG = 95;
/** Pulley to the working elbow, in the floor plane. */
const STATION_DISTANCE = 1.15;
/** Elbow height with the arms at the sides. */
const PULLEY_Y = 1.07;
/** Cable paid out with the stack on its pin: short of where the rep starts, so the stack is lifted throughout. */
const REST_CABLE = 0.88;
/** The D-handle's cable eye, ahead of the fist toward the pulley. */
const EYE = new Vector3(...cableEye("prop-d-handle")).length();
const STANCE_X = 0.12;

const handle = cableAttachment("handle", "prop-d-handle");
const grip = propHandles("prop-d-handle").grip;

const facing = rad(STATION_DEG);
const toStation = new Vector3(Math.sin(facing), 0, Math.cos(facing));
const pulleyTarget = new Vector3(-0.19, PULLEY_Y, 0.02).addScaledVector(toStation, STATION_DISTANCE);

/** Rests the free forearm across the lower back, out of the cable's way. */
function forearmOnLowerBack(body: Body, weight: number): Goal {
  const target = new Vector3();
  const arm = new Vector3();
  const lowerBack = new Vector3(0.02, 0.13, -0.16);
  return ({ frame, push }) => {
    worldPoint(frame, body.index.pelvis, lowerBack, target);
    anchorPoint(body, frame, "forearmMid_L", arm);
    push(weight * (arm.x - target.x));
    push(weight * (arm.y - target.y));
    push(weight * (arm.z - target.z));
  };
}

const checks: FormCheck[] = [
  ...armAtSideChecks,
  {
    id: "across-abdomen",
    label: "Forearm starts across the abdomen, palm back",
    cue: "Have your forearm rotated inward across the front of your torso such that your forearm is contacting or close to contacting your abdomen while your palm is facing backward.",
    evaluate: ({ body, frames, top }) => {
      const gap = forearmToAbdomen(body, frames[top]) * 100;
      const back = palmOffBack(body, frames[top]);
      return {
        pass: gap <= 8 && back <= 35,
        measured: `forearm ${gap.toFixed(1)} cm from the abdomen, palm ${back.toFixed(0)}° off facing backward`,
      };
    },
  },
  {
    id: "rotates-out",
    label: "Forearm rotates outward through the shoulder's range",
    cue: "Rotate your forearm outward by pulling the handle away from the cable station while moving through your shoulder's available range of motion as you continue to keep your upper arm positioned slightly in front of your side.",
    evaluate: ({ angles, top, bottom }) => {
      const start = deg(angles[top]["shoulder_R.twist"]);
      const end = deg(angles[bottom]["shoulder_R.twist"]);
      return { pass: start - end >= 80, measured: `the shoulder turns out ${(start - end).toFixed(0)}° (${start.toFixed(0)}° to ${end.toFixed(0)}°)` };
    },
  },
  {
    // A healthy shoulder turns 60 to 90° outward at the side (AAOS); a loaded rep reaches well past straight ahead.
    id: "turns-past-forward",
    label: "Forearm turns well out past pointing forward",
    cue: "Rotate your forearm outward by pulling the handle away from the cable station while moving through your shoulder's available range of motion as you continue to keep your upper arm positioned slightly in front of your side.",
    evaluate: ({ angles, bottom }) => {
      const out = -deg(angles[bottom]["shoulder_R.twist"]);
      return { pass: out >= 40 && out <= 75, measured: `the forearm finishes ${out.toFixed(0)}° outward of pointing forward` };
    },
  },
  ...pivotChecks,
  feetFlatCheck("While standing with your chest facing near a 135-degree angle away from the cable station, grasp the handle with your hand on the side farther away from the cable."),
];

export const spec = composeExercise({
  id: "cable-shoulder-external-rotation-with-arm-at-side",
  catalogId: "1a15c6f170d880b1a93bc62261c8706b",
  name: "Cable Shoulder External Rotation With Arm At Side",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  laterality: "unilateral",
  machines: () =>
    singleCableTowerMachine({
      pos: [pulleyTarget.x + 0.31 * toStation.x, 0, pulleyTarget.z + 0.31 * toStation.z],
      yawDeg: STATION_DEG,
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
    const inward = {
      ...s,
      "lumbar.flex": -2,
      "thoracic.flex": -2,
      "shoulder_R.elev": 14,
      "shoulder_R.plane": 85,
      "shoulder_R.twist": 65,
      "elbow_R.flex": 90,
      "forearm_R.pron": 0,
      "wrist_R.flex": 0,
      "shoulder_L.elev": 35,
      "shoulder_L.plane": -95,
      "shoulder_L.twist": 70,
      "elbow_L.flex": 95,
      "forearm_L.pron": 20,
    };
    return {
      hints: {
        start: inward,
        end: { ...inward, "shoulder_R.twist": -50 },
      },
      goals: [
        ...plantBothFeet(body, STANCE_X, -0.05, 0.15, 0, 140),
        within(({ frame }) => upperArm(body, frame).forward, 12, 24, 6),
        // The elbow is the clock's centre: it holds its place by the side through the rep.
        within(({ frame }) => frame.pos[body.index.elbow_R].x, -0.305, -0.285, 900),
        within(({ frame }) => frame.pos[body.index.elbow_R].z, 0.125, 0.145, 900),
        within(({ frame }) => frame.pos[body.index.elbow_R].y, 1.105, 1.125, 300),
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
        forearmOnLowerBack(body, 60),
        ...stillGoals(body),
      ],
      effort: true,
      steady: [
        (frame) => frame.pos[body.index.elbow_R].x,
        (frame) => frame.pos[body.index.elbow_R].z,
        (frame) => pelvisYaw(body, frame),
      ],
      keyGoals: {
        start: [
          within(({ frame }) => forearmHeading(body, frame), -0.1, 0.6, 300),
          within(({ frame }) => palmOffBack(body, frame) / 57, 0, 30 / 57, 300),
        ],
        end: [angleWithin(body, "shoulder_R.twist", -60, -45, 200)],
      },
      tempo: hypertrophyTempo("toEnd"),
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => forearmHeading(body, frame),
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
      checks: [...checks, checkControlledLowering("Reverse the motion by rotating your forearm inward across your body as you bring the handle closer toward the cable station in a controlled manner until you have returned to the starting position.", "toEnd")],
      cameraHint: { view: "Front", azimuthDeg: -20, elevationDeg: 30, zoom: 1.1 },
    };
  },
});
