import { anchorPoint, SIDES, type Body } from "../body";
import { everyFrame } from "../checks";
import { footContact, type FormCheck } from "../exercise";
import { holdGrasp } from "../grasp";
import { hackSquatMachine } from "../machines";
import {
  checkFlatBack,
  checkJointRange,
  checkJointWithinAt,
  checkNeutralNeck,
  plantBothFeetOnPlate,
  POSTURE_HINTS,
} from "../postures";
import { composeExercise } from "../scene";
import { kneeOffFootLine, lockAngle, mirrored } from "../solver";
import { HANDS_BY_HEAD, rideBackAndShoulderPads, slideBy } from "./_leg-machines";

const KG = 80;
const STANCE_X = 0.17;
const TOE_OUT = 0.25;
/** Heels this far up the footplate from its rear edge: the feet in the middle of the plate. */
const HEEL_ALONG = 0.15;
/** Carriage travel up its rails, solved with the pose as the one extra unknown; seeds for the top and the bottom. */
const TOP_TRAVEL = 0.47;
const BOTTOM_TRAVEL = 0.08;
/** Along the 45° rails, only that share of the carriage's weight bears on the shoulders. */
const ALONG_RAIL = Math.SQRT1_2;

const machine = hackSquatMachine({ drive: (_frame, extras) => ({ carriageTravel: extras[0] }) });
const checks = (body: Body): FormCheck[] => [
  ...SIDES.flatMap((side) => [
    checkJointWithinAt(
      `depth-${side}`,
      `${side === "L" ? "Left" : "Right"} knee bends past 90°`,
      "Squat down in a controlled manner by simultaneously bending at your knees and hips until your thighs are at least parallel to the foot plate.",
      `knee_${side}.flex`,
      "peak",
      95,
      125,
    ),
    checkJointWithinAt(
      `soft-lockout-${side}`,
      `${side === "L" ? "Left" : "Right"} knee straight or just bent at the top`,
      "In the starting position, your knees should be at least slightly bent to allow you to unlock the sled and begin your set.",
      `knee_${side}.flex`,
      "start",
      3,
      20,
    ),
  ]),
  {
    id: "knees-track-toes",
    label: "Knees track over the toes",
    cue: "Strive to keep each knee aligned with the second toe (the toe next to your big toe) or the third toe of that side's foot as you avoid letting your knees cave inward relative to your feet.",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) => Math.max(...SIDES.map((s) => Math.abs(kneeOffFootLine(body, frame, s)))) * 100,
        4,
        " cm off the foot line",
      ),
  },
  checkJointRange("knee-range", "Knees travel through the rep", "Squat down in a controlled manner by simultaneously bending at your knees and hips.", "knee_L.flex", 75),
  checkFlatBack("Rather than being rounded in a slouched posture, your back should be near a neutral position, like when you are normally standing upright."),
  checkNeutralNeck("Regardless, keep your neck near a neutral position, like when you are normally looking straight ahead while standing upright."),
];

export const spec = composeExercise({
  id: "hack-squat",
  catalogId: "1a25c6f170d88008a9adde9f71881c36",
  name: "Hack Squat",
  defaultLoadKg: KG,
  loadUnit: "total",
  machines: machine,
  setup(body, ctx) {
    const plate = machine.footplates!.footplate.surface;
    const grasps = [machine.grasp("L", "handle_L"), machine.grasp("R", "handle_R")];
    const stand = POSTURE_HINTS.standing;
    const arms = HANDS_BY_HEAD;
    return {
      hints: {
        start: { ...stand, ...arms, "root.y": 0.87, "root.z": -0.21, "root.pitch": -45, "hip.flex": 6, "hip.abd": 8, "hip.rot": 12, "knee.flex": 12, "ankle.dorsi": -22 },
        end: { ...stand, ...arms, "root.y": 0.6, "root.z": 0.07, "root.pitch": -45, "hip.flex": 95, "hip.abd": 12, "hip.rot": 14, "knee.flex": 110, "ankle.dorsi": 25 },
      },
      extras: 1,
      extraStart: [TOP_TRAVEL],
      goals: [
        ...rideBackAndShoulderPads(body, machine.surfaces!, slideBy(machine.rails!.carriage.dir)),
        ...plantBothFeetOnPlate(body, plate, STANCE_X, HEEL_ALONG, TOE_OUT, 40),
        // Fists beside the head with the elbows out: the thumbs point back toward the pad, which no grip style names.
        ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live)),
        mirrored(body, 6),
      ],
      keyGoals: {
        start: [lockAngle(body, "knee_L.flex", 10, 60), ({ q, push }) => push(2 * (q[body.dofCount] - TOP_TRAVEL))],
        end: [lockAngle(body, "knee_L.flex", 110, 30), ({ q, push }) => push(2 * (q[body.dofCount] - BOTTOM_TRAVEL))],
      },
      stiffness: { default: 1, lumbar: 10, thoracic: 10, neck: 4, clavicle: 12 },
      progress: (frame) => anchorPoint(body, frame, "sacrum").y,
      ground: "heel_L",
      grasps,
      loads: [],
      support: {
        kind: "supported",
        rail: true,
        passive: ["lumbar", "thoracic", "neck"],
        // The carriage presses the shoulders down its rails with the part of its weight the rails don't carry.
        contacts: [
          {
            kind: "rest",
            anchors: ["shoulderTop_L", "shoulderTop_R"],
            normal: [0, -Math.SQRT1_2, Math.SQRT1_2],
            share: ALONG_RAIL,
          },
          ...SIDES.map((side) => footContact(side)),
        ],
      },
      required: [
        { label: "Back pad", anchor: "upperBack", part: "hack-squat.back_pad" },
        { label: "Hips on the pad", anchor: "sacrum", part: "hack-squat.back_pad" },
        { label: "Left shoulder pad", anchor: "shoulderTop_L", part: "hack-squat.shoulder_pad_L" },
        { label: "Right shoulder pad", anchor: "shoulderTop_R", part: "hack-squat.shoulder_pad_R" },
        { label: "Left heel", anchor: "heel_L", part: "hack-squat.footplate_plate" },
        { label: "Right heel", anchor: "heel_R", part: "hack-squat.footplate_plate" },
        { label: "Left forefoot", anchor: "ballIn_L", part: "hack-squat.footplate_plate" },
        { label: "Right forefoot", anchor: "ballIn_R", part: "hack-squat.footplate_plate" },
      ],
      checks: checks(body),
      cameraHint: { view: "Side", elevationDeg: 10, zoom: 0.9 },
    };
  },
});
