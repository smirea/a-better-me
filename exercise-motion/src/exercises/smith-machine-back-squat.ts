import { SIDES, type Body } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { holdGrasp } from "../grasp";
import { deg } from "../math";
import { checkFlatBack, checkNeutralNeck, plantBothFeet, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { kneeOffFootLine, lockAngle, mirrored, within } from "../solver";
import {
  barGrasp,
  barNear,
  barOnBack,
  barStaysOnBack,
  gripWidth,
  heelsAheadOfBar,
  smithCarriage,
  soleContacts,
  solesPlanted,
  thighAboveParallel,
  trunkLean,
} from "./_smith";

const LOAD_KG = 60;
const STANCE_X = 0.24;
/** The heels sit this far in front of the rails' plane, so the shins can tip forward under a bar that can't. */
const HEEL_Z = 0.08;
const RAIL_Z = 0;
/** Just outside the shoulders, as on the free-bar squat. */
const GRIP = 0.39;
/** The free-bar squat's elbows-down, forearms-up arm, where the grip lands on the shaft clear of the joint stops. */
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
/** Bar heights at the top and bottom of the rep: they seed the solve, and the safety stops sit under the bottom. */
const TOP_BAR = 1.44;
const BOTTOM_BAR = 0.98;

const machine = smithCarriage({ pos: [0, 0, RAIL_Z], safetyY: BOTTOM_BAR - 0.12 });

const checks = (body: Body): FormCheck[] => [
  {
    id: "upright-top",
    label: "Stands tall at the top",
    cue: "Reverse the movement by progressively standing up as you drive through the ground while extending (straightening) your knees and hips until you have returned to a fully upright position.",
    evaluate: ({ frames, angles, top }) => {
      const a = angles[top];
      const knee = Math.max(deg(a["knee_L.flex"]), deg(a["knee_R.flex"]));
      const hip = Math.max(deg(a["hip_L.flex"]), deg(a["hip_R.flex"]));
      const lean = trunkLean(body, frames[top]);
      return {
        pass: knee <= 12 && hip <= 18 && lean >= -6 && lean <= 18,
        measured: `knees ${knee.toFixed(0)}°, hips ${hip.toFixed(0)}°, trunk ${lean.toFixed(0)}° forward of vertical at the top`,
      };
    },
  },
  {
    id: "parallel",
    label: "Thighs reach parallel",
    cue: "People can often descend at least until their thighs are fairly close to being parallel to the ground",
    evaluate: ({ frames, bottom }) => {
      const above = Math.max(...SIDES.map((side) => thighAboveParallel(body, frames[bottom], side)));
      return { pass: above <= 0.06, measured: `hip finishes ${(above * 100).toFixed(1)} cm above the knee` };
    },
  },
  {
    id: "knees-over-toes",
    label: "Knees stay over the feet",
    cue: "Strive to keep each knee aligned with the second toe (the toe next to your big toe) or the third toe of that side’s foot as you avoid letting your knees cave inward relative to your feet.",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) => Math.max(...SIDES.map((side) => Math.abs(kneeOffFootLine(body, frame, side)))) * 100,
        4,
        " cm off the toe line",
      ),
  },
  solesPlanted(
    "Keep the entire sole of each foot (including the heel, outer aspect of the midfoot, and inner aspect of the midfoot) firmly planted on the ground",
  ),
  heelsAheadOfBar("Position the back of your heels slightly in front of the bar", 0.01, 0.15),
  barStaysOnBack("the bar should feel like it is securely resting on the muscles of your upper back."),
  gripWidth(
    "grip-width",
    "Grip somewhat outside the shoulders",
    "Grasp each side of the bar with a somewhat outside shoulder-width grip that feels comfortable to you.",
    0.05,
    0.3,
  ),
  checkNeutralNeck(
    "Your neck should be near a neutral position, like when you are normally standing upright. Keep your neck in this position throughout the exercise.",
  ),
  checkFlatBack(
    "Progressively bend at your knees and hips to squat down in a controlled manner while keeping your chest up and back flat.",
    8,
  ),
];

const stand = POSTURE_HINTS.standing;

export const spec = composeExercise({
  id: "smith-machine-back-squat",
  catalogId: "1a25c6f170d8800a86efdcb6f902b9a9",
  name: "Smith Machine Back Squat",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  machines: machine,
  setup(body, ctx) {
    const grasps = [barGrasp(machine, "L"), barGrasp(machine, "R")];
    const tall = {
      ...stand,
      "root.z": -0.04,
      "root.pitch": 8,
      "hip.flex": 7,
      "hip.abd": 16,
      "hip.rot": 8,
      "knee.flex": 6,
      "ankle.dorsi": 4,
      "lumbar.flex": -4,
      "thoracic.flex": -4,
      "neck.flex": 0,
      ...ARM,
    };
    return {
      hints: {
        start: tall,
        end: {
          ...tall,
          "root.y": 0.52,
          "root.z": -0.18,
          "root.pitch": 30,
          "hip.flex": 114,
          "hip.abd": 28,
          "hip.rot": 20,
          "knee.flex": 116,
          "ankle.dorsi": 22,
        },
      },
      extras: 1,
      extraStart: [TOP_BAR],
      goals: [
        ...plantBothFeet(body, STANCE_X, HEEL_Z, 0.52, 0, 140),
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
          within(({ frame }) => kneeOffFootLine(body, frame, side), -0.025, 0.025, 300),
        ]),
        lockAngle(body, "lumbar.flex", -4, 16),
        lockAngle(body, "thoracic.flex", -4, 14),
        lockAngle(body, "neck.flex", 0, 8),
      ],
      effort: true,
      keyGoals: {
        start: [
          lockAngle(body, "knee_L.flex", 6, 60),
          lockAngle(body, "knee_R.flex", 6, 60),
          // Fully upright, not lying back on the bar, which the rails would otherwise let the lifter do for free.
          within(({ frame }) => trunkLean(body, frame), -5, 15, 3),
        ],
        // The rep ends where the cue says it may: thighs "fairly close to parallel".
        end: [
          ...SIDES.map((side) => within(({ frame }) => thighAboveParallel(body, frame, side), -0.02, 0.04, 300)),
          barNear(body, BOTTOM_BAR),
        ],
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => -frame.pos[body.index.hip_L].y,
      ground: "heel_L",
      grasps,
      loads: [{ anchor: "traps", share: 1, grip: "rest" }],
      // The rails take whatever the bar pushes forward or back, and with the feet out in front the lifter sits back
      // against the bar.
      support: { kind: "standing", rail: true, leanOnRails: true },
      required: soleContacts(),
      checks: checks(body),
      cameraHint: { view: "Angle", azimuthDeg: 42, elevationDeg: 12 },
    };
  },
});
