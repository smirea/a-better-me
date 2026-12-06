import { Vector3 } from "three";
import { anchorPoint, centerOfMass, SIDES, sideSign, type Body, type Frame } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { graspProp, keepGraspSpan, type Grasp } from "../grasp";
import { deg } from "../math";
import { kettlebellProp, propHandles } from "../machines";
import { carryRigid, propPointAt } from "../machines/existing-equipment-props";
import { plantBothFeet, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, within, type Goal } from "../solver";
import { checkControlledLowering, LIFT_FIRST } from "./_arms";
import { solesOnFloor, torsoLean } from "./_dumbbells";

const LOAD_KG = 16;
const STANCE_X = 0.12;
const BELL_R = 0.1;
/** Thigh capsule radius near its middle, the front of the thigh the bell must clear. */
const THIGH_R = 0.075;

const kb = kettlebellProp("kb");
const handles = propHandles("prop-kettlebell");
const grasps: Grasp[] = [graspProp("L", "kb", handles.horn_L), graspProp("R", "kb", handles.horn_R)];
const bellAt = (body: Body, frame: Frame) => new Vector3(...propPointAt(kb, carryRigid(body, frame, kb, grasps), "bell"));

const closest = new Vector3();
const span = new Vector3();
function offSegment(p: Vector3, a: Vector3, b: Vector3): number {
  span.subVectors(b, a);
  const t = Math.min(1, Math.max(0, span.dot(closest.subVectors(p, a)) / span.lengthSq()));
  return p.distanceTo(closest.copy(a).addScaledVector(span, t));
}

/** How far the bell's surface stands off the front of the body: thighs, belly and chest. */
function bellClearance(body: Body, frame: Frame, bell: Vector3): number {
  const thighs = SIDES.map((side) => offSegment(bell, frame.pos[body.index[`hip_${side}`]], frame.pos[body.index[`knee_${side}`]]) - THIGH_R);
  const trunk = (["belly", "chestFront"] as const).map((anchor) => bell.distanceTo(anchorPoint(body, frame, anchor)));
  return Math.min(...thighs, ...trunk) - BELL_R;
}

/**
 * Palms face each other across the bell. `carryProp` takes the bell's roll from the thumbs when the palms face, and
 * with nothing holding the hands' roll the solver turned the thumbs toward each other, as on a bar, which laid the horns
 * across the closed fingers.
 */
function palmsFacing(body: Body, weight: number): Goal {
  return ({ frame, push }) => {
    const across = frame.pos[body.index.wrist_R].clone().sub(frame.pos[body.index.wrist_L]).normalize();
    for (const side of SIDES) {
      const palm = new Vector3(-sideSign(side), 0, 0).applyQuaternion(frame.rot[body.index[`wrist_${side}`]]);
      push(weight * (1 - palm.dot(across) * (side === "L" ? 1 : -1)));
    }
  };
}

/**
 * The lifter's and the bell's combined centre of mass, fore-aft, in centimetres. The bell swings forward of the ankles
 * as the forearms pass level and back in at the top, and a lifter who stands still while it does loads the calves
 * twice each way; holding this steady makes them counter-sway, as lifters do.
 */
function systemComZ(body: Body, frame: Frame): number {
  const bell = anchorPoint(body, frame, "grip_L").add(anchorPoint(body, frame, "grip_R")).multiplyScalar(0.5);
  return ((centerOfMass(body, frame).z * body.mass + bell.z * LOAD_KG) / (body.mass + LOAD_KG)) * 100;
}

const elev = (a: Record<string, number>) => Math.max(...SIDES.map((side) => deg(a[`shoulder_${side}.elev`])));

const checks: FormCheck[] = [
  checkControlledLowering("After your elbows have fully flexed, reverse the motion by lowering the kettlebell in a controlled manner until your elbows have returned to an extended position."),
  {
    id: "stance",
    label: "Near hip-width stance",
    cue: "Pick up the kettlebell and stand upright in a near hip-width stance.",
    evaluate: ({ body, frames, top }) => {
      const heels = anchorPoint(body, frames[top], "heel_L").x - anchorPoint(body, frames[top], "heel_R").x;
      return { pass: heels >= 0.18 && heels <= 0.3, measured: `heels ${(heels * 100).toFixed(0)} cm apart` };
    },
  },
  {
    id: "upright",
    label: "Stands upright",
    cue: "Pick up the kettlebell and stand upright in a near hip-width stance.",
    evaluate: (context) => everyFrame(context, (frame) => Math.abs(torsoLean(context.body, frame)), 8, "° of torso lean"),
  },
  {
    id: "extended-start",
    label: "Elbows straight at the bottom",
    cue: "Hold the kettlebell in front of your thighs with straight elbows.",
    evaluate: ({ angles, top }) => {
      const elbow = Math.max(...SIDES.map((side) => deg(angles[top][`elbow_${side}.flex`])));
      return { pass: elbow <= 15, measured: `elbows ${elbow.toFixed(0)}° bent at the bottom` };
    },
  },
  {
    id: "full-curl",
    label: "Elbows fully flexed at the top",
    cue: "After your elbows have fully flexed, reverse the motion by lowering the kettlebell in a controlled manner until your elbows have returned to an extended position.",
    evaluate: ({ angles, bottom }) => {
      const elbow = Math.min(...SIDES.map((side) => deg(angles[bottom][`elbow_${side}.flex`])));
      return { pass: elbow >= 120, measured: `elbows ${elbow.toFixed(0)}° bent at the top` };
    },
  },
  {
    id: "upper-arms-fixed",
    label: "Upper arms stay just in front of the torso",
    cue: "Curl the kettlebell upward by bending at your elbows while keeping your upper arms fixed just in front of your torso (rather than allowing your upper arms to swing forward).",
    evaluate: (context) => {
      const values = context.angles.map(elev);
      const moved = Math.max(...values) - Math.min(...values);
      const least = Math.min(...values);
      return { pass: moved <= 12 && least >= 5, measured: `upper arms ${least.toFixed(0)}° in front of the torso, moving ${moved.toFixed(0)}° over the rep` };
    },
  },
  {
    id: "palms-in",
    label: "Palms face each other",
    cue: "While placing one hand on each of a kettlebell’s horns (i.e, the side handles) with your palms facing in toward each other, pick up the kettlebell.",
    evaluate: (context) => everyFrame(context, (_frame, a) => Math.max(...SIDES.map((side) => Math.abs(deg(a[`forearm_${side}.pron`])))), 25, "° of forearm turn off palms-in"),
  },
  {
    id: "bell-clear",
    label: "Kettlebell clears the thighs and chest",
    cue: "Hold the kettlebell in front of your thighs with straight elbows.",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame, _a, index) => -bellClearance(context.body, frame, new Vector3(...propPointAt(kb, context.sequence.propStates[index][0], "bell"))) * 100,
        0,
        " cm of the bell into the body (negative is clear)",
      ),
  },
];

export const spec = composeExercise({
  id: "kettlebell-hammer-curl",
  catalogId: "1a95c6f170d880db929ad4f53f8ec4a8",
  name: "Kettlebell Hammer Curl",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  setup(body) {
    const stand = POSTURE_HINTS.standing;
    const hang = {
      ...stand,
      "knee.flex": 5,
      "shoulder.elev": 32,
      "shoulder.plane": 72,
      "shoulder.twist": 0,
      "elbow.flex": 8,
      "forearm.pron": 0,
      "wrist.flex": 0,
    };
    return {
      hints: { start: hang, end: { ...hang, "shoulder.elev": 30, "elbow.flex": 130 } },
      goals: [
        ...plantBothFeet(body, STANCE_X, -0.04, 0.12, 0, 400),
        mirrored(body, 40),
        keepGraspSpan(body, grasps[0], grasps[1], kb, 300),
        palmsFacing(body, 200),
        within(({ frame }) => bellClearance(body, frame, bellAt(body, frame)), 0.01, 0.3, 300),
        ...SIDES.flatMap((side) => [
          // "Move your upper arms slightly in front of your torso": the bell needs room in front of the thighs.
          angleWithin(body, `shoulder_${side}.elev`, 28, 36, 200),
          // The hands meet on the horns 13 cm apart, so the straight arms cross in forward of the chest, past straight
          // ahead (90°), rather than down its sides, where they sank 2.3 cm in at 18-26° up. Held under 80°, the hands
          // couldn't close to the horns and slid 14 mm off them.
          angleWithin(body, `shoulder_${side}.plane`, 62, 118, 60),
          lockAngle(body, `clavicle_${side}.prot`, 0, 60),
          angleWithin(body, `forearm_${side}.pron`, -15, 15, 60),
          angleWithin(body, `wrist_${side}.flex`, -20, 20, 30),
          // Soft knees: held straight they sat on their stop and the ankles took up the bell's swing, the calves
          // switching on and off four times a rep.
          angleWithin(body, `knee_${side}.flex`, 3, 8, 60),
          angleWithin(body, `ankle_${side}.inv`, -3, 3, 60),
        ]),
        within(({ frame }) => torsoLean(body, frame), -3, 4, 6),
        lockAngle(body, "lumbar.flex", 0, 40),
        lockAngle(body, "thoracic.flex", 0, 40),
        lockAngle(body, "neck.flex", 0, 8),
      ],
      effort: true,
      keyGoals: {
        start: SIDES.flatMap((side) => [angleWithin(body, `elbow_${side}.flex`, 8, 14, 120), angleWithin(body, `shoulder_${side}.elev`, 30, 36, 60)]),
        // Curled, the forearms bring the hands in, and arms still crossed in sank 2.6 cm into the chest.
        end: SIDES.flatMap((side) => [
          angleWithin(body, `elbow_${side}.flex`, 125, 132, 120),
          angleWithin(body, `shoulder_${side}.elev`, 28, 34, 60),
          angleWithin(body, `shoulder_${side}.plane`, 60, 80, 120),
        ]),
      },
      steady: [...SIDES.map((side) => (frame: Frame) => frame.pos[body.index[`elbow_${side}`]].z), (frame: Frame) => systemComZ(body, frame)],
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => anchorPoint(body, frame, "grip_L").y,
      ground: "heel_L",
      props: [kb],
      propState: (frame) => [carryRigid(body, frame, kb, grasps)],
      grasps,
      loads: [{ anchor: "grip_L", with: "grip_R", share: 1, grip: "hang" }],
      support: { kind: "standing", bars: [["grip_L", "grip_R"]] },
      tempo: LIFT_FIRST,
      phaseLabels: ["Curl", "Top", "Lower", "Bottom"],
      required: solesOnFloor(),
      checks,
      cameraHint: { view: "Angle", azimuthDeg: -50, elevationDeg: 10 },
    };
  },
});
