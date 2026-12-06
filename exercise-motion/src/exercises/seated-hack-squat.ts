import { anchorPoint, SIDES, type Body } from "../body";
import { everyFrame } from "../checks";
import { footContact, type FormCheck } from "../exercise";
import { holdGrasp } from "../grasp";
import { seatedHackMachine } from "../machines";
import { checkFlatBack, checkJointRange, checkJointWithinAt, checkNeutralNeck, plantBothFeetOnPlate, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { kneeOffFootLine, lockAngle, mirrored } from "../solver";
import { restOnMovingPad, slideBy } from "./_leg-machines";

const KG = 100;
const STANCE_X = 0.17;
const TOE_OUT = 0.15;
/** Heels this far up the ramp from its lower edge: the feet in the middle of the platform. */
const HEEL_ALONG = 0.12;
/** Carriage travel up the rails, solved with the pose as the one extra unknown; the seed for the top. */
const TOP_TRAVEL = 0.30;
/** The plates ride the carriage up 35° rails, so that share of their weight bears along the rails. */
const ALONG_RAIL = Math.sin((35 * Math.PI) / 180);

const machine = seatedHackMachine({ drive: (_frame, extras) => ({ carriageTravel: extras[0] }) });
const rail = machine.rails!.carriage.dir;

const checks = (body: Body): FormCheck[] => [
  ...SIDES.flatMap((side) => [
    checkJointWithinAt(
      `depth-${side}`,
      `${side === "L" ? "Left" : "Right"} knee bent at least 90° at the bottom`,
      "Continue lowering the sled through the full range of motion you can while keeping your buttocks firmly on the seat, lower back flat against the backrest, and heels fully on the platform.",
      `knee_${side}.flex`,
      "peak",
      85,
      125,
    ),
    checkJointWithinAt(
      `lockout-${side}`,
      `${side === "L" ? "Left" : "Right"} knee straight or just bent at the top`,
      "Straighten your knees by pushing yourself away from the platform.",
      `knee_${side}.flex`,
      "start",
      0,
      20,
    ),
  ]),
  {
    id: "knees-track-toes",
    label: "Knees track over the toes",
    cue: "Place your feet fully on the middle of the foot platform, near shoulder-width apart, with your toes pointing slightly outward.",
    evaluate: (context) =>
      everyFrame(context, (frame) => Math.max(...SIDES.map((s) => Math.abs(kneeOffFootLine(body, frame, s)))) * 100, 4, " cm off the foot line"),
  },
  checkJointRange("knee-range", "Knees travel through the rep", "Bend at your knees and hips to lower the sled toward the platform in a controlled manner.", "knee_L.flex", 60),
  checkFlatBack("Sit down with your buttocks fully on the seat and your lower back firmly supported by the backrest."),
  checkNeutralNeck("Keep your neck neutral, looking straight ahead."),
];

export const spec = composeExercise({
  id: "seated-hack-squat",
  catalogId: "2fe5c6f170d88053bd4dd1f084745107",
  name: "Seated Hack Squat",
  defaultLoadKg: KG,
  loadUnit: "total",
  machines: machine,
  setup(body, ctx) {
    const plate = machine.footplates!.footplate.surface;
    const { seat, back } = machine.surfaces!;
    const grasps = [machine.grasp("L", "handle_L"), machine.grasp("R", "handle_R")];
    const slide = slideBy(rail);
    const arms = { "shoulder.elev": 22, "shoulder.plane": 50, "elbow.flex": 20, "forearm.pron": 0, "clavicle.prot": 0, "clavicle.elev": 0 };
    const sitting = { ...POSTURE_HINTS.seated, ...arms, "root.pitch": -20, "hip.abd": 10, "hip.rot": 6 };
    return {
      hints: {
        start: { ...sitting, "root.y": 0.71 + 0.57 * TOP_TRAVEL, "root.z": -0.12 - 0.82 * TOP_TRAVEL, "hip.flex": 55, "knee.flex": 10, "ankle.dorsi": -10 },
        end: { ...sitting, "root.y": 0.71, "root.z": -0.12, "hip.flex": 105, "knee.flex": 100, "ankle.dorsi": 15 },
      },
      extras: 1,
      extraStart: [TOP_TRAVEL],
      goals: [
        restOnMovingPad(body, "pelvisBottom", seat, slide, 60, 0.008),
        restOnMovingPad(body, "upperBack", back, slide),
        restOnMovingPad(body, "sacrum", back, slide),
        ...plantBothFeetOnPlate(body, plate, STANCE_X, HEEL_ALONG, TOE_OUT, 40),
        ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { style: "neutral", weight: 120 })),
        mirrored(body, 6),
      ],
      keyGoals: {
        start: [lockAngle(body, "knee_L.flex", 8, 60)],
        // The bottom is the carriage back on its stop.
        end: [({ q, push }) => push(300 * q[body.dofCount])],
      },
      stiffness: { default: 1, lumbar: 10, thoracic: 10, neck: 4, clavicle: 12 },
      progress: (frame) => anchorPoint(body, frame, "pelvisBottom").y,
      ground: "heel_L",
      grasps,
      loads: [],
      support: {
        kind: "supported",
        rail: true,
        passive: ["lumbar", "thoracic", "neck"],
        // The loaded carriage presses the lifter down its rails through the seat and the back pad.
        contacts: [
          { kind: "rest", anchors: ["pelvisBottom", "upperBack"], normal: [-rail[0], -rail[1], -rail[2]], share: ALONG_RAIL },
          ...SIDES.map((side) => footContact(side)),
        ],
      },
      required: [
        { label: "Seat", anchor: "pelvisBottom", part: "horizontal-hack-seated.seat_pad" },
        { label: "Backrest", anchor: "upperBack", part: "horizontal-hack-seated.back_pad" },
        { label: "Left heel", anchor: "heel_L", part: "horizontal-hack-seated.footplate_plate" },
        { label: "Right heel", anchor: "heel_R", part: "horizontal-hack-seated.footplate_plate" },
        { label: "Left forefoot", anchor: "ballIn_L", part: "horizontal-hack-seated.footplate_plate" },
        { label: "Right forefoot", anchor: "ballIn_R", part: "horizontal-hack-seated.footplate_plate" },
      ],
      checks: checks(body),
      cameraHint: { view: "Side", elevationDeg: 8, zoom: 1.0 },
    };
  },
});
