import { Vector3 } from "three";
import { anchorPoint, SIDES } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { deg } from "../math";
import { ankleWeightState, smallProp } from "../machines";
import { checkNeutralNeck } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, capsulesInWorld, lockAngle, mirrored, newCapsules, restOnPlane, within, type Goal } from "../solver";
import type { Body } from "../body";
import { checkControlledLowering } from "./_tempo";

const LOAD_KG = 2.3;
const FLOOR = new Vector3(0, 0, 0);
const UP = new Vector3(0, 1, 0);
/** Feet hip-width apart: the heels this far either side of the midline. */
const HEEL_X = 0.1;

/** Keeps every part of the body on or above the floor, as the floor check measures it: the bottom of each capsule. */
function offFloor(body: Body, weight: number): Goal {
  const capsules = newCapsules(body);
  return ({ frame, push }) => {
    capsulesInWorld(body, frame, capsules);
    body.colliders.forEach((c, i) => push(weight * Math.min(0, Math.min(capsules.a[i].y - c.ra, capsules.b[i].y - c.rb) + 0.006)));
  };
}

const checks: FormCheck[] = [
  {
    id: "knee-straight",
    label: "Working knee stays straight",
    cue: "Keep your knee straight and the rest of your body stationary.",
    evaluate: (context) => everyFrame(context, (_, a) => deg(a["knee_R.flex"]), 10, "° of knee bend"),
  },
  {
    id: "hip-range",
    label: "Leg lifts through the hip's range",
    cue: "lift the other leg up off the ground through your hip’s available range of motion.",
    evaluate: ({ angles, bottom }) => {
      const hip = deg(angles[bottom]["hip_R.flex"]);
      return { pass: hip >= 60, measured: `hip flexed ${hip.toFixed(0)}° at the top` };
    },
  },
  {
    id: "other-foot-down",
    label: "Other foot stays on the ground",
    cue: "While keeping one foot on the ground, lift the other leg up off the ground",
    evaluate: (context) => everyFrame(context, (frame) => anchorPoint(context.body, frame, "heel_L").y * 1000, 12, " mm of heel lift"),
  },
  {
    id: "heel-taps",
    label: "Heel lightly touches down",
    cue: "Reverse the motion by allowing your working leg to descend in a controlled manner until the back of its heel lightly contacts the ground.",
    evaluate: ({ body, frames, top }) => {
      const gap = anchorPoint(body, frames[top], "heel_R").y * 100;
      return { pass: gap <= 1.5 && gap >= -0.8, measured: `heel ${gap.toFixed(1)} cm off the ground at the bottom` };
    },
  },
  {
    id: "body-still",
    label: "Pelvis stays down",
    cue: "Keep your knee straight and the rest of your body stationary.",
    evaluate: (context) => everyFrame(context, (frame) => anchorPoint(context.body, frame, "sacrum").y * 1000, 12, " mm of sacrum lift"),
  },
  checkControlledLowering("allowing your working leg to descend in a controlled manner", "toStart"),
];

export const spec = composeExercise({
  id: "ankle-weight-hip-flexion-straight-leg-raise",
  catalogId: "1f35c6f170d880f6aa7de0dd972c388d",
  name: "Ankle Weight Hip Flexion Straight Leg Raise",
  defaultLoadKg: LOAD_KG,
  loadUnit: "perSide",
  laterality: "unilateral",
  setup(body) {
    const props = SIDES.map((side) => smallProp(`weight_${side}`, "prop-ankle-weight"));
    // "your legs and torso should be in the same position in which you exhibit when normally standing upright".
    const flat = {
      "root.y": 0.115,
      "root.z": 0,
      "root.pitch": -90,
      "lumbar.flex": -6,
      "thoracic.flex": -2,
      "neck.flex": 6,
      "hip.flex": 0,
      "hip.abd": 4,
      "hip.rot": 0,
      "knee.flex": 2,
      "ankle.dorsi": -20,
      "shoulder.elev": 10,
      "shoulder.plane": -5,
      "elbow.flex": 5,
      "forearm.pron": 80,
    };
    return {
      hints: {
        start: flat,
        end: { ...flat, "hip_R.flex": 70 },
      },
      goals: [
        restOnPlane(body, "sacrum", FLOOR, UP, 200, 0.006),
        restOnPlane(body, "upperBack", FLOOR, UP, 200, 0.006),
        restOnPlane(body, "occiput", FLOOR, UP, 80, 0.004),
        restOnPlane(body, "heel_L", FLOOR, UP, 150, 0.003),
        ({ frame, push }) => {
          const heel = anchorPoint(body, frame, "heel_L");
          push(80 * (heel.x - HEEL_X));
        },
        within(({ frame }) => anchorPoint(body, frame, "heel_R").x + HEEL_X, -0.02, 0.02, 80),
        offFloor(body, 200),
        mirrored(body, 30, { legs: false }),
        // Square on the floor: both shoulders and both hips level, no roll onto a side.
        ({ frame, push }) => {
          push(300 * (frame.pos[body.index.shoulder_L].y - frame.pos[body.index.shoulder_R].y));
          push(300 * (frame.pos[body.index.hip_L].y - frame.pos[body.index.hip_R].y));
          push(100 * (frame.pos[body.index.shoulder_L].x + frame.pos[body.index.shoulder_R].x));
        },
        ...SIDES.map((side) => restOnPlane(body, `upperArmBack_${side}`, FLOOR, UP, 40, 0.004)),
        restOnPlane(body, "thighBack_L", FLOOR, UP, 60, 0.006),
        restOnPlane(body, "traps", FLOOR, UP, 100, 0.006),
        lockAngle(body, "lumbar.flex", -6, 40),
        lockAngle(body, "thoracic.flex", -2, 40),
        lockAngle(body, "neck.flex", 6, 10),
        // A touch of bend lifts the calf, which would otherwise press into the floor beside the heel.
        lockAngle(body, "knee_L.flex", 8, 40),
        ...SIDES.map((side) => lockAngle(body, `elbow_${side}.flex`, 10, 20)),
        angleWithin(body, "knee_R.flex", 0, 6, 80),
        lockAngle(body, "hip_L.flex", 0, 30),
        lockAngle(body, "hip_L.abd", 4, 30),
        lockAngle(body, "hip_R.abd", 4, 30),
        ...SIDES.map((side) => restOnPlane(body, `elbowTip_${side}`, FLOOR, UP, 40, 0.004)),
        ...SIDES.map((side) => restOnPlane(body, `palm_${side}`, FLOOR, UP, 30, -0.006)),
        ...SIDES.map((side) => restOnPlane(body, `fingertips_${side}`, FLOOR, UP, 20, -0.006)),
      ],
      effort: true,
      keyGoals: {
        start: [restOnPlane(body, "heel_R", FLOOR, UP, 200, 0.003)],
        end: [angleWithin(body, "hip_R.flex", 65, 80, 200)],
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => anchorPoint(body, frame, "heel_R").y,
      ground: "sacrum",
      grips: "flat-floor",
      props,
      propState: (frame) => SIDES.map((side) => ankleWeightState(body, frame, side)),
      loads: SIDES.map((side) => ({ anchor: `ankleCuff_${side}`, share: 1, grip: "hang" as const })),
      support: {
        kind: "lying",
        passive: ["lumbar", "thoracic", "neck", "clavicle", "shoulder", "elbow", "hip_L", "knee_L", "ankle_L"],
        contacts: [{ kind: "rest", anchors: ["heel_L"] }],
      },
      required: [
        { label: "Sacrum", anchor: "sacrum", surfaceY: 0 },
        { label: "Upper back", anchor: "upperBack", surfaceY: 0 },
        { label: "Other heel", anchor: "heel_L", surfaceY: 0 },
      ],
      checks: [...checks, checkNeutralNeck("lie down on your back with straight legs")],
      cameraHint: { view: "Side", azimuthDeg: -90, elevationDeg: 15 },
    };
  },
});
