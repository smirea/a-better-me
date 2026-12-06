import { Vector3 } from "three";
import { anchorPoint, SIDES, type Body, type Frame, type PoseHints } from "../body";
import { everyFrame } from "../checks";
import { palmContact, type FormCheck } from "../exercise";
import { deg } from "../math";
import { dumbbellProp } from "../machines";
import type { PropState } from "../equipment";
import { composeExercise } from "../scene";
import { angleWithin, keepAbove, lockAngle, palmFlatOn, restOnPlane, within } from "../solver";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

const FLOOR = new Vector3();
const UP = new Vector3(0, 1, 0);
/**
 * The handle's centre from the knee joint, along the thigh and along the shank. The calf's capsule rides 3 cm up into
 * the crease and is 7 cm thick, so the handle sits on top of the calf against the back of the thigh.
 */
const UP_THIGH = 0.128;
const DOWN_SHANK = 0.07;

const seg = new Vector3();
/** How far the segment from joint `a` to joint `b` leans off vertical, in degrees. */
function offVertical(body: Body, frame: Frame, a: string, b: string): number {
  seg.subVectors(frame.pos[body.index[b]], frame.pos[body.index[a]]);
  return deg(Math.acos(Math.min(1, Math.abs(seg.y) / seg.length())));
}

/** How far the right thigh rises above pointing straight down, in degrees: 90 is level with the floor. */
const thighRaise = (body: Body, frame: Frame) => {
  seg.subVectors(frame.pos[body.index.knee_R], frame.pos[body.index.hip_R]);
  return deg(Math.acos(Math.max(-1, Math.min(1, -seg.y / seg.length()))));
};

const across = new Vector3();
/** The pelvis's roll off level, in degrees. */
function pelvisRoll(body: Body, frame: Frame): number {
  across.set(1, 0, 0).applyQuaternion(frame.rot[body.index.pelvis]);
  return deg(Math.asin(Math.max(-1, Math.min(1, across.y))));
}

const toHip = new Vector3();
const toAnkle = new Vector3();
/**
 * The dumbbell squeezed in the back of the right knee: its handle across the crease between the calf and the
 * hamstrings, along the knee's hinge, so it rides the knee wherever the leg goes.
 */
function inKneeCrease(body: Body, frame: Frame): PropState {
  const knee = frame.pos[body.index.knee_R];
  toHip.subVectors(frame.pos[body.index.hip_R], knee).normalize();
  toAnkle.subVectors(frame.pos[body.index.ankle_R], knee).normalize();
  const pos = toHip.multiplyScalar(UP_THIGH).addScaledVector(toAnkle, DOWN_SHANK).add(knee);
  const q = frame.rot[body.index.knee_R];
  return { pos: [pos.x, pos.y, pos.z], quat: [q.x, q.y, q.z, q.w] };
}

const cues = {
  knee: "drive your working side’s knee backward and upward in an arcing manner while keeping it bent by about 90 degrees.",
  still: "While motion occurs at your hip, the rest of your body should remain stationary throughout the exercise.",
  lower: "Reverse the movement in a controlled manner by lowering your leg to the starting position, where your thighs are aligned with each other.",
};

const checks: FormCheck[] = [
  {
    id: "knee-90",
    label: "Working knee stays bent about 90°",
    cue: cues.knee,
    evaluate: (context) => everyFrame(context, (_, a) => Math.abs(deg(a["knee_R.flex"]) - 90), 10, "° off 90"),
  },
  {
    id: "thigh-parallel",
    label: "Thigh rises to about parallel",
    cue: "people can commonly reach the point at which the thigh is approximately parallel to the ground.",
    evaluate: ({ body, frames, bottom }) => {
      const raise = thighRaise(body, frames[bottom]);
      return { pass: raise >= 75 && raise <= 100, measured: `thigh ${raise.toFixed(0)}° up from vertical at the top` };
    },
  },
  {
    id: "thighs-aligned",
    label: "Thighs aligned at the start",
    cue: cues.lower,
    evaluate: ({ body, frames, top }) => {
      const raise = thighRaise(body, frames[top]);
      return { pass: raise <= 10, measured: `right thigh ${raise.toFixed(0)}° off the left at the start` };
    },
  },
  {
    id: "body-still",
    label: "The rest of the body stays still",
    cue: cues.still,
    evaluate: (context) => {
      const spans = ["lumbar.flex", "lumbar.twist", "lumbar.bend", "hip_L.flex"].map((key) => {
        const values = context.angles.map((a) => deg(a[key]));
        return Math.max(...values) - Math.min(...values);
      });
      const worst = Math.max(...spans);
      return { pass: worst <= 5, measured: `the spine and the kneeling hip move at most ${worst.toFixed(1)}°` };
    },
  },
  {
    id: "limbs-vertical",
    label: "Upper arms and the kneeling thigh point straight down",
    cue: "In this “on all fours” position, your upper arms and thighs should be directed straight down such that they are approximately perpendicular to the ground.",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) =>
          Math.max(
            offVertical(context.body, frame, "hip_L", "knee_L"),
            ...SIDES.map((side) => offVertical(context.body, frame, `shoulder_${side}`, `elbow_${side}`)),
          ),
        10,
        "° off vertical",
      ),
  },
  {
    id: "elbows-straight",
    label: "Elbows stay straight",
    cue: "Position yourself on your palms, knees, and toes, with your elbows straight and your knees bent by about 90 degrees.",
    evaluate: (context) => everyFrame(context, (_, a) => Math.max(deg(a["elbow_L.flex"]), deg(a["elbow_R.flex"])), 8, "° of elbow bend"),
  },
  checkControlledLowering(cues.lower, "toEnd"),
];

export const spec = composeExercise({
  id: "weighted-donkey-kick",
  catalogId: "34b5c6f170d8805496beef327400434e",
  name: "Weighted Donkey Kick",
  defaultLoadKg: 5,
  loadUnit: "total",
  laterality: "unilateral",
  setup(body) {
    const props = [dumbbellProp("db")];
    const allFours: PoseHints = {
      "root.y": 0.5,
      "root.pitch": 76,
      "hip.flex": 76,
      "hip.abd": 3,
      "knee.flex": 90,
      "ankle.dorsi": 8,
      "toes.ext": 62,
      "shoulder.elev": 78,
      "shoulder.plane": 90,
      "elbow.flex": 2,
      "forearm.pron": 80,
      "neck.flex": 0,
      "lumbar.flex": 0,
      "thoracic.flex": 0,
    };
    const kicked: PoseHints = { ...allFours, "hip_R.flex": -12, "knee_R.flex": 90, "ankle_R.dorsi": 0, "toes_R.ext": 10 };
    const vertical = (a: string, b: string, weight: number) => within(({ frame }) => offVertical(body, frame, a, b), 0, 5, weight);
    return {
      hints: { start: allFours, end: kicked },
      goals: [
        ...SIDES.flatMap((side) => [
          ...palmFlatOn(body, side, 0.004, new Vector3(0, 0, 1), 120, 0),
          angleWithin(body, `elbow_${side}.flex`, 0, 6, 60),
          vertical(`shoulder_${side}`, `elbow_${side}`, 20),
        ]),
        restOnPlane(body, "kneecap_L", FLOOR, UP, 200, 0.004),
        // Up on the toes: the ball of the foot and the toe pads down, the toes bent back.
        restOnPlane(body, "forefoot_L", FLOOR, UP, 150, 0.004),
        // The toe pads' drawn skin bulges past their anchors, so the anchors rest a hair above the floor.
        ...["toe_L", "toeTip_L"].map((anchor) => restOnPlane(body, anchor, FLOOR, UP, 150, -0.002)),
        angleWithin(body, "toes_L.ext", 55, 70, 40),
        keepAbove(body, "shin_L", 0, 60),
        keepAbove(body, "heel_L", 0.03, 60),
        // The knees wider than the hips, so the dumbbell's left head clears the kneeling leg.
        within(({ frame }) => frame.pos[body.index.knee_L].x - frame.pos[body.index.knee_R].x, 0.27, 0.33, 200),
        within(({ frame }) => frame.pos[body.index.ankle_L].x - frame.pos[body.index.ankle_R].x, 0.27, 0.35, 200),
        // The hips stay level: the kicking thigh swings out from the hip, the pelvis doesn't tip to let it.
        within(({ frame }) => pelvisRoll(body, frame), -2, 2, 60),
        keepAbove(body, "kneecap_R", 0.015, 120),
        ...["toe_R", "toeTip_R", "secondToe_R", "forefoot_R", "heel_R"].map((anchor) => keepAbove(body, anchor, 0.015, 150)),
        within(({ frame }) => offVertical(body, frame, "hip_L", "knee_L"), 0, 8, 20),
        angleWithin(body, "knee_L.flex", 88, 104, 40),
        angleWithin(body, "knee_R.flex", 85, 95, 60),
        angleWithin(body, "hip_L.abd", 2, 10, 30),
        angleWithin(body, "hip_R.abd", 8, 16, 40),
        ...SIDES.flatMap((side) => [angleWithin(body, `hip_${side}.rot`, -5, 5, 30), angleWithin(body, `ankle_${side}.inv`, -5, 5, 40)]),
        ...["lumbar", "thoracic"].flatMap((segment) => [
          angleWithin(body, `${segment}.flex`, -3, 3, 40),
          angleWithin(body, `${segment}.twist`, -3, 3, 40),
          angleWithin(body, `${segment}.bend`, -3, 3, 40),
        ]),
        lockAngle(body, "neck.bend", 0, 30),
        lockAngle(body, "neck.twist", 0, 30),
        lockAngle(body, "neck.flex", 0, 40),
      ],
      effort: true,
      steady: [
        (frame) => frame.pos[body.index.pelvis].y,
        (frame) => frame.pos[body.index.pelvis].z,
        (frame) => frame.pos[body.index.pelvis].x,
        // The hands, the kneeling knee and the toes stay where they are planted.
        ...["palm_L", "palm_R", "kneecap_L", "toe_L"].flatMap((anchor) => [
          (frame: Frame) => anchorPoint(body, frame, anchor).x,
          (frame: Frame) => anchorPoint(body, frame, anchor).z,
        ]),
      ],
      keyGoals: {
        start: [within(({ frame }) => thighRaise(body, frame), 0, 4, 10)],
        end: [within(({ frame }) => thighRaise(body, frame), 80, 92, 10)],
      },
      stiffness: { default: 0.3, root: 0.3 },
      tempo: hypertrophyTempo("toEnd", 0.4),
      progress: (frame) => anchorPoint(body, frame, "kneecap_R").y,
      ground: "kneecap_L",
      props,
      propState: (frame) => [inKneeCrease(body, frame)],
      loads: [{ anchor: "kneeBack_R", share: 1, grip: "rest" }],
      grips: { L: "flat-floor", R: "flat-floor" },
      support: {
        kind: "planted",
        contacts: [palmContact("L"), palmContact("R"), { kind: "rest", anchors: ["kneecap_L"] }, { kind: "rest", anchors: ["forefoot_L", "toe_L", "toeTip_L"] }],
      },
      required: [
        ...SIDES.flatMap((side) => ["palmHeel", "palm", "knuckles"].map((p) => ({ label: `${side} ${p}`, anchor: `${p}_${side}`, surfaceY: 0 }))),
        { label: "Left knee", anchor: "kneecap_L", surfaceY: 0 },
        { label: "Left ball of the foot", anchor: "forefoot_L", surfaceY: 0 },
        { label: "Left toes", anchor: "toe_L", surfaceY: 0 },
      ],
      checks,
      cameraHint: { view: "Side", azimuthDeg: -90, elevationDeg: 10 },
    };
  },
});
