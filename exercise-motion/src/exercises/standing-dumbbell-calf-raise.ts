import { Vector3 } from "three";
import { anchorPoint, SIDES, sideSign, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { carryProp, graspProp } from "../grasp";
import { deg } from "../math";
import { dumbbellProp, propHandles } from "../machines";
import { POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";
import { angleWithin, lockAngle, mirrored, plantFootOnToeBreak, within, type Goal } from "../solver";

const LOAD_KG = 20;
/** Balls of the feet this far either side of the midline: a shoulder-width stance. */
const STANCE_X = 0.17;
const BALL_Z = 0.1;
const TOE_OUT = 0.12;

const stand = POSTURE_HINTS.standing;

/** How far the torso leans off vertical, in degrees, either way. */
function trunkTilt(body: Body, frame: Frame): number {
  const up = new Vector3(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(Math.acos(Math.min(1, up.y)));
}

const heelHeight = (body: Body, frame: Frame, side: Side) => anchorPoint(body, frame, `heel_${side}`).y;

/** Keeps each handle beside its thigh, outside the leg's face, so the dumbbells hang at the lifter's sides. */
function atSides(body: Body, weight: number): Goal {
  const grip = new Vector3();
  const hip = new Vector3();
  return ({ frame, push }) => {
    for (const side of SIDES) {
      anchorPoint(body, frame, `grip_${side}`, grip);
      hip.copy(frame.pos[body.index[`hip_${side}`]]);
      push(weight * Math.min(0, sideSign(side) * (grip.x - hip.x) - 0.17));
    }
  };
}

/** Keeps each foot pointing the way it was planted: the toe break alone leaves the heel free to swing in or out. */
function feetStraight(body: Body, weight: number): Goal {
  const heel = new Vector3();
  const ball = new Vector3();
  return ({ frame, push }) => {
    for (const side of SIDES) {
      anchorPoint(body, frame, `heel_${side}`, heel);
      anchorPoint(body, frame, `forefoot_${side}`, ball).sub(heel).setY(0).normalize();
      push(weight * (ball.x - sideSign(side) * Math.sin(TOE_OUT)));
    }
  };
}

const checks: FormCheck[] = [
  {
    id: "heels-down",
    label: "Heels start on the ground",
    cue: "After your heels touch the ground, alternate between raising and lowering your heels until you have completed your set.",
    evaluate: ({ body, frames, top }) => {
      const worst = Math.max(...SIDES.map((side) => heelHeight(body, frames[top], side)));
      return { pass: worst <= 0.006, measured: `heels ${(worst * 1000).toFixed(0)} mm off the floor at the bottom` };
    },
  },
  {
    id: "full-raise",
    label: "Heels rise through the ankles' range",
    cue: "Raise your heels into the air through the available range of motion of your ankles",
    evaluate: ({ angles, bottom }) => {
      const plantar = -Math.max(deg(angles[bottom]["ankle_L.dorsi"]), deg(angles[bottom]["ankle_R.dorsi"]));
      return { pass: plantar >= 30, measured: `ankles plantarflex ${plantar.toFixed(0)}° at the top` };
    },
  },
  {
    id: "knees-straight",
    label: "Knees stay straight",
    cue: "Raise your heels into the air through the available range of motion of your ankles while keeping your knees straight and your trunk upright.",
    evaluate: (context) =>
      everyFrame(context, (_, a) => Math.max(deg(a["knee_L.flex"]), deg(a["knee_R.flex"])), 10, "° of knee bend"),
  },
  {
    id: "trunk-upright",
    label: "Trunk stays upright",
    cue: "Raise your heels into the air through the available range of motion of your ankles while keeping your knees straight and your trunk upright.",
    evaluate: (context) => everyFrame(context, (frame) => trunkTilt(context.body, frame), 10, "° of trunk lean"),
  },
  {
    id: "elbows-straight",
    label: "Elbows stay extended",
    cue: "Pick up a pair of dumbbells and stand upright with approximately a shoulder width stance while holding the dumbbells at your sides with extended elbows.",
    evaluate: (context) =>
      everyFrame(context, (_, a) => Math.max(deg(a["elbow_L.flex"]), deg(a["elbow_R.flex"])), 12, "° of elbow bend"),
  },
  {
    id: "shoulder-stance",
    label: "Shoulder-width stance",
    cue: "Pick up a pair of dumbbells and stand upright with approximately a shoulder width stance while holding the dumbbells at your sides with extended elbows.",
    evaluate: ({ body, frames, top }) => {
      const feet = anchorPoint(body, frames[top], "forefoot_L").x - anchorPoint(body, frames[top], "forefoot_R").x;
      const shoulders = frames[top].pos[body.index.shoulder_L].x - frames[top].pos[body.index.shoulder_R].x;
      const ratio = feet / shoulders;
      return { pass: ratio >= 0.8 && ratio <= 1.3, measured: `feet ${(ratio * 100).toFixed(0)}% of shoulder width` };
    },
  },
  {
    id: "upright-bottom",
    label: "Stands upright at the bottom",
    cue: "Pick up a pair of dumbbells and stand upright with approximately a shoulder width stance while holding the dumbbells at your sides with extended elbows.",
    evaluate: ({ angles, top }) => {
      const ankle = Math.max(deg(angles[top]["ankle_L.dorsi"]), deg(angles[top]["ankle_R.dorsi"]));
      const hip = Math.max(Math.abs(deg(angles[top]["hip_L.flex"])), Math.abs(deg(angles[top]["hip_R.flex"])));
      return { pass: ankle <= 8 && hip <= 6, measured: `ankles ${ankle.toFixed(0)}° dorsiflexed, hips ${hip.toFixed(0)}° off straight at the bottom` };
    },
  },
  {
    id: "body-rise",
    label: "The body rises through the ankles' range",
    cue: "Raise your heels into the air through the available range of motion of your ankles",
    evaluate: ({ body, frames, top, bottom }) => {
      const rise = Math.min(...SIDES.map((side) => frames[bottom].pos[body.index[`ankle_${side}`]].y - frames[top].pos[body.index[`ankle_${side}`]].y)) * 100;
      return { pass: rise >= 7, measured: `ankles rise ${rise.toFixed(1)} cm` };
    },
  },
  {
    id: "knees-straight-lowering",
    label: "Knees stay straight on the way down",
    cue: "In a controlled manner, allow your heels to descend toward the ground while continuing to keep your knees straight.",
    evaluate: (context) =>
      everyFrame(context, (_, a) => Math.max(deg(a["knee_L.flex"]), deg(a["knee_R.flex"])), 10, "° of knee bend"),
  },
];

export const spec = composeExercise({
  id: "standing-dumbbell-calf-raise",
  catalogId: "1a15c6f170d880ec9256cb5ba349d32d",
  name: "Standing Dumbbell Calf Raise",
  defaultLoadKg: LOAD_KG,
  loadUnit: "perSide",
  setup(body) {
    const handle = propHandles("prop-dumbbell").grip;
    const props = [dumbbellProp("dbL"), dumbbellProp("dbR")];
    const grasps = [graspProp("L", "dbL", handle), graspProp("R", "dbR", handle)];
    const tall = {
      ...stand,
      "hip.abd": 6,
      "knee.flex": 2,
      "ankle.dorsi": 2,
      "toes.ext": 0,
      "shoulder.elev": 10,
      "shoulder.plane": 10,
      "elbow.flex": 4,
      "forearm.pron": 0,
      "lumbar.flex": 0,
      "thoracic.flex": 0,
      "neck.flex": 0,
    };
    return {
      hints: {
        start: tall,
        end: { ...tall, "root.y": stand["root.y"] + 0.09, "root.z": 0.04, "ankle.dorsi": -38, "toes.ext": 45 },
      },
      goals: [
        ...SIDES.flatMap((side) => [
          ...plantFootOnToeBreak(body, side, 0, new Vector3(sideSign(side) * STANCE_X, 0, BALL_Z), TOE_OUT, { weight: 140 }),
          angleWithin(body, `knee_${side}.flex`, 0, 6, 60),
          angleWithin(body, `elbow_${side}.flex`, 0, 8, 60),
          angleWithin(body, `forearm_${side}.pron`, -15, 15, 40),
        ]),
        atSides(body, 200),
        feetStraight(body, 100),
        mirrored(body, 40),
        lockAngle(body, "lumbar.flex", 0, 16),
        lockAngle(body, "thoracic.flex", 0, 14),
        lockAngle(body, "neck.flex", 0, 8),
      ],
      effort: true,
      keyGoals: {
        // Standing upright at the bottom: the shins near vertical, not the whole body tipped forward over the toes.
        start: SIDES.flatMap((side) => [
          within(({ frame }) => heelHeight(body, frame, side), 0, 0.003, 400),
          angleWithin(body, `ankle_${side}.dorsi`, 0, 6, 80),
          angleWithin(body, `hip_${side}.flex`, -4, 4, 60),
        ]),
        // "Through the available range of motion of your ankles": the last tenth of plantarflexion before the stop.
        end: SIDES.map((side) => angleWithin(body, `ankle_${side}.dorsi`, -42, -36, 80)),
      },
      stiffness: { default: 0.3, root: 0.3 },
      tempo: hypertrophyTempo("toEnd"),
      progress: (frame) => anchorPoint(body, frame, "heel_L").y,
      ground: "forefoot_L",
      props,
      propState: (frame) => props.map((prop) => carryProp(body, frame, prop, grasps)),
      grasps,
      loads: [
        { anchor: "grip_L", share: 1, grip: "hang" },
        { anchor: "grip_R", share: 1, grip: "hang" },
      ],
      // A calf raise rides on the balls of the feet; the heels only touch down at the bottom and carry nothing.
      support: {
        kind: "standing",
        contacts: SIDES.map((side) => ({ kind: "rest", anchors: ["ballIn", "ballOut", "forefoot", "toe"].map((p) => `${p}_${side}`) })),
      },
      required: SIDES.flatMap((side) =>
        (["forefoot", "toe"] as const).map((part) => ({
          label: `${side === "L" ? "Left" : "Right"} ${part}`,
          anchor: `${part}_${side}`,
          surfaceY: 0,
        })),
      ),
      phaseLabels: ["Raise", "Top", "Lower", "Bottom"],
      checks: [...checks, checkControlledLowering("In a controlled manner, allow your heels to descend toward the ground while continuing to keep your knees straight.", "toEnd")],
      cameraHint: { view: "Side" },
    };
  },
});
