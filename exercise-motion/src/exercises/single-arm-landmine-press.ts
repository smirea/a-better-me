import { Vector3 } from "three";
import { anchorPoint, SIDES, type Body, type Frame } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { gripCenter, graspProp, holdGrasp } from "../grasp";
import { deg, type Vec3 } from "../math";
import { propHandles } from "../machines";
import {
  landmineBarState,
  landmineHandKg,
  landmineRadius,
  loadedLandmineBar,
  onLandmineArc,
  propPointAt,
} from "../machines/existing-equipment-props";
import { landmineMachine } from "../machines/landmine";
import { POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, plantFoot, within } from "../solver";
import { solesOnFloor } from "./_dumbbells";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

const LOAD_KG = 30;
/** The right shoulder's x: "the front of your shoulder is directly facing the base of the landmine". */
const SHOULDER_X = -0.18;
const BASE_Z = 2.0;
/** The hand cups the sleeve this far in from its free end. */
const FROM_TIP = 0.05;
const RADIUS = landmineRadius(FROM_TIP);

const loaded = loadedLandmineBar("bar", LOAD_KG);
const bar = loaded.props[0];
const sleeve = propHandles("prop-barbell").sleeve_L;
const grasp = graspProp("R", "bar", sleeve, "neutral");

const landmine = landmineMachine({ pos: [SHOULDER_X, 0, BASE_Z], barEnd: (_frame, _extras, states) => propPointAt(bar, states[0], "tip_L") });
const pivot = landmine.pivots!.sleeve.origin;

/** The bar and plates' moment about the pivot, as kg at the arm's effective radius: a lever about the sleeve's hinge. */
const EFFECTIVE_ARM = (landmineHandKg(LOAD_KG, 1, 0) / LOAD_KG) as number;
function lever(): { pivot: Vec3; axis: Vec3; horn: { at: Vec3; handle: Vec3 } } {
  const dir = new Vector3(0, 0.6, -0.8);
  const at = new Vector3(...pivot).addScaledVector(dir, EFFECTIVE_ARM);
  const handle = new Vector3(...pivot).addScaledVector(dir, RADIUS);
  return { pivot, axis: [1, 0, 0], horn: { at: at.toArray() as Vec3, handle: handle.toArray() as Vec3 } };
}

const hand = (body: Body, frame: Frame) => gripCenter(body, frame, "R", grasp.grip, sleeve.radius).toArray() as Vec3;
const barState = (body: Body, frame: Frame) => landmineBarState(landmine, hand(body, frame));

/** How far the elbow sits in front of the shoulder joint, in metres, along the torso's forward direction. */
function elbowForward(body: Body, frame: Frame): number {
  const forward = new Vector3(0, 0, 1).applyQuaternion(frame.rot[body.index.thoracic]);
  return frame.pos[body.index.elbow_R].clone().sub(frame.pos[body.index.shoulder_R]).dot(forward);
}

/** How far the hand sits in front of the shoulder joint, in metres. */
const handForward = (body: Body, frame: Frame) => anchorPoint(body, frame, "grip_R").z - frame.pos[body.index.shoulder_R].z;

const checks: FormCheck[] = [
  {
    id: "lockout",
    label: "Elbow straightens, arm up and forward",
    cue: "Press the bar upward and mildly forward until you have fully straightened your elbow.",
    evaluate: ({ body, frames, angles, bottom }) => {
      const elbow = deg(angles[bottom]["elbow_R.flex"]);
      const forward = handForward(body, frames[bottom]);
      return { pass: elbow <= 15 && forward > 0.1, measured: `elbow ${elbow.toFixed(0)}° bent, hand ${(forward * 100).toFixed(0)} cm in front of the shoulder at the top` };
    },
  },
  {
    id: "elbow-by-side",
    label: "Elbow by the side at the bottom",
    cue: "At the bottom, your elbow should be tucked near your side or slightly in front of it. Avoid bringing it back to the extent that it is behind your back.",
    evaluate: ({ body, frames, top }) => {
      const forward = elbowForward(body, frames[top]);
      return { pass: forward >= -0.03 && forward <= 0.15, measured: `elbow ${(forward * 100).toFixed(0)} cm in front of the shoulder at the bottom` };
    },
  },
  {
    id: "bar-in-front-of-shoulder",
    label: "Bar end slightly in front of the shoulder at the bottom",
    cue: "Reverse the movement by lowering the bar in a controlled manner until its end is slightly in front of your shoulder.",
    evaluate: ({ body, frames, top }) => {
      const forward = handForward(body, frames[top]);
      return { pass: forward >= 0 && forward <= 0.15, measured: `hand ${(forward * 100).toFixed(0)} cm in front of the shoulder at the bottom` };
    },
  },
  {
    id: "legs-still",
    label: "Knees and hips stay still",
    cue: "Continue keeping your knees and hips stationary rather than using them to help you lift the weight.",
    evaluate: (context) => {
      const moved = Math.max(
        ...["knee_L.flex", "knee_R.flex", "hip_L.flex", "hip_R.flex"].map((key) => {
          const values = context.angles.map((a) => deg(a[key]));
          return Math.max(...values) - Math.min(...values);
        }),
      );
      return { pass: moved <= 5, measured: `hips and knees move ${moved.toFixed(1)}° at most` };
    },
  },
  {
    id: "wrist-straight",
    label: "Wrist mostly straight",
    cue: "Your wrist should be mostly straight rather than cocked back.",
    evaluate: (context) => everyFrame(context, (_frame, a) => Math.abs(deg(a["wrist_R.flex"])), 25, "° of wrist bend"),
  },
];

export const spec = composeExercise({
  id: "single-arm-landmine-press",
  catalogId: "1a15c6f170d8808aab66c6855e05e946",
  name: "Single Arm Landmine Press",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  laterality: "unilateral",
  machines: landmine,
  setup(body, ctx) {
    const stand = POSTURE_HINTS.standing;
    const start = {
      ...stand,
      "root.pitch": 6,
      "ankle.dorsi": 6,
      "hip_L.flex": 14,
      "knee_L.flex": 8,
      "shoulder_R.elev": 40,
      "shoulder_R.plane": 80,
      "shoulder_R.twist": 10,
      "elbow_R.flex": 120,
      "forearm_R.pron": 0,
      "shoulder_L.elev": 10,
      "shoulder_L.plane": 80,
      "shoulder_L.twist": 0,
      "elbow_L.flex": 8,
    };
    return {
      hints: {
        start,
        end: { ...start, "shoulder_R.elev": 130, "shoulder_R.plane": 85, "elbow_R.flex": 8, "clavicle_R.prot": 12 },
      },
      goals: [
        // "Take a small step forward on the side you are not training to adopt a staggered stance."
        ...plantFoot(body, "L", new Vector3(0.14, 0, 0.12), 0.12, 140),
        ...plantFoot(body, "R", new Vector3(-0.14, 0, -0.1), 0.2, 140),
        ...holdGrasp(body, grasp, ctx.live, { at: sleeve.length / 2 - FROM_TIP, weight: 80, align: 14, wrist: 0 }),
        onLandmineArc(body, grasp, landmine, RADIUS, 300),
        angleWithin(body, "wrist_R.flex", -15, 15, 60),
        angleWithin(body, "wrist_R.dev", -12, 12, 40),
        // The free arm hangs at the side.
        angleWithin(body, "elbow_L.flex", 3, 15, 30),
        angleWithin(body, "shoulder_L.elev", 6, 20, 60),
        angleWithin(body, "shoulder_L.plane", 60, 100, 30),
        lockAngle(body, "shoulder_L.twist", 0, 20),
        angleWithin(body, "wrist_L.flex", -10, 15, 30),
        within(({ frame }) => elbowForward(body, frame), -0.03, 0.6, 60),
        ...SIDES.flatMap((side) => [lockAngle(body, `knee_${side}.flex`, 5, 40), angleWithin(body, `ankle_${side}.inv`, -3, 3, 40)]),
        // "Keeping your knees and hips stationary": the staggered stance's hips are held where they start.
        lockAngle(body, "hip_L.flex", 6, 40),
        lockAngle(body, "hip_R.flex", -6, 40),
        lockAngle(body, "lumbar.flex", 0, 30),
        lockAngle(body, "thoracic.flex", 0, 20),
        ...["lumbar.twist", "thoracic.twist", "lumbar.bend", "thoracic.bend"].map((key) => lockAngle(body, key, 0, 20)),
        ...["neck.flex", "neck.twist", "neck.bend"].map((key) => lockAngle(body, key, 0, 20)),
      ],
      effort: true,
      steady: [(frame) => frame.pos[body.index.hip_L].y],
      keyGoals: {
        start: [within(({ frame }) => handForward(body, frame), 0.03, 0.12, 300), within(({ frame }) => elbowForward(body, frame), 0, 0.12, 200)],
        end: [angleWithin(body, "elbow_R.flex", 3, 12, 120), angleWithin(body, "shoulder_R.elev", 100, 116, 60), angleWithin(body, "shoulder_R.plane", 62, 80, 40)],
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => anchorPoint(body, frame, "grip_R").y,
      ground: "heel_R",
      props: loaded.props,
      propState: (frame) => loaded.states(barState(body, frame)),
      grasps: [grasp],
      grips: { L: "relaxed", R: "neutral" },
      loads: [{ anchor: "grip_R", share: 1, grip: "press", lever: lever() }],
      support: { kind: "standing" },
      tempo: hypertrophyTempo("toEnd"),
      phaseLabels: ["Press", "Top", "Lower", "Bottom"],
      required: solesOnFloor(),
      checks: [...checks, checkControlledLowering("While you do not need to perform an extremely slow lowering phase, you should be actively controlling the weight the entire time.", "toEnd")],
      cameraHint: { view: "Angle", azimuthDeg: -60, elevationDeg: 12 },
    };
  },
});
