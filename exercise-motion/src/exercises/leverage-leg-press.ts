import { Vector3 } from "three";
import { anchorPoint, SIDES, type Body } from "../body";
import { everyFrame } from "../checks";
import { footContact, type FormCheck } from "../exercise";
import { carried, holdGrasp } from "../grasp";
import { leverageLegPressMachine } from "../machines";
import {
  checkFlatBack,
  checkJointWithinAt,
  checkNeutralNeck,
  plantBothFeetOnPlate,
  POSTURE_HINTS,
  restBackOnPad,
} from "../postures";
import { composeExercise } from "../scene";
import { kneeOffFootLine, lockAngle, mirrored, pin, restOnPlane, within } from "../solver";

const KG = 120;
const STANCE_X = 0.15;
const TOE_OUT = 0.2;
/** Heels this far up the footplate from its lower edge: the feet in the middle of the platform. */
const HEEL_ALONG = 0.14;
/** The arm's swing off its stop, solved with the pose as the one extra unknown; the seed for the top of the rep. */
const PRESS_TOP = 25;

const machine = leverageLegPressMachine({ drive: (_frame, extras) => ({ pressDeg: extras[0] }) });
const plate = machine.footplates!.footplate.surface;
/** The hanging arm pushes the soles square to itself, toward the lifter: the plate's arc runs about 10° above level. */
const PUSH = new Vector3(0, -Math.sin((10 * Math.PI) / 180), -Math.cos((10 * Math.PI) / 180));
const armDeg = (q: Float64Array, body: Body) => q[body.dofCount];

const checks = (body: Body): FormCheck[] => [
  ...SIDES.flatMap((side) => [
    checkJointWithinAt(
      `depth-${side}`,
      `${side === "L" ? "Left" : "Right"} knee bent at least 90° at the bottom`,
      "People can reach the point where their knees are bent by at least 90 degrees.",
      `knee_${side}.flex`,
      "peak",
      85,
      120,
    ),
    checkJointWithinAt(
      `lockout-${side}`,
      `${side === "L" ? "Left" : "Right"} knee straight or just bent at the top`,
      "Based on your preference, you can finish with your knees fully straightened or ever so slightly bent.",
      `knee_${side}.flex`,
      "start",
      0,
      15,
    ),
  ]),
  {
    id: "knees-track-toes",
    label: "Knees track over the toes",
    cue: "Strive to keep each knee aligned with the second toe (the toe next to your big toe) or the third toe of that side’s foot as you avoid letting your knees cave inward relative to your feet.",
    evaluate: (context) =>
      everyFrame(context, (frame) => Math.max(...SIDES.map((s) => Math.abs(kneeOffFootLine(body, frame, s)))) * 100, 4, " cm off the foot line"),
  },
  checkFlatBack("Continue bending your knees and hips through the full range of motion you can while keeping your buttocks firmly on the seat, lower back flat against the backrest, and heels fully on the platform."),
  checkNeutralNeck("Regardless, keep your neck near a neutral position, like when you are normally looking straight ahead while standing upright."),
];

export const spec = composeExercise({
  id: "leverage-leg-press",
  catalogId: "3105c6f170d8805a8e91c9ad449c185a",
  name: "Leverage Leg Press",
  defaultLoadKg: KG,
  loadUnit: "total",
  machines: machine,
  setup(body, ctx) {
    const seat = machine.surfaces!.seat;
    const back = machine.surfaces!.back;
    const grasps = [machine.grasp("L", "handle_L"), machine.grasp("R", "handle_R")];
    const buttocks = new Vector3(0, seat.origin[1] - 0.01, seat.origin[2] - 0.06);
    const s = POSTURE_HINTS.seated;
    const seatedAt = { "root.y": seat.origin[1] + 0.09, "root.z": seat.origin[2] - 0.04, "root.pitch": -35 };
    const arms = { "shoulder.elev": 25, "shoulder.plane": 60, "elbow.flex": 20, "forearm.pron": 0, "clavicle.prot": 0, "clavicle.elev": 0 };
    return {
      hints: {
        start: { ...s, ...seatedAt, ...arms, "hip.flex": 70, "hip.abd": 12, "hip.rot": 10, "knee.flex": 10, "ankle.dorsi": -13 },
        end: { ...s, ...seatedAt, ...arms, "hip.flex": 105, "hip.abd": 12, "hip.rot": 10, "knee.flex": 96, "ankle.dorsi": 14 },
      },
      extras: 1,
      extraStart: [PRESS_TOP],
      goals: [
        ...restBackOnPad(body, back, { sacrumAlong: null, occiputAlong: null }),
        restOnPlane(body, "occiput", new Vector3(...back.origin), new Vector3(...back.normal), 30, 0.004),
        // "Keep your buttocks firmly planted on the seat": one spot on it for the whole rep.
        pin(body, "pelvisBottom", () => buttocks, 80, "yz"),
        ...plantBothFeetOnPlate(body, plate, STANCE_X, HEEL_ALONG, TOE_OUT, 120, carried(machine.carrier("footplate")!, ctx.live)),
        ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { style: "neutral" })),
        ...SIDES.map((side) => within(({ frame }) => kneeOffFootLine(body, frame, side), -0.03, 0.03, 300)),
        mirrored(body, 6),
      ],
      keyGoals: {
        start: [lockAngle(body, "knee_L.flex", 6, 60)],
        // The bottom is the arm back on its stop.
        end: [({ q, push }) => push(3 * armDeg(q, body))],
      },
      stiffness: { default: 1, lumbar: 10, thoracic: 10, neck: 4, clavicle: 12 },
      progress: (frame) => -anchorPoint(body, frame, "heel_L").z,
      ground: "sacrum",
      grasps,
      loads: [],
      support: {
        kind: "supported",
        rail: true,
        passive: ["lumbar", "thoracic", "neck"],
        contacts: [{ kind: "rest", anchors: SIDES.flatMap((side) => footContact(side).anchors), normal: [PUSH.x, PUSH.y, PUSH.z], share: 1 }],
      },
      required: [
        { label: "Seat", anchor: "pelvisBottom", part: "leverage-leg-press.seat_pad" },
        { label: "Backrest", anchor: "upperBack", part: "leverage-leg-press.back_pad" },
        { label: "Left heel", anchor: "heel_L", part: "leverage-leg-press.footplate" },
        { label: "Right heel", anchor: "heel_R", part: "leverage-leg-press.footplate" },
        { label: "Left forefoot", anchor: "ballIn_L", part: "leverage-leg-press.footplate" },
        { label: "Right forefoot", anchor: "ballIn_R", part: "leverage-leg-press.footplate" },
      ],
      checks: checks(body),
      cameraHint: { view: "Side", elevationDeg: 8, zoom: 1.1 },
    };
  },
});
