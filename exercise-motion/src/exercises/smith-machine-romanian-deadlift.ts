import { Vector3 } from "three";
import { anchorPoint, SIDES, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { holdGrasp } from "../grasp";
import { deg } from "../math";
import { checkFlatBack, checkNeutralNeck, plantBothFeet, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";
import { angleWithin, lockAngle, mirrored, within } from "../solver";
import {
  barCentre,
  barGrasp,
  barNear,
  elbowsStraight,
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
} from "./_smith";

const LOAD_KG = 60;
const STANCE_X = 0.12;
const HEEL_Z = -0.12;
/** The rails' plane, over the middle of the feet: about an inch in front of the standing shins. */
const RAIL_Z = 0.01;
/** Hands about shoulder width: just outside the thighs, so the arms hang straight down to the bar. */
const GRIP = 0.23;
/** The nearest the bar comes to the front of the legs, in metres: just clear of the skin. */
const CLEAR_OF_LEG = 0.02;
/** How far off the thigh's axis the hand sits with the bar against the front of the thigh. */
const AGAINST_THIGH = 0.15;
const TOP_BAR = 0.72;
const BOTTOM_BAR = 0.31;

const machine = smithCarriage({ pos: [0, 0, RAIL_Z], safetyY: 0.2 });

/** How far in front of the shins and thighs the bar's shaft sits, in metres. Positive is clear of the legs. */
function barLead(body: Body, frame: Frame, barZ: number, side: Side): number {
  const shin = anchorPoint(body, frame, `shinFront_${side}`);
  const thigh = anchorPoint(body, frame, `thighFront_${side}`);
  return barZ - Math.max(shin.z, thigh.z);
}

/** Angle between each upper arm's line (shoulder to grip) and the bar, in degrees. */
function armToBar(body: Body, frame: Frame, side: Side): number {
  const shoulder = frame.pos[body.index[`shoulder_${side}`]];
  const arm = new Vector3().subVectors(anchorPoint(body, frame, `grip_${side}`), shoulder).normalize();
  return deg(Math.acos(Math.abs(arm.x)));
}

const checks = (body: Body): FormCheck[] => [
  elbowsStraight("Continue keeping your elbows straight with the bar just in front of your legs."),
  {
    id: "close-to-legs",
    label: "Bar stays against the legs",
    cue: "Avoid letting the bar drift forward away from you, which may be more likely to occur if you think about “bending over” rather than “sitting back.”",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame, _angles, index) => {
          const z = barCentre(context, index).z;
          return Math.max(...SIDES.map((side) => barLead(body, frame, z, side))) * 100;
        },
        8,
        " cm in front of the legs",
      ),
  },
  shinsVertical("Most of the motion should come from your hips, and your shins should remain vertical throughout your set"),
  softKnees(
    "While allowing your knees to bend mildly, sit your buttocks backward to hinge at your hips in a controlled manner as you keep your lower back flat, chest up, and core braced.",
  ),
  {
    id: "below-knees",
    label: "Bar passes below the knees",
    cue: "Lifters with normal flexibility can typically lower the bar at least below their knees",
    evaluate: (context) => {
      const frame = context.frames[context.bottom];
      const bar = barCentre(context, context.bottom).y;
      const gap = Math.min(...SIDES.map((side) => frame.pos[body.index[`knee_${side}`]].y - bar)) * 100;
      return { pass: gap >= 0, measured: `bar finishes ${gap.toFixed(1)} cm below the knees` };
    },
  },
  {
    id: "to-end-range",
    label: "Hinges to the hamstrings' end range",
    cue: "Continue hinging at your hips through the full range of motion in which you can comfortably move.",
    evaluate: ({ body, frames, angles, bottom }) => {
      const hip = Math.min(deg(angles[bottom]["hip_L.flex"]), deg(angles[bottom]["hip_R.flex"]));
      const lean = torsoAngle(body, frames[bottom]);
      return { pass: hip >= 85 && lean >= 65, measured: `hips flex ${hip.toFixed(0)}°, torso ${lean.toFixed(0)}° forward of vertical at the bottom` };
    },
  },
  {
    id: "bar-over-midfoot",
    label: "Bar over the middle of the feet",
    cue: "You can set up with the bar approximately over the middle of your feet, which should situate the bar close to one inch (2.5cm) away from most individuals’ shins while initially standing upright.",
    evaluate: (context) => {
      const frame = context.frames[context.top];
      const bar = barCentre(context, context.top).z;
      const off = (bar - midfoot(body, frame).z) * 100;
      const shin = Math.min(...SIDES.map((side) => bar - anchorPoint(body, frame, `shinFront_${side}`).z)) * 100;
      return {
        pass: Math.abs(off) <= 4 && shin >= 1 && shin <= 5,
        measured: `bar ${off.toFixed(1)} cm from midfoot and ${shin.toFixed(1)} cm in front of the shins standing`,
      };
    },
  },
  solesPlanted("Throughout the set, keep your feet fully planted on the ground"),
  stackedTop(
    "When you have finished lifting the bar, you should be able to draw a straight line from your shoulders through your hips to the middle of your feet when viewed from the side.",
  ),
  hipHinge("Most of the motion should come from your hips"),
  gripWidth(
    "grip-width",
    "Grip about shoulder width",
    "Firmly grasp the bar with an approximately shoulder-width overhand grip such that your palms are facing backward.",
    -0.02,
    0.08,
  ),
  {
    id: "arms-square",
    label: "Arms hang square to the bar",
    cue: "Your arms should be directed straight down such that they form approximately 90-degree angles with the bar.",
    evaluate: ({ frames, top }) => {
      const worst = Math.min(...SIDES.map((side) => armToBar(body, frames[top], side)));
      return { pass: worst >= 80, measured: `arms ${worst.toFixed(0)}° to the bar at the top` };
    },
  },
  checkNeutralNeck(
    "Throughout the set, keep your feet fully planted on the ground and your neck near a neutral position, as when you are normally standing upright and looking straight ahead.",
  ),
  checkFlatBack(
    "While allowing your knees to bend mildly, sit your buttocks backward to hinge at your hips in a controlled manner as you keep your lower back flat, chest up, and core braced.",
    8,
  ),
];

const stand = POSTURE_HINTS.standing;

export const spec = composeExercise({
  id: "smith-machine-romanian-deadlift",
  catalogId: "1a35c6f170d880e3a844c5b35bb2ad0b",
  name: "Smith Machine Romanian Deadlift",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  machines: machine,
  setup(body, ctx) {
    const grasps = [barGrasp(machine, "L"), barGrasp(machine, "R")];
    const tall = {
      ...stand,
      "root.z": -0.08,
      "root.pitch": 3,
      "hip.flex": 9,
      "hip.abd": 3,
      "knee.flex": 12,
      "clavicle.prot": 4,
      "clavicle.elev": 0,
      "shoulder.elev": 14,
      "shoulder.plane": 80,
      "shoulder.twist": 20,
      "elbow.flex": 4,
      "forearm.pron": 80,
      "wrist.flex": 0,
      "wrist.dev": 0,
      "lumbar.flex": -2,
      "thoracic.flex": -2,
      "neck.flex": 0,
    };
    return {
      hints: {
        start: tall,
        end: {
          ...tall,
          "root.z": -0.28,
          "root.y": 0.86,
          "root.pitch": 76,
          "hip.flex": 98,
          "knee.flex": 18,
          "shoulder.elev": 70,
          "shoulder.plane": 88,
          "neck.flex": 4,
        },
      },
      extras: 1,
      extraStart: [TOP_BAR],
      goals: [
        ...plantBothFeet(body, STANCE_X, HEEL_Z, 0.1, 0, 140),
        mirrored(body, 40),
        ...SIDES.flatMap((side) => [
          ...holdGrasp(body, grasps[side === "L" ? 0 : 1], ctx.live, {
            at: side === "L" ? GRIP : -GRIP,
            style: "overhand",
            weight: 200,
          }),
          // Straight, not hung on the joint's stop.
          angleWithin(body, `elbow_${side}.flex`, 3, 8, 60),
          // Palms back comes mostly from the forearm. Left alone, the solve turned the whole arm in at the shoulder
          // to its stop and left the forearm neutral.
          angleWithin(body, `forearm_${side}.pron`, 45, 80, 60),
          angleWithin(body, `knee_${side}.flex`, 9, 20, 60),
          within(({ frame }) => shinLean(body, frame, side), -0.03, 0.03, 300),
          within(({ frame }) => barLead(body, frame, RAIL_Z, side), CLEAR_OF_LEG, 0.07, 300),
        ]),
        lockAngle(body, "lumbar.flex", -2, 22),
        lockAngle(body, "thoracic.flex", -2, 20),
        lockAngle(body, "neck.flex", 2, 8),
      ],
      effort: true,
      keyGoals: {
        start: [
          ...SIDES.map((side) => angleWithin(body, `hip_${side}.flex`, 0, 12, 60)),
          within(({ frame }) => stack(body, frame).hipCm, 0, 3, 3),
          // Shoulder blades near neutral: pinned back, they pressed the upper arms into the ribs reaching for the bar.
          ...SIDES.map((side) => angleWithin(body, `clavicle_${side}.prot`, -10, 10, 40)),
          // Not leaning back at the top: shoulders over the hips.
          within(({ frame }) => stack(body, frame).behindCm, -3, 0, 3),
          barNear(body, TOP_BAR),
        ],
        // The rep ends where the cue says it may: the bar below the knees.
        end: [
          ...SIDES.map((side) =>
            within(({ frame, q }) => frame.pos[body.index[`knee_${side}`]].y - q[body.dofCount], 0.12, 0.16, 300),
          ),
          barNear(body, BOTTOM_BAR),
        ],
      },
      stiffness: { default: 0.3, root: 0.3 },
      tempo: hypertrophyTempo("toStart"),
      progress: (frame) => -anchorPoint(body, frame, "grip_L").y,
      ground: "heel_L",
      grasps,
      loads: [{ anchor: "grip_L", with: "grip_R", share: 1, grip: "hang" }],
      // At the top the bar rests against the thighs, which is what holds it out in front of the hips.
      support: {
        kind: "standing",
        leans: SIDES.map((side) => ({ anchor: `grip_${side}`, on: `hip_${side}`, within: AGAINST_THIGH })),
      },
      required: soleContacts(),
      checks: [...checks(body), checkControlledLowering("While you do not need to perform an extremely slow lowering phase, you should clearly be in control of the entire descent.", "toStart")],
      cameraHint: { view: "Angle", azimuthDeg: -40, elevationDeg: 10, zoom: 1.15 },
    };
  },
});
