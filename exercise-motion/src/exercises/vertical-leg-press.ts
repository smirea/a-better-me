import { anchorPoint, SIDES, type Body } from "../body";
import { everyFrame } from "../checks";
import { footContact, type FormCheck } from "../exercise";
import { carried, holdGrasp } from "../grasp";
import { verticalLegPressMachine } from "../machines";
import {
  checkFlatBack,
  checkJointRange,
  checkJointWithinAt,
  checkNeutralNeck,
  plantBothFeetOnPlate,
  POSTURE_HINTS,
  restBackOnPad,
} from "../postures";
import { composeExercise } from "../scene";
import { kneeOffFootLine, lockAngle, mirrored } from "../solver";

// The catalog has no instructions for this one; the cues are the standard vertical leg press cues.
const KG = 60;
const STANCE_X = 0.16;
const TOE_OUT = 0.25;
/** Heels this far along the overhead plate from its far edge, toes toward the head: the feet over the hips, where the knees come at the bottom. */
const HEEL_ALONG = 0.11;
/** Sled travel straight up, solved with the pose as the one extra unknown; the seed for the top of the rep. */
const SLED_TOP = 0.42;

const machine = verticalLegPressMachine({ drive: (_frame, extras) => ({ sledTravel: extras[0] }) });

const checks = (body: Body): FormCheck[] => [
  ...SIDES.flatMap((side) => [
    checkJointWithinAt(
      `depth-${side}`,
      `${side === "L" ? "Left" : "Right"} knee bends as deep as the hips allow`,
      "Lower the platform under control until your knees are bent to about 90 degrees, or as far as your hips allow with your lower back on the pad.",
      `knee_${side}.flex`,
      "peak",
      60,
      110,
    ),
    checkJointWithinAt(
      `soft-lockout-${side}`,
      `${side === "L" ? "Left" : "Right"} knee straight or just bent at the top`,
      "Press the platform up until your knees are straight or just slightly bent, without locking them hard.",
      `knee_${side}.flex`,
      "start",
      0,
      20,
    ),
  ]),
  {
    id: "knees-track-toes",
    label: "Knees track over the toes",
    cue: "Keep each knee in line with your toes as you lower and press the platform.",
    evaluate: (context) =>
      everyFrame(context, (frame) => Math.max(...SIDES.map((s) => Math.abs(kneeOffFootLine(body, frame, s)))) * 100, 4, " cm off the foot line"),
  },
  checkJointRange("knee-range", "Knees travel through the rep", "Lower the platform under control by bending your knees and hips.", "knee_L.flex", 50),
  checkFlatBack("Keep your lower back and hips flat on the pad throughout the rep."),
  checkNeutralNeck("Rest your head on the pad and keep your neck relaxed and neutral."),
];

export const spec = composeExercise({
  id: "vertical-leg-press",
  catalogId: "2fe5c6f170d880ffb230ffceb58e711c",
  name: "Vertical Leg Press",
  defaultLoadKg: KG,
  loadUnit: "total",
  machines: machine,
  setup(body, ctx) {
    const back = machine.surfaces!.back;
    const plate = machine.footplates!.sled.surface;
    const grasps = [machine.grasp("L", "handle_L"), machine.grasp("R", "handle_R")];
    const lying = { ...POSTURE_HINTS.supineFloor, "root.y": 0.44, "root.z": 0.02, "root.pitch": -90 };
    const arms = { "shoulder.elev": 18, "shoulder.plane": 20, "elbow.flex": 30, "forearm.pron": 0, "clavicle.prot": 0, "clavicle.elev": 0 };
    return {
      hints: {
        start: { ...lying, ...arms, "hip.flex": 80, "hip.abd": 10, "hip.rot": 10, "knee.flex": 12, "ankle.dorsi": 0 },
        end: { ...lying, ...arms, "hip.flex": 115, "hip.abd": 14, "hip.rot": 10, "knee.flex": 66, "ankle.dorsi": 22 },
      },
      extras: 1,
      extraStart: [SLED_TOP],
      goals: [
        ...restBackOnPad(body, back, { sacrumAlong: 0.06, occiputAlong: null }),
        ...plantBothFeetOnPlate(body, plate, STANCE_X, HEEL_ALONG, TOE_OUT, 40, carried(machine.carrier("sled")!, ctx.live)),
        ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { style: "neutral" })),
        mirrored(body, 6),
      ],
      keyGoals: {
        start: [lockAngle(body, "knee_L.flex", 10, 60), ({ q, push }) => push(q[body.dofCount] - SLED_TOP)],
        end: [lockAngle(body, "knee_L.flex", 66, 10)],
      },
      stiffness: { default: 1, lumbar: 10, thoracic: 10, neck: 4, clavicle: 12 },
      progress: (frame) => anchorPoint(body, frame, "heel_L").y,
      ground: "sacrum",
      grasps,
      loads: [],
      support: {
        kind: "lying",
        rail: true,
        passive: ["lumbar", "thoracic", "neck"],
        // The sled presses both soles straight down with its whole weight.
        contacts: [{ kind: "rest", anchors: SIDES.flatMap((side) => footContact(side).anchors), normal: [0, -1, 0], share: 1 }],
      },
      required: [
        { label: "Back pad", anchor: "upperBack", part: "vertical-leg-press.back_pad" },
        { label: "Left heel", anchor: "heel_L", part: "vertical-leg-press.footplate" },
        { label: "Right heel", anchor: "heel_R", part: "vertical-leg-press.footplate" },
        { label: "Left forefoot", anchor: "ballIn_L", part: "vertical-leg-press.footplate" },
        { label: "Right forefoot", anchor: "ballIn_R", part: "vertical-leg-press.footplate" },
      ],
      checks: checks(body),
      cameraHint: { view: "Side", elevationDeg: 10, zoom: 0.9 },
    };
  },
});
