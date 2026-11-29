import { Vector3 } from "three";
import { anchorPoint, SIDES, type Body, type Frame } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { holdGrasp } from "../grasp";
import { deg } from "../math";
import { checkNeutralNeck, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, kneeOffFootLine, lockAngle, plantFoot, plantToe, within } from "../solver";
import {
  alongBar,
  armsMirrored,
  barGrasp,
  barNear,
  barOnBack,
  barStaysOnBack,
  gripWidth,
  smithCarriage,
  soleContacts,
  solesPlanted,
  thighAboveParallel,
  trunkLean,
} from "./_smith";

const LOAD_KG = 40;
/** Feet about hip width apart side to side, the left forward and the right stepped straight back. */
const FOOT_X = 0.1;
const FRONT_HEEL_Z = 0.27;
/** Far enough back that the rear toes clear the machine's floor beam behind the rails. */
const REAR_BALL_Z = -0.52;
/** The rails' plane, over the hips: the torso stays upright, so the hips sink straight down under the bar. */
const RAIL_Z = 0.02;
const GRIP = 0.39;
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
const BOTTOM_BAR = 1.02;

/** The safety stops sit just under the bar's height with the rear knee on the floor. */
const machine = smithCarriage({ pos: [0, 0, RAIL_Z], safetyY: BOTTOM_BAR - 0.1 });

/** How far the left hip joint sits above the right one, in metres. */
const pelvisTilt = (body: Body, frame: Frame) => frame.pos[body.index.hip_L].y - frame.pos[body.index.hip_R].y;

const checks = (body: Body): FormCheck[] => [
  {
    id: "rear-knee-taps",
    label: "Rear knee taps the ground",
    cue: "From your split stance position, allow your knees to bend as you lower your body in a controlled manner until you are able to tap the ground gently with the kneecap of your rear leg.",
    evaluate: ({ frames, bottom }) => {
      const gap = anchorPoint(body, frames[bottom], "kneeFront_R").y * 100;
      return { pass: gap >= -0.5 && gap <= 2.5, measured: `rear kneecap ${gap.toFixed(1)} cm off the ground at the bottom` };
    },
  },
  {
    id: "front-thigh-parallel",
    label: "Front thigh near parallel",
    cue: "At the end of the lowering phase, your front leg’s thigh should be close to parallel to the ground.",
    evaluate: ({ frames, bottom }) => {
      const above = thighAboveParallel(body, frames[bottom], "L") * 100;
      return { pass: Math.abs(above) <= 6, measured: `front hip ${above.toFixed(1)} cm above the knee at the bottom` };
    },
  },
  {
    id: "torso-upright",
    label: "Torso stays upright",
    cue: "Keep your torso in an upright position and the top of your hip bones level with each other to the best of your ability, rather than letting the hip bone on the side of your back leg drop down.",
    evaluate: (context) => everyFrame(context, (frame) => Math.abs(trunkLean(body, frame)), 15, "° of trunk lean"),
  },
  {
    id: "hips-level",
    label: "Hip bones stay level",
    cue: "As a cue for keeping your hip bones level, you can imagine that you have a basin of water filled to the brim on top of your hip bones, and you are trying not to spill any water by tipping it to either side.",
    evaluate: (context) => everyFrame(context, (frame) => Math.abs(pelvisTilt(body, frame)) * 100, 2, " cm between the hip joints"),
  },
  solesPlanted(
    "Continue keeping your torso upright and the entirety (heel, inside of forefoot, and outside of forefoot) of your front foot in contact with the ground.",
    ["L"],
  ),
  {
    id: "rear-forefoot",
    label: "Rear forefoot stays down",
    cue: "While the forefoot of your rear leg will stay in contact with the ground, the rest of the foot’s sole will be off the ground as it is directed backward.",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) => Math.max(...["forefoot_R", "toe_R"].map((name) => Math.abs(anchorPoint(body, frame, name).y))) * 1000,
        12,
        " mm off the floor",
      ),
  },
  {
    id: "knees-over-feet",
    label: "Knees stay over the feet",
    cue: "Keep your knees aligned with your feet rather than letting either knee cave inward relative to that side’s foot (when viewed from the front or the back).",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) => Math.max(...SIDES.map((side) => Math.abs(kneeOffFootLine(body, frame, side)))) * 100,
        4,
        " cm off the foot line",
      ),
  },
  {
    id: "straight-line-step",
    label: "Rear foot stepped straight back",
    cue: "Strive to step backward in a straight line rather than stepping closer in toward the midline of your body, which would position your feet horizontally closer together and narrow your base of support.",
    evaluate: ({ frames, top }) => {
      const apart = (anchorPoint(body, frames[top], "heel_L").x - anchorPoint(body, frames[top], "forefoot_R").x) * 100;
      return { pass: apart >= 14, measured: `feet ${apart.toFixed(0)} cm apart side to side` };
    },
  },
  {
    id: "soft-front-knee",
    label: "Front knee slightly bent at the top",
    cue: "You can finish the ascent with a slight bend in your front knee rather than fully locking it out.",
    evaluate: ({ angles, top }) => {
      const knee = deg(angles[top]["knee_L.flex"]);
      return { pass: knee >= 3 && knee <= 25, measured: `front knee ${knee.toFixed(0)}° at the top` };
    },
  },
  barStaysOnBack("the bar should feel like it is securely resting on the muscles of your upper back."),
  gripWidth(
    "grip-width",
    "Grip somewhat wider than the shoulders",
    "Grasp each side of the bar with a somewhat wider than shoulder-width grip that feels comfortable to you.",
    0.05,
    0.3,
  ),
  checkNeutralNeck("Keep your torso in an upright position"),
];

const stand = POSTURE_HINTS.standing;

export const spec = composeExercise({
  id: "smith-machine-split-squat",
  catalogId: "1a25c6f170d880898d9fe87c9aed69de",
  name: "Smith Machine Split Squat",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  laterality: "asymmetrical",
  machines: machine,
  setup(body, ctx) {
    const grasps = [barGrasp(machine, "L"), barGrasp(machine, "R")];
    const top = {
      ...stand,
      "root.y": 0.9,
      "root.z": -0.02,
      "root.pitch": 2,
      "hip_L.flex": 30,
      "hip_R.flex": -18,
      "hip.abd": 4,
      "knee_L.flex": 12,
      "knee_R.flex": 20,
      "ankle_L.dorsi": 8,
      "ankle_R.dorsi": -20,
      "toes_R.ext": 45,
      "lumbar.flex": -4,
      "thoracic.flex": -4,
      "neck.flex": 0,
      ...ARM,
    };
    return {
      hints: {
        start: top,
        end: {
          ...top,
          "root.y": 0.52,
          "root.z": -0.04,
          "hip_L.flex": 92,
          "hip_R.flex": 2,
          "knee_L.flex": 92,
          "knee_R.flex": 95,
          "ankle_L.dorsi": 15,
          "ankle_R.dorsi": -25,
          "toes_R.ext": 60,
        },
      },
      extras: 1,
      extraStart: [1.38],
      goals: [
        ...plantFoot(body, "L", new Vector3(FOOT_X, 0, FRONT_HEEL_Z), 0.1, 140),
        ...plantToe(body, "R", new Vector3(-FOOT_X, 0, REAR_BALL_Z), 0.05, 140),
        barOnBack(body, RAIL_Z, 300),
        armsMirrored(6),
        ...SIDES.flatMap((side) => [
          ...holdGrasp(body, grasps[side === "L" ? 0 : 1], ctx.live, {
            at: alongBar(machine, side === "L" ? GRIP : -GRIP),
            style: "overhand",
            weight: 80,
            align: 3,
            wrist: 0,
          }),
          within(({ frame }) => kneeOffFootLine(body, frame, side), -0.025, 0.025, 300),
        ]),
        // Upright, hip bones level: the trunk and pelvis don't tip or drop toward the back leg.
        within(({ frame }) => trunkLean(body, frame), -5, 10, 3),
        within(({ frame }) => pelvisTilt(body, frame), -0.01, 0.01, 300),
        // Square to the bar: the hips and shoulders face straight ahead, with no twist through the spine or neck.
        within(({ frame }) => frame.pos[body.index.hip_L].z - frame.pos[body.index.hip_R].z, -0.02, 0.02, 300),
        within(({ frame }) => frame.pos[body.index.shoulder_L].z - frame.pos[body.index.shoulder_R].z, -0.02, 0.02, 300),
        lockAngle(body, "lumbar.twist", 0, 16),
        lockAngle(body, "thoracic.twist", 0, 16),
        lockAngle(body, "neck.twist", 0, 16),
        lockAngle(body, "neck.bend", 0, 16),
        lockAngle(body, "lumbar.flex", -4, 16),
        lockAngle(body, "thoracic.flex", -4, 14),
        lockAngle(body, "neck.flex", 0, 8),
      ],
      effort: true,
      keyGoals: {
        start: [angleWithin(body, "knee_L.flex", 5, 15, 60)],
        // Down until the rear kneecap taps the floor.
        end: [
          within(({ frame }) => anchorPoint(body, frame, "kneeFront_R").y, 0.002, 0.015, 300),
          barNear(body, BOTTOM_BAR),
        ],
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => -frame.pos[body.index.hip_L].y,
      ground: "heel_L",
      grasps,
      loads: [{ anchor: "traps", share: 1, grip: "rest" }],
      // The rails hold the bar's line, which is what lets the hips sink straight down between the feet: the lifter
      // leans on them for balance front to back rather than keeping his weight over the middle of a split stance.
      support: { kind: "standing", rail: true, leanOnRails: true },
      required: [
        ...soleContacts(["L"]),
        { label: "Right forefoot", anchor: "forefoot_R", surfaceY: 0 },
        { label: "Right toes", anchor: "toe_R", surfaceY: 0 },
      ],
      checks: checks(body),
      // From the front leg's side and a little ahead: both knees, the rear kneecap's tap and the bar on its rails, clear of the uprights.
      cameraHint: { view: "Side", azimuthDeg: 82, elevationDeg: 6, zoom: 1.1 },
    };
  },
});
