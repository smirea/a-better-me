import { anchorPoint, SIDES, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { holdGrasp } from "../grasp";
import { deg } from "../math";
import { checkNeutralNeck, plantBothFeet, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";
import { angleWithin, lockAngle, mirrored, within } from "../solver";
import { barCentre, barGrasp, elbowsStraight, gripWidth, smithCarriage, soleContacts, stack } from "./_smith";

const LOAD_KG = 80;
const STANCE_X = 0.12;
const HEEL_Z = -0.12;
/** The rails' plane, with the bar's middle just in front of the thighs. */
const RAIL_Z = 0.03;
/** Slightly outside shoulder width. */
const GRIP = 0.25;
const CLEAR_OF_LEG = 0.02;
/** How far off the thigh's axis the hand sits with the bar against the front of the thigh. */
const AGAINST_THIGH = 0.15;
const BOTTOM_BAR = 0.72;

/** The safeties sit just under the bar's lowest point, where the lifter reracks it. */
const machine = smithCarriage({ pos: [0, 0, RAIL_Z], safetyY: BOTTOM_BAR - 0.1 });

function barLead(body: Body, frame: Frame, barZ: number, side: Side): number {
  return barZ - anchorPoint(body, frame, `thighFrontMid_${side}`).z;
}

const shrug = (body: Body, frame: Frame) =>
  SIDES.reduce((sum, side) => sum + anchorPoint(body, frame, `shoulderTop_${side}`).y, 0) / 2;

const checks = (body: Body): FormCheck[] => [
  elbowsStraight("Shrug your shoulders upward through your available range of motion to lift the bar upward while keeping your elbows straight."),
  {
    id: "shrug-range",
    label: "Shoulders shrug through their range",
    cue: "As a cue, you can think about driving your shoulders up toward your earlobes.",
    evaluate: ({ angles, top, bottom }) => {
      const rise = Math.min(...SIDES.map((side) => deg(angles[bottom][`clavicle_${side}.elev`] - angles[top][`clavicle_${side}.elev`])));
      return { pass: rise >= 25, measured: `shoulder blades rise ${rise.toFixed(0)}°` };
    },
  },
  {
    id: "stretched-bottom",
    label: "Shoulders drop below rest at the bottom",
    cue: "At the bottom, your shoulders should ideally be positioned a little lower than where they are normally situated while standing at rest due to the downward stretch that the machine’s weight can provide.",
    evaluate: ({ angles, top }) => {
      const elev = Math.max(...SIDES.map((side) => deg(angles[top][`clavicle_${side}.elev`])));
      return { pass: elev <= -2, measured: `shoulder blades ${elev.toFixed(0)}° from rest at the bottom` };
    },
  },
  {
    id: "body-still",
    label: "Body stays still and upright",
    cue: "While you shrug your shoulders upward, the rest of your body should remain stationary as you continue standing upright with straight legs.",
    evaluate: (context) => {
      let worst = 0;
      const first = context.angles[context.top];
      for (const a of context.angles)
        for (const key of ["hip_L.flex", "hip_R.flex", "knee_L.flex", "knee_R.flex", "lumbar.flex", "thoracic.flex"])
          worst = Math.max(worst, Math.abs(deg(a[key] - first[key])));
      const knees = Math.max(...context.angles.map((a) => Math.max(deg(a["knee_L.flex"]), deg(a["knee_R.flex"]))));
      return {
        pass: worst <= 4 && knees <= 12,
        measured: `legs and trunk move up to ${worst.toFixed(1)}°, knees bend at most ${knees.toFixed(0)}°`,
      };
    },
  },
  {
    id: "bar-before-legs",
    label: "Bar just in front of the legs",
    cue: "stand upright in a near hip-width stance with the middle of the bar just in front of your legs.",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame, _angles, index) => {
          const z = barCentre(context, index).z;
          const gaps = SIDES.map((side) => barLead(body, frame, z, side));
          return Math.max(0, ...gaps.map((gap) => gap - 0.06), ...gaps.map((gap) => 0.005 - gap)) * 100;
        },
        0,
        " cm outside just in front of the thighs",
      ),
  },
  gripWidth(
    "grip-width",
    "Grip slightly outside the shoulders",
    "With straight elbows, firmly grasp the bar with a slightly outside shoulder width overhand grip such that your palms are facing backward.",
    0.02,
    0.12,
  ),
  checkNeutralNeck("Throughout the exercise, look straight ahead to keep your neck near a neutral position."),
];

const stand = POSTURE_HINTS.standing;

export const spec = composeExercise({
  id: "smith-machine-shrug",
  catalogId: "1a15c6f170d8804cbd9afa04567bd5f7",
  name: "Smith Machine Shrug",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  machines: machine,
  setup(body, ctx) {
    const grasps = [barGrasp(machine, "L"), barGrasp(machine, "R")];
    const down = {
      ...stand,
      "root.z": -0.08,
      "root.pitch": 3,
      "hip.flex": 6,
      "hip.abd": 3,
      "knee.flex": 6,
      "clavicle.prot": 0,
      "clavicle.elev": -8,
      "shoulder.elev": 14,
      "shoulder.plane": 75,
      "shoulder.twist": 30,
      "elbow.flex": 5,
      "forearm.pron": 65,
      "wrist.flex": 0,
      "wrist.dev": 0,
      "lumbar.flex": -2,
      "thoracic.flex": -2,
      "neck.flex": 0,
    };
    return {
      hints: { start: down, end: { ...down, "clavicle.elev": 30, "root.y": stand["root.y"] } },
      extras: 1,
      extraStart: [BOTTOM_BAR],
      goals: [
        ...plantBothFeet(body, STANCE_X, HEEL_Z, 0.1, 0, 140),
        mirrored(body, 40),
        ...SIDES.flatMap((side) => [
          ...holdGrasp(body, grasps[side === "L" ? 0 : 1], ctx.live, { at: side === "L" ? GRIP : -GRIP, style: "overhand", weight: 200 }),
          angleWithin(body, `elbow_${side}.flex`, 3, 8, 60),
          angleWithin(body, `knee_${side}.flex`, 3, 9, 60),
          angleWithin(body, `forearm_${side}.pron`, 45, 80, 60),
          within(({ frame }) => barLead(body, frame, RAIL_Z, side), CLEAR_OF_LEG, 0.05, 300),
        ]),
        within(({ frame }) => stack(body, frame).hipCm, 0, 3, 3),
        within(({ frame }) => stack(body, frame).behindCm, -3, 0, 3),
        lockAngle(body, "lumbar.flex", -2, 22),
        lockAngle(body, "thoracic.flex", -2, 20),
        lockAngle(body, "neck.flex", 0, 8),
      ],
      effort: true,
      keyGoals: {
        // Hanging under the weight, the shoulder blades a little below where they rest.
        start: SIDES.map((side) => angleWithin(body, `clavicle_${side}.elev`, -9, -4, 60)),
        // Up toward the earlobes, as high as they go.
        end: SIDES.map((side) => angleWithin(body, `clavicle_${side}.elev`, 28, 34, 60)),
      },
      stiffness: { default: 0.3, root: 0.3 },
      tempo: hypertrophyTempo("toEnd"),
      phaseLabels: ["Shrug", "Top", "Lower", "Bottom"],
      progress: (frame) => shrug(body, frame),
      ground: "heel_L",
      grasps,
      loads: [{ anchor: "grip_L", with: "grip_R", share: 1, grip: "hang" }],
      // The bar hangs against the front of the thighs, which hold it out in front of the hips.
      support: {
        kind: "standing",
        leans: SIDES.map((side) => ({ anchor: `grip_${side}`, on: `hip_${side}`, within: AGAINST_THIGH })),
      },
      required: soleContacts(),
      checks: [...checks(body), checkControlledLowering("While you do not have to perform the lowering phase with an extremely slow tempo, you should avoid letting the weight abruptly yank you downward.", "toEnd")],
      cameraHint: { view: "Angle", azimuthDeg: -30, elevationDeg: 8, zoom: 1.15 },
    };
  },
});
