import { anchorPoint, centerOfMass, SIDES, type Body, type Frame } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { holdGrasp } from "../grasp";
import { deg } from "../math";
import { dipPullupStationMachine } from "../machines";
import { POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, keepApart, lockAngle, mirrored, within } from "../solver";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

const machine = dipPullupStationMachine();
const handle = machine.handles!.neutralMid_L;
const HANDLE_Y = handle.pos[1];
const HANDLE_Z = handle.pos[2];

const underHandles = (body: Body, frame: Frame) => centerOfMass(body, frame).z - HANDLE_Z;

/** Fore and aft distance from the handles to the head: the head rises between the handles, clear of the bar behind. */
const headAtHandles = (body: Body, frame: Frame) =>
  (anchorPoint(body, frame, "occiput").z + anchorPoint(body, frame, "forehead").z) / 2 - HANDLE_Z;

/** The thigh's angle off straight down, forward positive, in radians. */
function thighSwing(body: Body, frame: Frame) {
  const hip = frame.pos[body.index.hip_L];
  const knee = frame.pos[body.index.knee_L];
  return Math.atan2(knee.z - hip.z, hip.y - knee.y);
}

/** How far the chin rises above the handles, in metres. The body has no chin anchor; the chin sits about 5 cm under the mouth. */
const chinOver = (body: Body, frame: Frame) => anchorPoint(body, frame, "mouth").y - 0.05 - HANDLE_Y;

const checks: FormCheck[] = [
  {
    id: "dead-hang",
    label: "Starts from straight elbows",
    cue: "Reverse the motion by lowering your body in a controlled manner until you have returned to the starting position with your arms positioned overhead and your elbows fully straightened.",
    evaluate: ({ angles, top }) => {
      const elbow = Math.max(deg(angles[top]["elbow_L.flex"]), deg(angles[top]["elbow_R.flex"]));
      return { pass: elbow <= 12, measured: `elbows ${elbow.toFixed(0)}° in the hang` };
    },
  },
  {
    id: "palms-in",
    label: "Palms face each other",
    cue: "Reach up and firmly grasp the handles with your palms facing in toward each other (i.e., a neutral grip).",
    evaluate: (context) => everyFrame(context, (_f, a) => Math.max(...SIDES.map((s) => Math.abs(deg(a[`forearm_${s}.pron`])))), 20, "° of forearm turn off neutral"),
  },
  {
    id: "full-pull",
    label: "Pulls through the full range",
    cue: "Strive to pull through your full available range of motion, which commonly results in the upper arms being close to the sides of the torso and the elbows bent enough that the forearms contact the biceps.",
    evaluate: ({ body, frames, angles, bottom }) => {
      const elbow = Math.min(deg(angles[bottom]["elbow_L.flex"]), deg(angles[bottom]["elbow_R.flex"]));
      const chin = chinOver(body, frames[bottom]) * 100;
      return { pass: elbow >= 110 && chin >= -6, measured: `elbows ${elbow.toFixed(0)}°, chin ${chin.toFixed(0)} cm from the handles' height at the top` };
    },
  },
  {
    id: "scapulae-down",
    label: "Shoulder blades pulled down",
    cue: "While hanging on the bar with straight elbows, simultaneously pull your shoulder blades down and mildly arch your middle and upper back to angle your chest slightly upward.",
    evaluate: (context) => everyFrame(context, (_f, a) => Math.max(deg(a["clavicle_L.elev"]), deg(a["clavicle_R.elev"])), 18, "° of shrug"),
  },
  {
    id: "no-swing",
    label: "Legs don't swing",
    cue: "Regardless, avoid swinging your legs during the rep.",
    evaluate: (context) => {
      const thigh = (frame: Frame) => {
        const hip = frame.pos[context.body.index.hip_L];
        const knee = frame.pos[context.body.index.knee_L];
        return deg(Math.atan2(knee.z - hip.z, hip.y - knee.y));
      };
      const all = context.frames.map(thigh);
      const range = Math.max(...all) - Math.min(...all);
      return { pass: range <= 12, measured: `thighs swing through ${range.toFixed(0)}°` };
    },
  },
];

export const spec = composeExercise({
  id: "neutral-grip-pull-up",
  catalogId: "1a15c6f170d8808281eec44bc9b7fd67",
  name: "Neutral Grip Pull-Up",
  defaultLoadKg: 0,
  loadUnit: "total",
  machines: machine,
  setup(body, ctx) {
    const grasps = SIDES.map((side) => machine.grasp(side, `neutralMid_${side}`));
    const hang = {
      ...POSTURE_HINTS.hanging,
      "root.y": HANDLE_Y - 1.1,
      "root.z": HANDLE_Z - 0.02,
      "hip.flex": 10,
      "hip.abd": 3,
      "knee.flex": 50,
      "ankle.dorsi": -20,
      "lumbar.flex": -4,
      "thoracic.flex": -6,
      "neck.flex": 0,
      "clavicle.elev": 12,
      "shoulder.elev": 168,
      "shoulder.plane": 40,
      "elbow.flex": 4,
      "forearm.pron": 0,
    };
    return {
      hints: {
        start: hang,
        end: {
          ...hang,
          "root.y": HANDLE_Y - 0.64,
          "root.z": HANDLE_Z - 0.08,
          "root.pitch": -4,
          "clavicle.elev": 0,
          "clavicle.prot": -10,
          "thoracic.flex": -10,
          "shoulder.elev": 30,
          "shoulder.plane": 45,
          "elbow.flex": 130,
        },
      },
      goals: [
        ...SIDES.flatMap((side, i) => [
          ...holdGrasp(body, grasps[i], ctx.live, { weight: 200, align: 8, palm: 12, wrist: 1 }),
          angleWithin(body, `forearm_${side}.pron`, -12, 12, 60),
          angleWithin(body, `clavicle_${side}.elev`, -4, 14, 40),
          angleWithin(body, `hip_${side}.abd`, 3, 10, 40),
          lockAngle(body, `knee_${side}.flex`, 50, 10),
          lockAngle(body, `hip_${side}.flex`, 10, 10),
        ]),
        within(({ frame }) => underHandles(body, frame), -0.01, 0.01, 400),
        within(({ frame }) => thighSwing(body, frame), 0.08, 0.2, 300),
        keepApart(body, SIDES.flatMap((side): [string, string][] => [[`forearm_${side}`, "head"], [`upperarm_${side}`, "chest"]])),
        mirrored(body, 40),
        lockAngle(body, "thoracic.flex", -8, 10),
        lockAngle(body, "neck.flex", 0, 8),
      ],
      effort: true,
      keyGoals: {
        start: SIDES.map((side) => angleWithin(body, `elbow_${side}.flex`, 0, 6, 80)),
        end: [
          within(({ frame }) => chinOver(body, frame), -0.02, 0.06, 300),
          within(({ frame }) => headAtHandles(body, frame), -0.06, 0.03, 300),
          ...SIDES.map((side) => angleWithin(body, `elbow_${side}.flex`, 115, 145, 60)),
        ],
      },
      tempo: hypertrophyTempo("toEnd"),
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => frame.pos[body.index.pelvis].y,
      ground: "grip_L",
      grasps,
      loads: [],
      support: { kind: "hanging" },
      required: [],
      phaseLabels: ["Pull", "Top", "Lower", "Hang"],
      checks: [
        ...checks,
        checkControlledLowering("You do not have to perform an extremely slow lowering phase, but you should actively control the entire descent rather than simply dropping down.", "toEnd"),
      ],
      cameraHint: { view: "Angle", azimuthDeg: -35, elevationDeg: 5 },
    };
  },
});
