import { Vector3 } from "three";
import { anchorPoint, SIDES, type Body, type Frame } from "../body";
import { everyFrame } from "../checks";
import { footContact, type Contact, type FormCheck, type RequiredContact } from "../exercise";
import { deg } from "../math";
import { stabilityBallProp } from "../machines";
import { checkFeetPlanted, PAD_RESTING, plantBothFeet } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, mirrored, restOnBall, within } from "../solver";
import {
  ARM_HINTS,
  both,
  checkHandsOnHead,
  checkJointStill,
  checkSpineCurls,
  curlArmPlan,
  handsBehindHead,
  heldOnFloor,
  neckSquare,
  pelvisHeld,
  sideName,
} from "./_g01-curl-common";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

const RADIUS = 0.325;
/** The canonical 0.65 m ball on the floor, a little behind the hips so the lower back and pelvis lie over its top. */
const CENTER = new Vector3(0, RADIUS, -0.08);
const STANCE_X = 0.12;
/** Knees bent about 90° with the shins upright: the heels under the knees. */
const HEEL_Z = 0.6;
/** What lies on the ball all through the rep: the backs of the hip bones and the lower back. */
const ON_BALL = ["glute_L", "glute_R", "beltBack", "lowBack"];
/** The ball gives under the body like a firm pad. */
const BALL_GIVE = { ...PAD_RESTING, glutes: 0.042, back: 0.04 };

const offBall = (body: Body, frame: Frame, anchor: string) => anchorPoint(body, frame, anchor).distanceTo(CENTER) - RADIUS;

/** How far the chest's outward normal points off the line to the middle point between the knees, in degrees. */
function laserOffKnees(body: Body, frame: Frame) {
  const chest = anchorPoint(body, frame, "chestFront");
  const knees = anchorPoint(body, frame, "kneeFront_L").add(anchorPoint(body, frame, "kneeFront_R")).multiplyScalar(0.5);
  const out = new Vector3(0, 0, 1).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(out.angleTo(knees.sub(chest)));
}

const checks = (body: Body): FormCheck[] => [
  checkSpineCurls("To train your abs dynamically, you should be intentionally rounding your back, since this motion is performed by contraction of your abs.", 45),
  {
    id: "hips-on-ball",
    label: "Hip bones and lower back stay on the ball",
    cue: "Once you feel that you can no longer curl your lower and middle back while keeping your hip bones and lower back against the ball, you have reached your end range.",
    evaluate: (context) => everyFrame(context, (frame) => Math.max(...ON_BALL.map((a) => offBall(body, frame, a))) * 100, 2, " cm off the ball"),
  },
  {
    id: "blades-above",
    label: "Shoulder blades above the ball at the top",
    cue: "In this position, your shoulder blades should be above the ball.",
    evaluate: ({ frames, bottom }) => {
      const up = Math.min(...SIDES.map((side) => offBall(body, frames[bottom], `blade_${side}`))) * 100;
      return { pass: up >= 8, measured: `shoulder blades ${up.toFixed(0)} cm off the ball at the top` };
    },
  },
  {
    id: "laser-to-knees",
    label: "Chest points toward the knees at the top",
    cue: "You can imagine that a laser beam is shooting out from the middle of your chest, and you are trying to point that closer toward the middle point between your knees.",
    evaluate: ({ frames, top, bottom }) => {
      const start = laserOffKnees(body, frames[top]);
      const end = laserOffKnees(body, frames[bottom]);
      return { pass: end <= start - 30, measured: `chest points ${start.toFixed(0)}° off the knees at the start, ${end.toFixed(0)}° at the top` };
    },
  },
  checkFeetPlanted("Keep your feet planted on the ground and your lower body stationary throughout the set."),
  checkJointStill("lower-body-still", "Lower body stationary", "Keep your feet planted on the ground and your lower body stationary throughout the set.", "hip.flex", 8),
  checkHandsOnHead("Place the fingertips of each hand lightly in contact with the sides of the back of your head as your upper arms and elbows are directed out away from your sides. Maintain this arm position throughout your set."),
  checkControlledLowering("Reverse the movement by uncurling your back in a controlled manner as you lower your upper back to the ball.", "toEnd"),
];

export const spec = composeExercise({
  id: "stability-ball-crunch",
  catalogId: "2a25c6f170d88080a2efd70028c576e7",
  name: "Stability Ball Crunch",
  defaultLoadKg: 0,
  loadUnit: "total",
  setup(body) {
    const arched = {
      "root.y": 0.54,
      "root.z": 0.24,
      "root.pitch": -58,
      "hip.flex": 30,
      "hip.abd": 6,
      "knee.flex": 90,
      "ankle.dorsi": 5,
      "lumbar.flex": -18,
      "thoracic.flex": -6,
      "neck.flex": 4,
      ...ARM_HINTS["behind-head"],
    };
    const ball = stabilityBallProp("ball");
    const curve = { center: CENTER.toArray(), radius: RADIUS } as Contact["curve"];
    const arm = curlArmPlan(body, "behind-head");
    const contacts: Contact[] = [
      { kind: "rest", anchors: ON_BALL, curve },
      { kind: "rest", anchors: both("blade"), curve },
      footContact("L"),
      footContact("R"),
    ];
    const required: RequiredContact[] = SIDES.map((side) => ({ label: `${sideName(side)} heel`, anchor: `heel_${side}`, surfaceY: 0 }));
    return {
      hints: { start: arched, end: { ...arched, "lumbar.flex": 10, "thoracic.flex": 28, "neck.flex": 8 } },
      goals: [
        ...ON_BALL.map((anchor) => restOnBall(body, anchor, CENTER, RADIUS, 60, 0.015)),
        // The upper back and the head drape over the ball without sinking into it: the chest's skin bulges past the
        // shoulder-blade anchors, and the head clears it.
        ...[...both("blade"), "upperBack"].map((anchor) => within(({ frame }) => offBall(body, frame, anchor), 0.012, 1, 200)),
        ...["skullBack", "headBack"].map((anchor) => within(({ frame }) => offBall(body, frame, anchor), 0.05, 2, 200)),
        ...plantBothFeet(body, STANCE_X, HEEL_Z, 0.1, 0, 200),
        ...SIDES.flatMap((side) => [
          angleWithin(body, `knee_${side}.flex`, 80, 100, 40),
          angleWithin(body, `hip_${side}.abd`, 3, 10, 40),
          angleWithin(body, `hip_${side}.rot`, -6, 6, 40),
        ]),
        ...handsBehindHead(body),
        ...neckSquare(body),
        angleWithin(body, "neck.flex", -2, 12, 40),
        ...["lumbar", "thoracic"].flatMap((level) => [angleWithin(body, `${level}.bend`, -2, 2, 40), angleWithin(body, `${level}.twist`, -2, 2, 40)]),
        mirrored(body, 40),
      ],
      effort: true,
      keyGoals: {
        // Arched back over the ball, the upper back lying on it.
        start: [
          ...SIDES.map((side) => within(({ frame }) => offBall(body, frame, `blade_${side}`), 0.012, 0.025, 200)),
          angleWithin(body, "lumbar.flex", -20, -10, 40),
          angleWithin(body, "thoracic.flex", -6, 2, 40),
        ],
        end: [
          angleWithin(body, "lumbar.flex", 6, 15, 40),
          angleWithin(body, "thoracic.flex", 24, 32, 40),
          ...SIDES.map((side) => within(({ frame }) => offBall(body, frame, `blade_${side}`), 0.1, 0.3, 200)),
        ],
      },
      // The lower body stays where it is: the pelvis on the ball and the feet on the floor.
      steady: [...pelvisHeld(body), ...heldOnFloor(body, both("heel")), ...arm.steady],
      stiffness: { default: 0.3, root: 0.3 },
      tempo: hypertrophyTempo("toEnd"),
      progress: (frame) => anchorPoint(body, frame, "upperBack").y,
      ground: "heel_L",
      props: [ball],
      propState: () => [{ pos: CENTER.toArray(), quat: [0, 0, 0, 1] }],
      contacts: { "ball.": BALL_GIVE },
      grips: arm.grips,
      loads: [],
      support: { kind: "planted", contacts },
      required,
      phaseLabels: ["Curl up", "Top", "Lower", "Arched"],
      checks: checks(body),
      cameraHint: { view: "Side", azimuthDeg: -70, elevationDeg: 15 },
    };
  },
});
