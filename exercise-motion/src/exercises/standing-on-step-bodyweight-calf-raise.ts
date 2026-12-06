import { Vector3 } from "three";
import { anchorPoint, SIDES, sideSign, type Body, type Frame } from "../body";
import { everyFrame } from "../checks";
import { palmContact, type FormCheck } from "../exercise";
import { deg } from "../math";
import { aerobicStepMachine } from "../machines/aerobic-step";
import { wallPanelMachine } from "../machines/wall-panel";
import { POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, braceHandOnSurface, lockAngle, plantFootOnEdge, within } from "../solver";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

const STEP_Y = 0.2;
/** Balls of the feet on the step's back edge, this far either side of the midline: hip width. */
const STANCE_X = 0.11;
const EDGE_Z = 0.1;
/** The deck is 0.38 m deep; its back edge line sits 0.18 m behind its centre. */
const STEP_Z = EDGE_Z + 0.18;
/** A wall beside the lifter's left side, facing the lifter, for the left hand: "a surface where you can place one hand". */
const WALL_X = 0.5;

const step = aerobicStepMachine({ height: STEP_Y, pos: [0, 0, STEP_Z] });
const wall = wallPanelMachine({ pos: [WALL_X, 0, 0.1], yawDeg: -90 });

/** How far the torso leans off vertical, in degrees, either way. */
function trunkTilt(body: Body, frame: Frame): number {
  const up = new Vector3(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(Math.acos(Math.min(1, up.y)));
}

const checks: FormCheck[] = [
  {
    id: "heels-drop",
    label: "Heels drop below the step",
    cue: "In a controlled manner, allow your heels to descend toward the ground through the available range of motion of your ankles while continuing to keep your knees straight.",
    evaluate: ({ angles, top }) => {
      const dorsi = Math.min(...SIDES.map((side) => deg(angles[top][`ankle_${side}.dorsi`])));
      return { pass: dorsi >= 12, measured: `ankles dorsiflex ${dorsi.toFixed(0)}° at the bottom` };
    },
  },
  {
    id: "full-raise",
    label: "Heels rise through the ankles' range",
    cue: "Raise your heels into the air through the available range of motion of your ankles while keeping your knees straight and your trunk upright.",
    evaluate: ({ angles, bottom }) => {
      const plantar = -Math.max(...SIDES.map((side) => deg(angles[bottom][`ankle_${side}.dorsi`])));
      return { pass: plantar >= 30, measured: `ankles plantarflex ${plantar.toFixed(0)}° at the top` };
    },
  },
  {
    id: "knees-straight",
    label: "Knees stay straight",
    cue: "Raise your heels into the air through the available range of motion of your ankles while keeping your knees straight and your trunk upright.",
    evaluate: (context) => everyFrame(context, (_, a) => Math.max(deg(a["knee_L.flex"]), deg(a["knee_R.flex"])), 10, "° of knee bend"),
  },
  {
    id: "trunk-upright",
    label: "Trunk stays upright",
    cue: "Raise your heels into the air through the available range of motion of your ankles while keeping your knees straight and your trunk upright.",
    evaluate: (context) => everyFrame(context, (frame) => trunkTilt(context.body, frame), 10, "° of trunk lean"),
  },
];

export const spec = composeExercise({
  id: "standing-on-step-bodyweight-calf-raise",
  catalogId: "1a15c6f170d8805d8817ca59f7b2682f",
  name: "Standing On Step Bodyweight Calf Raise",
  defaultLoadKg: 0,
  loadUnit: "total",
  machines: () => [step, wall],
  setup(body, ctx) {
    const face = ctx.machines[1].surfaces!.face;
    const edge = step.surfaces!.edge_back;
    const stand = POSTURE_HINTS.standing;
    const tall = {
      ...stand,
      "root.y": stand["root.y"] + STEP_Y,
      "root.z": EDGE_Z - 0.12,
      "knee.flex": 2,
      "ankle.dorsi": 15,
      "toes.ext": -15,
      "shoulder_L.elev": 50,
      "shoulder_L.plane": 0,
      "elbow_L.flex": 30,
      "shoulder_R.elev": 8,
      "elbow_R.flex": 8,
      "lumbar.flex": 0,
      "thoracic.flex": 0,
      "neck.flex": 0,
    };
    return {
      hints: {
        start: tall,
        end: { ...tall, "root.y": tall["root.y"] + 0.12, "root.z": EDGE_Z - 0.04, "ankle.dorsi": -36, "toes.ext": 35 },
      },
      goals: [
        ...SIDES.flatMap((side) => [
          ...plantFootOnEdge(body, side, new Vector3(sideSign(side) * STANCE_X, STEP_Y, EDGE_Z), new Vector3(...edge.normal), new Vector3(0, 0, 1), 0.08, { weight: 140 }),
          angleWithin(body, `knee_${side}.flex`, 0, 6, 60),
          angleWithin(body, `ankle_${side}.inv`, -3, 3, 60),
        ]),
        ...braceHandOnSurface(body, "L", face, new Vector3(WALL_X, 1.3, 0.05), new Vector3(0, 1, 0), 80),
        angleWithin(body, "elbow_R.flex", 3, 15, 40),
        within(({ frame }) => -anchorPoint(body, frame, "grip_R").x - 0.2, 0, 0.2, 60),
        lockAngle(body, "lumbar.flex", 0, 16),
        lockAngle(body, "thoracic.flex", 0, 14),
        lockAngle(body, "neck.flex", 0, 8),
        lockAngle(body, "lumbar.bend", 0, 20),
        lockAngle(body, "thoracic.bend", 0, 20),
      ],
      effort: true,
      keyGoals: {
        start: SIDES.map((side) => angleWithin(body, `ankle_${side}.dorsi`, 14, 22, 80)),
        end: SIDES.map((side) => angleWithin(body, `ankle_${side}.dorsi`, -40, -34, 80)),
      },
      stiffness: { default: 0.3, root: 0.3 },
      tempo: hypertrophyTempo("toEnd"),
      progress: (frame) => anchorPoint(body, frame, "heel_L").y,
      ground: "forefoot_L",
      grips: { L: "flat-floor", R: "relaxed" },
      loads: [],
      // The balls of the feet carry the body; the palm on the wall only steadies it.
      support: {
        kind: "planted",
        contacts: [
          ...SIDES.map((side) => ({ kind: "rest" as const, anchors: ["ballIn", "ballOut", "forefoot", "toe"].map((p) => `${p}_${side}`) })),
          palmContact("L", { normal: [-1, 0, 0] }),
        ],
      },
      required: [
        ...SIDES.flatMap((side) =>
          (["forefoot", "toe"] as const).map((part) => ({ label: `${side === "L" ? "Left" : "Right"} ${part}`, anchor: `${part}_${side}`, surfaceY: STEP_Y })),
        ),
        { label: "Left palm on the wall", anchor: "palm_L", part: "wall-panel.face" },
      ],
      phaseLabels: ["Raise", "Top", "Lower", "Bottom"],
      checks: [...checks, checkControlledLowering("In a controlled manner, allow your heels to descend toward the ground through the available range of motion of your ankles while continuing to keep your knees straight.", "toEnd")],
      cameraHint: { view: "Side", azimuthDeg: -90, elevationDeg: 10 },
    };
  },
});
