import { anchorPoint, SIDES, type Body } from "../body";
import { everyFrame } from "../checks";
import { footContact, type FormCheck } from "../exercise";
import { holdGrasp } from "../grasp";
import { horizontalHackMachine } from "../machines";
import { checkFlatBack, checkJointRange, checkJointWithinAt, checkNeutralNeck, plantBothFeetOnPlate, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { kneeOffFootLine, lockAngle, mirrored } from "../solver";
import { HANDS_BY_HEAD, rideBackAndShoulderPads, slideBy } from "./_leg-machines";

const KG = 90;
const STANCE_X = 0.17;
const TOE_OUT = 0.10;
/** Heels this far up the upright plate from its lower edge: the feet in the middle of the platform. */
const HEEL_ALONG = 0.32;
/** Carriage travel away from the plate, solved with the pose as the one extra unknown; the seed for the top. */
const TOP_TRAVEL = 0.36;

const machine = horizontalHackMachine({ drive: (_frame, extras) => ({ carriageTravel: extras[0] }) });
const rail = machine.rails!.carriage.dir;

const checks = (body: Body): FormCheck[] => [
  ...SIDES.flatMap((side) => [
    checkJointWithinAt(
      `depth-${side}`,
      `${side === "L" ? "Left" : "Right"} knee bends past 90°`,
      "Reverse the movement by bending at your knees and hips in a controlled manner until you have returned to the starting position.",
      `knee_${side}.flex`,
      "peak",
      85,
      125,
    ),
    checkJointWithinAt(
      `lockout-${side}`,
      `${side === "L" ? "Left" : "Right"} knee straight or just bent at the top`,
      "Drive your feet into the platform to push yourself away from it as you simultaneously extend (straighten) your knees and hips.",
      `knee_${side}.flex`,
      "start",
      0,
      20,
    ),
  ]),
  {
    id: "stack-touches",
    label: "Weights touch down at the bottom",
    cue: "Position the sled to the setting closest to the foot platform that lets you keep your feet fully planted on the platform without rounding your lower back.",
    evaluate: ({ sequence, bottom }) => {
      const state = sequence.glbStates?.[bottom]?.[0]?.find((p) => p.node === "carriage")?.posOffset;
      const travel = state ? Math.hypot(...state) : Infinity;
      return { pass: travel <= 0.02, measured: `carriage ${(travel * 100).toFixed(1)} cm off its stop at the bottom` };
    },
  },
  {
    id: "knees-track-toes",
    label: "Knees track over the toes",
    cue: "Place your feet fully on the platform, near shoulder-width apart, with your toes pointing slightly outward.",
    evaluate: (context) =>
      everyFrame(context, (frame) => Math.max(...SIDES.map((s) => Math.abs(kneeOffFootLine(body, frame, s)))) * 100, 4, " cm off the foot line"),
  },
  checkJointRange("knee-range", "Knees travel through the rep", "Bend at your knees and hips in a controlled manner.", "knee_L.flex", 70),
  checkFlatBack("Lie down with your shoulders snugly against the shoulder pads and your back firmly supported by the backrest."),
  checkNeutralNeck("Keep your head on the pad and your neck neutral."),
];

export const spec = composeExercise({
  id: "horizontal-hack-squat",
  catalogId: "3575c6f170d880b4a611eae88e33ed83",
  name: "Horizontal Hack Squat",
  defaultLoadKg: KG,
  loadUnit: "total",
  machines: machine,
  setup(body, ctx) {
    const plate = machine.footplates!.footplate.surface;
    const grasps = [machine.grasp("L", "handle_L"), machine.grasp("R", "handle_R")];
    const lying = { ...POSTURE_HINTS.supineFloor, ...HANDS_BY_HEAD, "root.pitch": -80, "hip.abd": 10, "hip.rot": 0 };
    return {
      hints: {
        start: { ...lying, "root.y": 0.55, "root.z": 0.1, "hip.flex": 15, "knee.flex": 10, "ankle.dorsi": -10 },
        end: { ...lying, "root.y": 0.47, "root.z": 0.55, "hip.flex": 110, "knee.flex": 105, "ankle.dorsi": 20 },
      },
      extras: 1,
      extraStart: [TOP_TRAVEL],
      goals: [
        ...rideBackAndShoulderPads(body, machine.surfaces!, slideBy(rail)),
        ...plantBothFeetOnPlate(body, plate, STANCE_X, HEEL_ALONG, TOE_OUT, 40),
        // Fists beside the head with the elbows out: the thumbs point back toward the pad, which no grip style names.
        ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live)),
        mirrored(body, 6),
      ],
      keyGoals: {
        start: [lockAngle(body, "knee_L.flex", 10, 60), ({ q, push }) => push(2 * (q[body.dofCount] - TOP_TRAVEL))],
        // The bottom is the selected plates back on the stack: the carriage on its stop.
        end: [({ q, push }) => push(300 * q[body.dofCount])],
      },
      stiffness: { default: 1, lumbar: 10, thoracic: 10, neck: 4, clavicle: 12 },
      progress: (frame) => -anchorPoint(body, frame, "sacrum").z,
      ground: "sacrum",
      grasps,
      loads: [],
      support: {
        kind: "lying",
        rail: true,
        passive: ["lumbar", "thoracic", "neck"],
        // The stack pulls the carriage toward the plate along its rails, pressing the shoulders the same way.
        contacts: [
          { kind: "rest", anchors: ["shoulderTop_L", "shoulderTop_R"], normal: [-rail[0], -rail[1], -rail[2]], share: 1 },
          ...SIDES.map((side) => footContact(side)),
        ],
      },
      required: [
        { label: "Back pad", anchor: "upperBack", part: "horizontal-hack.back_pad" },
        { label: "Hips on the pad", anchor: "sacrum", part: "horizontal-hack.back_pad" },
        { label: "Left shoulder pad", anchor: "shoulderTop_L", part: "horizontal-hack.shoulder_pad_L" },
        { label: "Right shoulder pad", anchor: "shoulderTop_R", part: "horizontal-hack.shoulder_pad_R" },
        { label: "Left heel", anchor: "heel_L", part: "horizontal-hack.footplate" },
        { label: "Right heel", anchor: "heel_R", part: "horizontal-hack.footplate" },
        { label: "Left forefoot", anchor: "ballIn_L", part: "horizontal-hack.footplate" },
        { label: "Right forefoot", anchor: "ballIn_R", part: "horizontal-hack.footplate" },
      ],
      checks: checks(body),
      cameraHint: { view: "Side", elevationDeg: 10, zoom: 0.9 },
    };
  },
});
