import { SIDES, type Body } from "../body";
import type { FormCheck } from "../exercise";
import { holdGrasp } from "../grasp";
import { checkFlatBack, checkNeutralNeck, plantBothFeet, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";
import { angleWithin, lockAngle, mirrored, within } from "../solver";
import {
  barCentre,
  barGrasp,
  barNear,
  barOnBack,
  barStaysOnBack,
  gripWidth,
  hipHinge,
  midfoot,
  shinLean,
  shinsVertical,
  smithCarriage,
  softKnees,
  soleContacts,
  solesPlanted,
  stack,
  stackedTop,
  torsoAngle,
  trunkLean,
} from "./_smith";

const LOAD_KG = 40;
const STANCE_X = 0.16;
/**
 * The heels sit this far behind the rails' plane, which puts the middle of the feet under the bar, a few centimetres
 * behind it. A free bar drifts forward over the toes as the torso tips; on vertical rails it can't, so with the
 * shins vertical and the knees soft the hips can only sit back so far behind a bar over the midfoot, and the
 * torso tips about 45° at most, against the near-horizontal torso of a free-bar good morning (docs/form/hinges.md).
 * The further back the feet, the further it goes.
 */
const HEEL_Z = -0.15;
const RAIL_Z = -0.03;
/** Somewhat wider than shoulder width, as for the squat. */
const GRIP = 0.39;
/** The free-bar squat's elbows-down, forearms-up arm. */
const ARM = {
  "clavicle.prot": -22,
  "clavicle.elev": -4,
  "shoulder.elev": 36,
  "shoulder.plane": -37,
  "shoulder.twist": -80,
  "elbow.flex": 140,
  "forearm.pron": 6,
  "wrist.flex": -70,
  "wrist.dev": -5,
} as const;
const TOP_BAR = 1.41;
const BOTTOM_BAR = 1.27;

/** The safety stops sit at the bottom of the hinge, where a lifter can tap them. */
const machine = smithCarriage({ pos: [0, 0, RAIL_Z], safetyY: BOTTOM_BAR - 0.08 });

const checks = (body: Body): FormCheck[] => [
  barStaysOnBack("Keep the bar on your upper back throughout your set."),
  {
    id: "feet-under-bar",
    label: "Middle of the feet under the bar",
    cue: "Position the middle of your feet under the bar in an approximately shoulder-width to hip-width stance with your toes pointing straight ahead or slightly out to the sides.",
    evaluate: (context) => {
      const off = (barCentre(context, context.top).z - midfoot(body, context.frames[context.top]).z) * 100;
      return { pass: Math.abs(off) <= 4, measured: `bar ${off.toFixed(1)} cm from over the middle of the feet` };
    },
  },
  // Upright over a bar held above the midfoot, the knees are all but straight at the top: the cue is that they are
  // never locked and only mildly bent at the bottom.
  softKnees(
    "Most of the motion should come from your hips, and your shins should remain in a vertical position throughout your set, but you should not keep your knees fully straightened.",
    3,
  ),
  shinsVertical("Most of the motion should come from your hips, and your shins should remain in a vertical position throughout your set"),
  hipHinge("Most of the motion should come from your hips"),
  {
    id: "toward-horizontal",
    label: "Torso tips toward horizontal",
    cue: "While you hinge at your hips, the bar will naturally descend, and your torso will transition to an angle that is closer to horizontal.",
    evaluate: ({ frames, bottom }) => {
      const lean = torsoAngle(body, frames[bottom]);
      // As far as vertical rails and a bar over the midfoot let it go (see `HEEL_Z`).
      return { pass: lean >= 43, measured: `torso ${lean.toFixed(0)}° forward of vertical at the bottom` };
    },
  },
  solesPlanted("Keep the soles of your feet fully planted on the ground the entire time."),
  stackedTop(
    "Once you have returned to the starting position, you should be able to draw a straight line from your shoulders through your hips to the middle of your feet when viewed from the side.",
  ),
  gripWidth(
    "grip-width",
    "Grip somewhat wider than the shoulders",
    "Grasp each side of the bar with a somewhat wider than shoulder-width grip that feels comfortable to you.",
    0.05,
    0.3,
  ),
  checkNeutralNeck("Your neck should similarly be near a neutral position, like when you are normally looking straight ahead."),
  checkFlatBack("Avoid rounding your lower back as you keep your lower back mildly arched or flat throughout the exercise.", 8),
];

const stand = POSTURE_HINTS.standing;

export const spec = composeExercise({
  id: "smith-machine-good-morning",
  catalogId: "1a35c6f170d8808fa1c6e81741d5a44b",
  name: "Smith Machine Good Morning",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  machines: machine,
  setup(body, ctx) {
    const grasps = [barGrasp(machine, "L"), barGrasp(machine, "R")];
    const tall = {
      ...stand,
      "root.z": -0.04,
      "root.pitch": 2,
      "hip.flex": 4,
      "hip.abd": 6,
      "knee.flex": 8,
      "lumbar.flex": -2,
      "thoracic.flex": -2,
      "neck.flex": 0,
      ...ARM,
    };
    return {
      hints: {
        start: tall,
        end: { ...tall, "root.z": -0.34, "root.y": 0.84, "root.pitch": 48, "hip.flex": 75, "knee.flex": 24, "neck.flex": 4 },
      },
      extras: 1,
      extraStart: [TOP_BAR],
      goals: [
        ...plantBothFeet(body, STANCE_X, HEEL_Z, 0.15, 0, 140),
        mirrored(body, 40),
        barOnBack(body, RAIL_Z, 300),
        ...SIDES.flatMap((side) => [
          ...holdGrasp(body, grasps[side === "L" ? 0 : 1], ctx.live, {
            at: side === "L" ? GRIP : -GRIP,
            style: "overhand",
            weight: 80,
            align: 3,
            wrist: 0,
          }),
          // The elbows stay down along the back, holding the bar to it. With the torso tipped, the cheapest place for
          // a hanging arm is under it, which swung the elbows over the head and twisted the shoulders past their stops.
          angleWithin(body, `shoulder_${side}.elev`, 28, 60, 60),
          // Shoulder blades set down and back under the bar, not shrugged up to reach it as the torso tips.
          angleWithin(body, `clavicle_${side}.elev`, -10, 6, 60),
          angleWithin(body, `knee_${side}.flex`, 4, 28, 60),
          within(({ frame }) => shinLean(body, frame, side), -0.045, 0.03, 300),
        ]),
        lockAngle(body, "lumbar.flex", -2, 22),
        lockAngle(body, "thoracic.flex", -2, 20),
        lockAngle(body, "neck.flex", 2, 8),
      ],
      effort: true,
      keyGoals: {
        start: [
          ...SIDES.map((side) => angleWithin(body, `hip_${side}.flex`, 0, 20, 60)),
          ...SIDES.map((side) => lockAngle(body, `knee_${side}.flex`, 7, 60)),
          within(({ frame }) => stack(body, frame).hipCm, 0, 3, 3),
          // Not leaning back: the shoulders no further behind the hips than the check allows.
          within(({ frame }) => stack(body, frame).behindCm, -8, 0, 3),
        ],
        // Down as far as the hips can sit back behind a bar held over the midfoot (see `HEEL_Z`): the hamstrings would
        // let a free bar go to near horizontal, so the rails, not flexibility, set the end of this range.
        end: [within(({ frame }) => torsoAngle(body, frame), 45, 70, 300), barNear(body, BOTTOM_BAR)],
      },
      stiffness: { default: 0.3, root: 0.3 },
      tempo: hypertrophyTempo("toStart"),
      progress: (frame) => -anchorY(body, frame),
      ground: "heel_L",
      grasps,
      loads: [{ anchor: "traps", share: 1, grip: "rest" }],
      // The bar can't travel forward over the toes as a free bar does when the torso tips, so with the hips sitting
      // back the lifter's weight goes behind the feet and the rails hold the bar where it is.
      support: { kind: "standing", rail: true, leanOnRails: true },
      required: soleContacts(),
      checks: [...checks(body), checkControlledLowering("While allowing your knees to bend mildly, sit your buttocks backward to hinge at your hips through your available range of motion in a controlled manner.", "toStart")],
      cameraHint: { view: "Back", azimuthDeg: -140, elevationDeg: 14, zoom: 1.15 },
    };
  },
});

function anchorY(body: Body, frame: Parameters<typeof trunkLean>[1]) {
  return frame.pos[body.index.thoracic].y;
}
