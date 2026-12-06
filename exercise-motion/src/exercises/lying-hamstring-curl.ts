import { Vector3 } from "three";
import { anchorPoint, SIDES, sideSign, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck, LoadAttachment } from "../exercise";
import { holdGrasp } from "../grasp";
import { leverAngle } from "../lever-force";
import { deg, rad, type Vec3 } from "../math";
import { lyingLegCurlMachine, machineSpec } from "../machines";
import { composeExercise } from "../scene";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";
import { angleWithin, lockAngle, mirrored, restOnPlane, within } from "../solver";

const LOAD_KG = 40;
/** The shin's `ankleCuff` anchor, on the shin's axis just above the ankle, which the roller presses from behind. */
const CUFF_BELOW_KNEE = 0.398;
/**
 * The quadriceps bulge about 4 cm past the `thighFront` anchor on the drawn skin. The anchor rides this far above the
 * pad's face so the skin sinks no deeper than the pad and thigh give, and stays within reach of the contact check.
 */
const QUAD_BULGE = 0.018;

const still = lyingLegCurlMachine();
const pivot = still.pivots!.lever_arm;
const params = machineSpec("lying-leg-curl").params;
const thighDeg = params.thighDeg as number;
const knee = new Vector3(...pivot.origin);
/** Where the cuff anchor sits with the legs straight, continuing the thighs' slope past the knees. */
const cuffBind: Vec3 = [0, knee.y - CUFF_BELOW_KNEE * Math.sin(rad(thighDeg)), knee.z - CUFF_BELOW_KNEE * Math.cos(rad(thighDeg))];
const chestPad = still.surfaces!.chest_pad;
const thighPad = still.surfaces!.thigh_pad;

const cuffs = (body: Body, frame: Frame): Vec3 => {
  const l = anchorPoint(body, frame, "ankleCuff_L");
  const r = anchorPoint(body, frame, "ankleCuff_R");
  return [0, (l.y + r.y) / 2, (l.z + r.z) / 2];
};
const curl = (body: Body, frame: Frame) => leverAngle(pivot.origin, pivot.axis, cuffBind, cuffs(body, frame));
const thighOnPad = new Vector3(...thighPad.origin).addScaledVector(new Vector3(...thighPad.normal), QUAD_BULGE);

/** How far a knee joint sits off the lever's axle, in the side view, in metres. */
function kneeOffAxle(body: Body, frame: Frame, side: Side): number {
  const k = frame.pos[body.index[`knee_${side}`]];
  return Math.hypot(k.y - knee.y, k.z - knee.z);
}

const cues = {
  pivot: "Lie down on the body pad with your lower legs under the lower leg pad and your knees aligned with the machine’s pivot point.",
  straight: "In this starting position, your knees should be straight.",
  curl: "Drive your heels toward your buttocks by bending your knees through the full range of motion you can perform.",
  hips: "Avoid lifting your hips up off the pad or excessively arching your lower back.",
  ankles: "Pull your toes and feet back toward your shins by moving at your ankles, and maintain this ankle position throughout your set.",
  lower: "Reverse the movement as you allow your knees to straighten progressively in a controlled manner until you have returned to the starting position.",
};

const checks: FormCheck[] = [
  {
    id: "knees-on-axle",
    label: "Knees in line with the pivot",
    cue: cues.pivot,
    evaluate: (context) => everyFrame(context, (frame) => Math.max(...SIDES.map((s) => kneeOffAxle(context.body, frame, s))) * 100, 4, " cm from the axle"),
  },
  {
    id: "straight-start",
    label: "Knees start straight",
    cue: cues.straight,
    evaluate: ({ angles, top }) => {
      const flex = Math.max(...SIDES.map((s) => deg(angles[top][`knee_${s}.flex`])));
      return { pass: flex <= 8, measured: `${flex.toFixed(0)}° of knee bend at the start` };
    },
  },
  {
    id: "full-curl",
    label: "Heels curl toward the buttocks",
    cue: cues.curl,
    evaluate: ({ angles, bottom }) => {
      const flex = Math.min(...SIDES.map((s) => deg(angles[bottom][`knee_${s}.flex`])));
      return { pass: flex >= 110, measured: `${flex.toFixed(0)}° of knee bend at the top of the curl` };
    },
  },
  {
    id: "hips-down",
    label: "Hips stay on the pad",
    cue: cues.hips,
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) =>
          Math.max(...SIDES.map((s) => anchorPoint(context.body, frame, `thighFront_${s}`).sub(thighOnPad).dot(new Vector3(...thighPad.normal)))) * 100,
        2,
        " cm off the thigh pad",
      ),
  },
  {
    id: "ankles-flexed",
    label: "Ankles held flexed",
    cue: cues.ankles,
    evaluate: (context) => everyFrame(context, (_, a) => -Math.min(...SIDES.map((s) => deg(a[`ankle_${s}.dorsi`]))), 0, "° of plantarflexion"),
  },
  checkControlledLowering(cues.lower, "toEnd"),
];

export const spec = composeExercise({
  id: "lying-hamstring-curl",
  catalogId: "1a35c6f170d8800bab2dca0110e26c4a",
  name: "Lying Hamstring Curl",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  // The roller rides the backs of the ankles: the lever turns as far as carries the cuffs' straight-leg place to where they are.
  machines: (body) => lyingLegCurlMachine({ drive: (frame) => ({ curlDeg: deg(curl(body, frame)) }) }),
  setup(body, ctx) {
    const machine = ctx.machine!;
    const grasps = SIDES.map((side) => machine.grasp(side, `handle_${side}`));
    const prone = {
      "root.y": 0.79,
      "root.z": 0.05,
      "root.pitch": 114,
      "hip.flex": 35,
      "hip.abd": 2,
      "hip.rot": 0,
      "knee.flex": 2,
      "ankle.dorsi": 12,
      "toes.ext": 0,
      "lumbar.flex": 0,
      "thoracic.flex": 0,
      "neck.flex": -20,
      "shoulder.elev": 70,
      "shoulder.plane": 85,
      "shoulder.twist": 0,
      "elbow.flex": 25,
      "forearm.pron": 0,
      "wrist.flex": 0,
      "wrist.dev": 0,
    };
    // The stack resists with a constant moment about the knees' axle; the lever falls back by turning negatively.
    const loads: LoadAttachment[] = SIDES.map((side) => ({
      anchor: `ankleCuff_${side}`,
      share: 0.5,
      grip: "rest",
      lever: { pivot: pivot.origin, axis: pivot.axis.map((v) => -v) as Vec3 },
    }));
    return {
      hints: { start: prone, end: { ...prone, "knee.flex": 120 } },
      goals: [
        restOnPlane(body, "chestFront", new Vector3(...chestPad.origin), new Vector3(...chestPad.normal), 200, 0.005),
        ...SIDES.flatMap((side) => [
          restOnPlane(body, `thighFront_${side}`, thighOnPad, new Vector3(...thighPad.normal), 200, 0.01),
          within(({ frame }) => kneeOffAxle(body, frame, side), 0, 0.02, 300),
          // Knees and ankles a hip width apart, so the shins pass each other as they curl.
          within(({ frame }) => sideSign(side) * frame.pos[body.index[`knee_${side}`]].x, 0.09, 0.12, 150),
          within(({ frame }) => sideSign(side) * frame.pos[body.index[`ankle_${side}`]].x, 0.09, 0.13, 150),
          angleWithin(body, `ankle_${side}.dorsi`, 8, 16, 60),
          angleWithin(body, `hip_${side}.abd`, 0, 5, 40),
        ]),
        ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { style: "neutral", weight: 300 })),
        mirrored(body, 40),
        lockAngle(body, "lumbar.flex", 0, 30),
        lockAngle(body, "thoracic.flex", 0, 30),
        lockAngle(body, "neck.flex", -20, 8),
      ],
      keyGoals: {
        start: SIDES.map((side) => angleWithin(body, `knee_${side}.flex`, 0, 5, 80)),
        end: SIDES.map((side) => angleWithin(body, `knee_${side}.flex`, 115, 128, 80)),
      },
      stiffness: { default: 0.3, root: 0.3 },
      tempo: hypertrophyTempo("toEnd"),
      // The cuffs' height or reach would turn back partway: the shins start below level and pass through it.
      progress: (frame) => curl(body, frame),
      ground: "chestFront",
      props: [],
      propState: () => [],
      grasps,
      loads,
      // The solver sees the roller where it rests, at the straight-leg bind; the drive carries it with the ankles.
      contacts: { "lying-leg-curl.roller": { shank_L: 0.25, shank_R: 0.25, foot_L: 0.25, foot_R: 0.25 } },
      support: {
        kind: "lying",
        contacts: [
          { kind: "rest", anchors: ["chestFront", "sternum", "belly"], normal: chestPad.normal as Vec3 },
          { kind: "rest", anchors: ["thighFront_L", "thighFront_R", "pelvisFront"], normal: thighPad.normal as Vec3 },
        ],
      },
      required: [
        { label: "Chest", anchor: "chestFront", part: "lying-leg-curl.chest_pad" },
        ...SIDES.map((side) => ({ label: `${side === "L" ? "Left" : "Right"} thigh`, anchor: `thighFront_${side}`, part: "lying-leg-curl.thigh_pad" })),
      ],
      checks,
      phaseLabels: ["Curl", "Squeeze", "Lower", "Stretch"],
      cameraHint: { view: "Side", azimuthDeg: 70, elevationDeg: 15 },
    };
  },
});
