import { Vector3 } from "three";
import { anchorPoint, sideSign, SIDES, type Body, type Frame, type Side } from "../../body";
import { everyFrame } from "../../checks";
import { footContact, TOES_ONLY, type FormCheck, type RequiredContact, type Touch, type WaypointSpec } from "../../exercise";
import { carryProp, graspProp } from "../../grasp";
import { deg } from "../../math";
import { dumbbellProp, propHandles } from "../../machines";
import { POSTURE_HINTS } from "../../postures";
import { composeExercise } from "../../scene";
import { holdShouldersSet } from "../_arms";
import { angleWithin, keepAbove, kneeOffFootLine, lockAngle, plantFootFlat, within, type Goal } from "../../solver";

const LOAD_KG = 12;
/** Feet hip width apart, each this far off the midline: "an approximately hip-width stance". */
const FOOT_X = 0.1;
/**
 * One step, front heel to the next front heel. The foot left behind rolls onto its ball, 15 cm ahead of its heel, and
 * lands 68 cm behind the new front heel, the reverse lunge's split, where the rear kneecap reaches the floor.
 */
const STEP = 0.83;

const other = (side: Side): Side => (side === "L" ? "R" : "L");
const word = (side: Side) => (side === "L" ? "left" : "right");
const Word = (side: Side) => (side === "L" ? "Left" : "Right");

function torsoLean(body: Body, frame: Frame): number {
  const up = new Vector3(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(Math.atan2(up.z, up.y));
}

function pelvisTilt(body: Body, frame: Frame): number {
  const across = new Vector3(1, 0, 0).applyQuaternion(frame.rot[body.index.pelvis]);
  return deg(Math.asin(Math.min(1, Math.abs(across.y))));
}

const thighAboveParallel = (body: Body, frame: Frame, side: Side) =>
  frame.pos[body.index[`hip_${side}`]].y - frame.pos[body.index[`knee_${side}`]].y;

/** Each dumbbell hangs a hand's width outside its thigh, so the front thigh passes it at the bottom. */
function atSides(body: Body, weight: number): Goal {
  const grip = new Vector3();
  return ({ frame, push }) => {
    for (const side of SIDES) {
      anchorPoint(body, frame, `grip_${side}`, grip);
      push(weight * Math.min(0, sideSign(side) * (grip.x - frame.pos[body.index[`hip_${side}`]].x) - 0.2));
    }
  };
}

/** The lower of the two kneecaps, which is the rear one at the bottom of either side's lunge. */
const lowKnee = (body: Body, frame: Frame) => Math.min(...SIDES.map((side) => anchorPoint(body, frame, `kneeFront_${side}`).y));

const sole = (side: Side): RequiredContact[] =>
  (["heel", "ballIn", "ballOut", "toe"] as const).map((part) => ({ label: `${Word(side)} ${part}`, anchor: `${part}_${side}`, surfaceY: 0 }));

const checks: FormCheck[] = [
  {
    id: "knee-tap",
    label: "Rear knee taps the ground",
    cue: "allow your knees to bend as you lower your body in a controlled manner until you are able to tap the ground gently with the kneecap of your rear leg.",
    evaluate: ({ body, frames }) => {
      const gap = Math.min(...frames.map((frame) => lowKnee(body, frame))) * 100;
      return { pass: gap <= 2.5 && gap >= -0.5, measured: `rear kneecap ${gap.toFixed(1)} cm above the floor at the bottom` };
    },
  },
  {
    id: "front-thigh-parallel",
    label: "Front thigh near parallel",
    cue: "At the end of the lowering phase, your front leg’s thigh should be close to parallel to the ground.",
    evaluate: ({ body, frames }) => {
      const bottom = frames.reduce((low, frame, f) => (lowKnee(body, frame) < lowKnee(body, frames[low]) ? f : low), 0);
      const front = SIDES.reduce((a, b) => (thighAboveParallel(body, frames[bottom], a) < thighAboveParallel(body, frames[bottom], b) ? a : b));
      const above = thighAboveParallel(body, frames[bottom], front) * 100;
      return { pass: above >= -5 && above <= 8, measured: `front hip ${above.toFixed(1)} cm above the knee at the bottom` };
    },
  },
  {
    id: "torso-upright",
    label: "Torso stays upright",
    cue: "Keep your torso in an upright position and the top of your hip bones level with each other to the best of your ability.",
    evaluate: (context) => everyFrame(context, (frame) => Math.abs(torsoLean(context.body, frame)), 15, "° of lean"),
  },
  {
    id: "hips-level",
    label: "Hip bones stay level",
    cue: "Keep your torso in an upright position and the top of your hip bones level with each other to the best of your ability, rather than letting the hip bone on the side of your back leg drop down.",
    evaluate: (context) => everyFrame(context, (frame) => pelvisTilt(context.body, frame), 6, "° of pelvic tilt"),
  },
  {
    id: "arms-down",
    label: "Arms hang straight by the sides",
    cue: "Continue keeping your elbows straight and arms directed straight down by your sides, which you will do throughout the entire duration of your set.",
    evaluate: (context) =>
      everyFrame(context, (_, a) => Math.max(deg(a["elbow_L.flex"]), deg(a["elbow_R.flex"])), 20, "° of elbow bend"),
  },
];

export const spec = composeExercise({
  id: "dumbbell-walking-lunge",
  catalogId: "1a25c6f170d8804ab65df93459dda6d3",
  name: "Dumbbell Walking Lunge",
  defaultLoadKg: LOAD_KG,
  loadUnit: "perSide",
  laterality: "asymmetrical",
  setup(body) {
    const handle = propHandles("prop-dumbbell").grip;
    const props = [dumbbellProp("dbL"), dumbbellProp("dbR")];
    const grasps = [graspProp("L", "dbL", handle), graspProp("R", "dbR", handle)];
    const upright = {
      ...POSTURE_HINTS.standing,
      "shoulder.elev": 8,
      "shoulder.plane": 10,
      "elbow.flex": 4,
      "forearm.pron": 0,
      "lumbar.flex": 0,
      "thoracic.flex": 0,
      "neck.flex": 0,
      "hip.abd": 3,
    };
    /** Where `side`'s heel lands: the left one first, at the start of the loop, then the right a step on. */
    const heelZ = (side: Side) => (side === "L" ? 0 : STEP);
    const split = (front: Side) => {
      const rear = other(front);
      return {
        ...upright,
        "root.y": 0.9,
        "root.z": heelZ(front) - 0.12,
        [`hip_${front}.flex`]: 25,
        [`knee_${front}.flex`]: 10,
        [`ankle_${front}.dorsi`]: 4,
        [`hip_${rear}.flex`]: -20,
        [`knee_${rear}.flex`]: 15,
        [`ankle_${rear}.dorsi`]: -15,
        [`toes_${rear}.ext`]: 40,
      };
    };
    const bottom = (front: Side) => {
      const rear = other(front);
      return {
        ...split(front),
        "root.y": 0.52,
        "root.z": heelZ(front) - 0.3,
        "root.pitch": 6,
        [`hip_${front}.flex`]: 92,
        [`knee_${front}.flex`]: 92,
        [`ankle_${front}.dorsi`]: 14,
        [`hip_${rear}.flex`]: 0,
        [`knee_${rear}.flex`]: 95,
        [`ankle_${rear}.dorsi`]: -25,
        [`toes_${rear}.ext`]: 60,
      };
    };
    /** Standing on `stance`'s foot, the other knee driving through to step past it. */
    const passing = (stance: Side) => {
      const swing = other(stance);
      return {
        ...upright,
        "root.y": 0.93,
        "root.z": heelZ(stance) + 0.04,
        [`hip_${stance}.flex`]: 2,
        [`knee_${stance}.flex`]: 10,
        [`hip_${swing}.flex`]: 40,
        [`knee_${swing}.flex`]: 70,
        [`ankle_${swing}.dorsi`]: 5,
      };
    };
    const touches: Touch[] = SIDES.flatMap((side) => [
      {
        name: `${word(side)} foot`,
        goals: plantFootFlat(body, side, 0, new Vector3(sideSign(side) * FOOT_X, 0, heelZ(side)), 0.08, 300),
        contacts: [footContact(side)],
        required: sole(side),
      },
      {
        name: `${word(side)} toes`,
        goals: TOES_ONLY.map((part) => within(({ frame }) => anchorPoint(body, frame, `${part}_${side}`).y, 0, 0.006, 300)),
        contacts: [footContact(side, { points: TOES_ONLY })],
        required: [
          { label: `${Word(side)} forefoot`, anchor: `forefoot_${side}`, surfaceY: 0 },
          { label: `${Word(side)} toes`, anchor: `toe_${side}`, surfaceY: 0 },
        ],
        lift: 0.06,
      },
    ]);
    const tap = (front: Side): Goal[] => [
      within(({ frame }) => anchorPoint(body, frame, `kneeFront_${other(front)}`).y, 0.003, 0.02, 300),
      within(({ frame }) => thighAboveParallel(body, frame, front), -0.03, 0.06, 300),
      within(({ frame }) => kneeOffFootLine(body, frame, front), -0.03, 0.03, 300),
      angleWithin(body, `ankle_${front}.dorsi`, -5, 28, 60),
    ];
    const lunge = (front: Side): WaypointSpec[] => {
      const rear = other(front);
      const split3 = [`${word(front)} foot`, `${word(front)} toes`, `${word(rear)} toes`];
      return [
        // "You should perform steps 1 and 2 as a smooth and continuous movement": the foot lands moving and the lowering
        // slows out of it.
        { hints: split(front), touching: split3, duration: 0.45, hold: 0, ease: "in", label: `${Word(front)} step` },
        { hints: bottom(front), touching: split3, goals: tap(front), duration: 0.8, hold: 0.1, ease: "out", label: `${Word(front)} lower` },
        // "Strive to begin stepping forward as you are lunging up in a fluid manner."
        { hints: split(front), touching: split3, duration: 0.7, hold: 0, ease: "in", label: `${Word(front)} rise` },
        { hints: passing(front), touching: [`${word(front)} foot`, `${word(front)} toes`], duration: 0.45, hold: 0, ease: "linear", side: rear, label: `${Word(rear)} swing` },
      ];
    };
    return {
      hints: { start: split("L"), end: bottom("L") },
      waypoints: [...lunge("L"), ...lunge("R")],
      touches,
      travel: [0, 0, 2 * STEP],
      goals: [
        ...SIDES.flatMap((side) => [
          angleWithin(body, `elbow_${side}.flex`, 3, 10, 60),
          angleWithin(body, `shoulder_${side}.elev`, 0, 15, 60),
          within(({ frame }) => anchorPoint(body, frame, `grip_${side}`).z - frame.pos[body.index[`shoulder_${side}`]].z, -0.015, 0.015, 300),
          angleWithin(body, `forearm_${side}.pron`, -15, 15, 40),
          angleWithin(body, `shoulder_${side}.twist`, -12, 12, 60),
          angleWithin(body, `wrist_${side}.flex`, -8, 8, 60),
          angleWithin(body, `wrist_${side}.dev`, -8, 8, 60),
          angleWithin(body, `ankle_${side}.inv`, -4, 4, 60),
          keepAbove(body, `knee_${side}`, 0.064, 300),
        ]),
        atSides(body, 200),
        within(({ frame }) => pelvisTilt(body, frame), 0, 4, 3),
        within(({ frame }) => torsoLean(body, frame), -5, 10, 3),
        lockAngle(body, "lumbar.flex", 0, 16),
        lockAngle(body, "thoracic.flex", 0, 40),
        ...holdShouldersSet(body, SIDES),
        lockAngle(body, "neck.flex", 0, 8),
        lockAngle(body, "neck.twist", 0, 20),
        lockAngle(body, "neck.bend", 0, 20),
        lockAngle(body, "lumbar.twist", 0, 20),
        lockAngle(body, "thoracic.twist", 0, 20),
        lockAngle(body, "lumbar.bend", 0, 40),
        lockAngle(body, "thoracic.bend", 0, 40),
      ],
      effort: true,
      keyGoals: { start: [], end: [] },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => -frame.pos[body.index.pelvis].y,
      ground: "heel_L",
      props,
      propState: (frame) => props.map((prop) => carryProp(body, frame, prop, grasps)),
      grasps,
      loads: SIDES.map((side) => ({ anchor: `grip_${side}`, share: 1, grip: "hang" as const })),
      support: { kind: "standing", stance: "staggered" },
      required: [],
      checks,
      cameraHint: { view: "Side", azimuthDeg: 70, elevationDeg: 8, zoom: 1.1 },
    };
  },
});
