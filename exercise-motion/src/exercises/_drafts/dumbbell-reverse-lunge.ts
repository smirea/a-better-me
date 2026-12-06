/**
 * Not in the library yet: the first stepping proof, replaced by the step-up. With the rear foot 68 cm back the weight
 * can't be over the front foot as the rear one leaves and lands without folding the front knee past what the catalog
 * allows, so it plateaued at 12 errors (front heel 1.3 cm off the floor, off balance by 4.9 cm, the trunk turning
 * back and forth). What it needs: dynamic balance in the timeline, as the carry.
 */
import { Vector3 } from "three";
import { anchorPoint, centerOfMass, sideSign, SIDES, type Body, type Frame } from "../../body";
import { everyFrame } from "../../checks";
import { footContact, type FormCheck, type RequiredContact, type Touch } from "../../exercise";
import { carryProp, graspProp } from "../../grasp";
import { deg } from "../../math";
import { dumbbellProp, propHandles } from "../../machines";
import { POSTURE_HINTS } from "../../postures";
import { composeExercise } from "../../scene";
import { holdShouldersSet } from "../_arms";
import { angleWithin, keepAbove, kneeOffFootLine, lockAngle, plantFootFlat, plantFootOnToeBreak, within, type Goal } from "../../solver";

const LOAD_KG = 14;
/** Feet hip width apart, each this far off the midline. */
const FOOT_X = 0.1;
/**
 * Where the rear foot's ball lands, behind the front heel: far enough back for the rear kneecap to reach the floor, and
 * near enough that the lifter can stand over the front foot as it lands, which at 80 cm he could not.
 */
const REAR_BALL_Z = -0.68;

const stand = POSTURE_HINTS.standing;

function torsoLean(body: Body, frame: Frame): number {
  const up = new Vector3(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(Math.atan2(up.z, up.y));
}

/** How far the hip bones tip off level, in degrees. */
function pelvisTilt(body: Body, frame: Frame): number {
  const across = new Vector3(1, 0, 0).applyQuaternion(frame.rot[body.index.pelvis]);
  return deg(Math.asin(Math.min(1, Math.abs(across.y))));
}

function frontThighAboveParallel(body: Body, frame: Frame): number {
  return frame.pos[body.index.hip_L].y - frame.pos[body.index.knee_L].y;
}

/** How far an arm, shoulder to grip, hangs off plumb, in degrees. */
function armOffPlumb(body: Body, frame: Frame, side: "L" | "R"): number {
  const arm = anchorPoint(body, frame, `grip_${side}`).sub(frame.pos[body.index[`shoulder_${side}`]]).normalize();
  return deg(Math.acos(Math.min(1, -arm.y)));
}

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

const sole = (side: "L" | "R", name: string): RequiredContact[] =>
  (["heel", "ballIn", "ballOut", "toe"] as const).map((part) => ({ label: `${name} ${part}`, anchor: `${part}_${side}`, surfaceY: 0 }));

const checks: FormCheck[] = [
  {
    id: "front-sole",
    label: "Front foot stays planted",
    cue: "While keeping the entire sole of one foot firmly planted on the ground, step backward with the other leg.",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) => Math.max(...["heel_L", "ballIn_L", "ballOut_L"].map((a) => Math.abs(anchorPoint(context.body, frame, a).y))) * 1000,
        12,
        " mm off the floor",
      ),
  },
  {
    id: "knee-tap",
    label: "Rear knee taps the ground",
    cue: "Allow your knees to bend as you lower your body in a controlled manner until you are able to tap the ground gently with the kneecap of your rear leg.",
    evaluate: ({ body, frames, bottom }) => {
      const gap = anchorPoint(body, frames[bottom], "kneeFront_R").y * 100;
      return { pass: gap <= 2.5 && gap >= -0.5, measured: `rear kneecap ${gap.toFixed(1)} cm above the floor at the bottom` };
    },
  },
  {
    id: "front-thigh-parallel",
    label: "Front thigh near parallel",
    cue: "At the end of the lowering phase, your front leg’s thigh should be close to parallel to the ground.",
    evaluate: ({ body, frames, bottom }) => {
      const above = frontThighAboveParallel(body, frames[bottom]) * 100;
      return { pass: above >= -5 && above <= 8, measured: `front hip ${above.toFixed(1)} cm above the knee at the bottom` };
    },
  },
  {
    id: "steps-back",
    label: "Steps back in a straight line",
    cue: "Strive to step backward in a straight line rather than stepping closer in toward the midline of your body.",
    evaluate: ({ body, frames, bottom }) => {
      const apart = (anchorPoint(body, frames[bottom], "heel_L").x - anchorPoint(body, frames[bottom], "forefoot_R").x) * 100;
      return { pass: apart >= 14 && apart <= 30, measured: `feet ${apart.toFixed(0)} cm apart across` };
    },
  },
  {
    id: "torso-upright",
    label: "Torso stays upright",
    cue: "Keep your torso in an upright position with your arms directed down toward the ground.",
    evaluate: (context) => everyFrame(context, (frame) => torsoLean(context.body, frame), 15, "° of forward lean"),
  },
  {
    id: "hips-level",
    label: "Hip bones stay level",
    cue: "Strive to keep the tops of your hip bones level with each other rather than letting the hip bone on the side of your back leg drop down.",
    evaluate: (context) => everyFrame(context, (frame) => pelvisTilt(context.body, frame), 6, "° of pelvic tilt"),
  },
  {
    id: "knees-over-feet",
    label: "Front knee stays over the foot",
    cue: "Keep your knees aligned with your feet rather than letting either knee cave inward relative to that side’s foot.",
    evaluate: (context) => everyFrame(context, (frame) => Math.abs(kneeOffFootLine(context.body, frame, "L")) * 100, 4, " cm off the foot line"),
  },
  {
    id: "arms-down",
    label: "Arms hang by the sides",
    cue: "Keep your torso upright, arms directed down toward the ground.",
    evaluate: (context) =>
      everyFrame(context, (_, a) => Math.max(deg(a["elbow_L.flex"]), deg(a["elbow_R.flex"])), 20, "° of elbow bend"),
  },
  {
    id: "stands-tall",
    label: "Returns to standing, feet together",
    cue: "Return to the starting position with your feet symmetrically hip-width apart and your torso fully upright.",
    evaluate: ({ body, frames }) => {
      let best = Infinity;
      for (const frame of frames) best = Math.min(best, Math.abs(anchorPoint(body, frame, "heel_R").z - anchorPoint(body, frame, "heel_L").z));
      return { pass: best <= 0.02, measured: `heels within ${(best * 100).toFixed(1)} cm of level front to back when standing` };
    },
  },
];

export const spec = composeExercise({
  id: "dumbbell-reverse-lunge",
  catalogId: "1a25c6f170d8802fb222d3b46b85b3c0",
  name: "Dumbbell Reverse Lunge",
  defaultLoadKg: LOAD_KG,
  loadUnit: "perSide",
  laterality: "asymmetrical",
  setup(body) {
    const handle = propHandles("prop-dumbbell").grip;
    const props = [dumbbellProp("dbL"), dumbbellProp("dbR")];
    const grasps = [graspProp("L", "dbL", handle), graspProp("R", "dbR", handle)];
    const arms = {
      "shoulder.elev": 8,
      "shoulder.plane": 10,
      "elbow.flex": 4,
      "forearm.pron": 0,
      "lumbar.flex": 0,
      "thoracic.flex": 0,
      "neck.flex": 0,
    };
    const upright = { ...stand, ...arms, "hip.abd": 3 };
    const split = {
      ...upright,
      "root.y": 0.9,
      "root.z": -0.12,
      "hip_L.flex": 25,
      "knee_L.flex": 10,
      "ankle_L.dorsi": 4,
      "hip_R.flex": -20,
      "knee_R.flex": 15,
      "ankle_R.dorsi": -15,
      "toes_R.ext": 40,
    };
    const bottom = {
      ...split,
      "root.y": 0.52,
      "root.z": -0.3,
      "root.pitch": 6,
      "hip_L.flex": 92,
      "knee_L.flex": 92,
      "ankle_L.dorsi": 14,
      "hip_R.flex": 0,
      "knee_R.flex": 95,
      "ankle_R.dorsi": -25,
      "toes_R.ext": 60,
    };
    const touches: Touch[] = [
      {
        name: "right foot",
        goals: plantFootFlat(body, "R", 0, new Vector3(-FOOT_X, 0, 0), 0.12, 300),
        contacts: [footContact("R")],
        required: sole("R", "Right"),
      },
      {
        name: "right toes",
        goals: plantFootOnToeBreak(body, "R", 0, new Vector3(-FOOT_X, 0, REAR_BALL_Z), 0.05, { weight: 300 }),
        contacts: [footContact("R", { points: ["forefoot", "toe"] })],
        required: [
          { label: "Right forefoot", anchor: "forefoot_R", surfaceY: 0 },
          { label: "Right toes", anchor: "toe_R", surfaceY: 0 },
        ],
      },
    ];
    // The rear foot lifts and lands with the weight over the front foot, which alone carries the lifter between. Through
    // a step it is held over the middle of that foot: least effort left it at the outer edge and near the heel, where
    // the swinging leg's own momentum tipped the centre of pressure off the foot.
    // Over the front foot with the rear foot this far back the knee folds deep; the ankle is kept short of its stop, or
    // the front heel lifted a centimetre and the base shrank to the ball of the foot.
    const overFront = [
      within(({ frame }) => centerOfMass(body, frame).z - anchorPoint(body, frame, "heel_L").z, 0.04, 0.14, 300),
      angleWithin(body, "ankle_L.dorsi", -5, 28, 60),
    ];
    const midFoot = (frame: Frame) =>
      ["heel_L", "ballIn_L", "ballOut_L"].reduce((sum, a) => sum.add(anchorPoint(body, frame, a)), new Vector3()).multiplyScalar(1 / 3);
    const stepping = [
      within(({ frame }) => centerOfMass(body, frame).x - midFoot(frame).x, -0.015, 0.015, 300),
      within(({ frame }) => centerOfMass(body, frame).z - midFoot(frame).z, -0.03, 0.03, 300),
    ];
    const tap = [
      within(({ frame }) => anchorPoint(body, frame, "kneeFront_R").y, 0.003, 0.02, 300),
      within(({ frame }) => frontThighAboveParallel(body, frame), -0.03, 0.06, 300),
    ];
    return {
      hints: { start: split, end: bottom },
      // Key 1 is the rep's deepest point, which the checks and renders read as its bottom; the loop starts with the
      // rear foot just down. A foot leaves and lands only where the front foot alone carries the lifter, and the steps
      // take 1.2 s: a whole leg swung a metre in 0.8 s threw the centre of pressure 12 cm off the front foot.
      waypoints: [
        { hints: split, touching: ["right toes"], goals: overFront, along: stepping, duration: 1.4, hold: 0, label: "Step back" },
        { hints: bottom, touching: ["right toes"], goals: tap, duration: 1.2, hold: 0.15, label: "Lower" },
        { hints: split, touching: ["right toes"], goals: overFront, duration: 1.1, hold: 0, label: "Rise" },
        { hints: upright, touching: ["right foot"], goals: [angleWithin(body, "knee_L.flex", 2, 8, 60)], along: stepping, duration: 1.2, hold: 0.35, label: "Step forward" },
      ],
      touches,
      goals: [
        ...plantFootFlat(body, "L", 0, new Vector3(FOOT_X, 0, 0), 0.12, 300),
        ...SIDES.flatMap((side) => [
          angleWithin(body, `elbow_${side}.flex`, 3, 10, 60),
          angleWithin(body, `shoulder_${side}.elev`, 0, 15, 60),
          within(({ frame }) => armOffPlumb(body, frame, side), 0, 12, 3),
          within(({ frame }) => anchorPoint(body, frame, `grip_${side}`).z - frame.pos[body.index[`shoulder_${side}`]].z, -0.01, 0.01, 300),
          angleWithin(body, `forearm_${side}.pron`, -15, 15, 40),
          // A hanging arm turns freely about its length, and left free it wound 80° in and back mid-lunge.
          angleWithin(body, `shoulder_${side}.twist`, -12, 12, 60),
          angleWithin(body, `wrist_${side}.flex`, -8, 8, 60),
          angleWithin(body, `wrist_${side}.dev`, -8, 8, 60),
        ]),
        atSides(body, 200),
        within(({ frame }) => kneeOffFootLine(body, frame, "L"), -0.03, 0.03, 300),
        // The kneecap may tap the floor; the knee itself stays off it.
        keepAbove(body, "knee_R", 0.064, 300),
        within(({ frame }) => pelvisTilt(body, frame), 0, 4, 3),
        within(({ frame }) => torsoLean(body, frame), -5, 12, 3),
        lockAngle(body, "lumbar.flex", 0, 16),
        lockAngle(body, "thoracic.flex", 0, 40),
        ...holdShouldersSet(body, SIDES),
        lockAngle(body, "neck.flex", 0, 8),
        lockAngle(body, "neck.twist", 0, 20),
        lockAngle(body, "neck.bend", 0, 20),
        lockAngle(body, "lumbar.twist", 0, 20),
        lockAngle(body, "thoracic.twist", 0, 20),
        // The weight goes over the front foot by the hips moving across, not the trunk bending or turning to it.
        lockAngle(body, "lumbar.bend", 0, 40),
        lockAngle(body, "thoracic.bend", 0, 40),
        within(({ frame }) => frame.pos[body.index.hip_L].z - frame.pos[body.index.hip_R].z, -0.03, 0.03, 300),
      ],
      effort: true,
      keyGoals: { start: [], end: [] },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => -frame.pos[body.index.hip_L].y,
      ground: "heel_L",
      props,
      propState: (frame) => props.map((prop) => carryProp(body, frame, prop, grasps)),
      grasps,
      loads: SIDES.map((side) => ({ anchor: `grip_${side}`, share: 1, grip: "hang" as const })),
      support: { kind: "standing", contacts: [footContact("L")], stance: "staggered" },
      required: sole("L", "Front"),
      checks,
      cameraHint: { view: "Side", azimuthDeg: 70, elevationDeg: 8, zoom: 1.15 },
    };
  },
});
