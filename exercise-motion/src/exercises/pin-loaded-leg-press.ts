import { Vector3 } from "three";
import { anchorPoint, SIDES, type Body } from "../body";
import { everyFrame } from "../checks";
import { footContact, type FormCheck } from "../exercise";
import { carried, holdGrasp } from "../grasp";
import { seatedLegPressMachine } from "../machines";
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

const KG = 80;
/** Heels this far either side of the midline, toes turned slightly out: near shoulder width. */
const STANCE_X = 0.17;
const TOE_OUT = 0.2;
/** Heels this far up the footplate from its lower edge: the feet in the middle of the platform. */
const HEEL_ALONG = 0.14;

const machine = seatedLegPressMachine({ drive: (_frame, extras) => ({ sledTravel: extras[0] }) });
const plate = machine.footplates!.sled.surface;
/** The cable pulls the sled straight back along its rails; the plate leans back from upright, so the push square to it is larger. */
const plateNormal = new Vector3(...plate.normal);
const ALONG_RAIL = 1 / -plateNormal.z;
const STACK_REST = 0;

const sledTravel = (q: Float64Array, body: Body) => q[body.dofCount];

const checks = (body: Body): FormCheck[] => [
  ...SIDES.flatMap((side) => [
    checkJointWithinAt(
      `knees-90-${side}`,
      `${side === "L" ? "Left" : "Right"} knee near 90° with the weights down`,
      "As a general starting point, you can find the seat setting that allows your knees to be bent by about 90 degrees when your feet are on the platform.",
      `knee_${side}.flex`,
      "peak",
      80,
      110,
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
    id: "stack-touches",
    label: "Weights touch down at the bottom",
    cue: "A sign of an appropriately controlled movement is having the weights you selected lightly contact the rest of the weight stack at the end range.",
    evaluate: ({ sequence, bottom }) => {
      // The sled pulls the stack one for one, so the sled back at its stop is the selected plates back on the stack.
      const travel = sequence.glbStates?.[bottom]?.[0]?.find((p) => p.node === "sled")?.posOffset?.[2] ?? Infinity;
      return { pass: travel <= 0.01, measured: `sled ${(travel * 100).toFixed(1)} cm off its stop at the bottom` };
    },
  },
  {
    id: "knees-track-toes",
    label: "Knees track over the toes",
    cue: "Strive to keep each knee aligned with the second toe (the toe next to your big toe) or the third toe of that side’s foot as you avoid letting your knees cave inward relative to your feet.",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) => Math.max(...SIDES.map((s) => Math.abs(kneeOffFootLine(body, frame, s)))) * 100,
        4,
        " cm off the foot line",
      ),
  },
  {
    id: "stance",
    label: "Feet near shoulder width, toes slightly out",
    cue: "Place your feet fully on the middle of the foot platform, near shoulder width apart, with your toes pointing slightly outward.",
    evaluate: ({ frames, top }) => {
      const heels = anchorPoint(body, frames[top], "heel_L").x - anchorPoint(body, frames[top], "heel_R").x;
      const shoulders = frames[top].pos[body.index.shoulder_L].x - frames[top].pos[body.index.shoulder_R].x;
      const ratio = heels / shoulders;
      return { pass: ratio >= 0.8 && ratio <= 1.3, measured: `heels ${(ratio * 100).toFixed(0)}% of shoulder width apart` };
    },
  },
  checkFlatBack(
    "With the appropriate seat position, you should be able to avoid rounding your lower back at the end range of this motion.",
  ),
  checkNeutralNeck(
    "Regardless, keep your neck near a neutral position, like when you are normally looking straight ahead while standing upright.",
  ),
];

export const spec = composeExercise({
  id: "pin-loaded-leg-press",
  catalogId: "1a25c6f170d8802ea9b9ce71cd9d3d67",
  name: "Pin-Loaded Leg Press",
  defaultLoadKg: KG,
  loadUnit: "total",
  machines: machine,
  setup(body, ctx) {
    const seat = machine.surfaces!.seat;
    const back = machine.surfaces!.back;
    const grasps = [machine.grasp("L", "handle_L"), machine.grasp("R", "handle_R")];
    const buttocks = new Vector3(0, seat.origin[1] - 0.01, seat.origin[2] - 0.08);
    const s = POSTURE_HINTS.seated;
    const seatedAt = { "root.y": seat.origin[1] + 0.09, "root.z": seat.origin[2] - 0.04, "root.pitch": -25 };
    const arms = { "shoulder.elev": 25, "shoulder.plane": 60, "elbow.flex": 20, "forearm.pron": 0, "clavicle.prot": 0, "clavicle.elev": 0 };
    return {
      hints: {
        start: { ...s, ...seatedAt, ...arms, "hip.flex": 75, "hip.abd": 12, "hip.rot": 10, "knee.flex": 10, "ankle.dorsi": -5 },
        end: { ...s, ...seatedAt, ...arms, "hip.flex": 115, "hip.abd": 14, "hip.rot": 10, "knee.flex": 95, "ankle.dorsi": 15 },
      },
      extras: 1,
      extraStart: [0.3],
      goals: [
        ...restBackOnPad(body, back, { sacrumAlong: null, occiputAlong: null }),
        restOnPlane(body, "occiput", new Vector3(...back.origin), new Vector3(...back.normal), 30, 0.004),
        // "Keeping your buttocks firmly planted on the seat": one spot on it for the whole rep, not sliding back mid-press.
        pin(body, "pelvisBottom", () => buttocks, 80, "yz"),
        ...plantBothFeetOnPlate(body, plate, STANCE_X, HEEL_ALONG, TOE_OUT, 120, carried(machine.carrier("sled")!, ctx.live)),
        ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { style: "neutral" })),
        ...SIDES.map((side) => within(({ frame }) => kneeOffFootLine(body, frame, side), -0.03, 0.03, 300)),
        mirrored(body, 6),
      ],
      keyGoals: {
        start: [lockAngle(body, "knee_L.flex", 6, 60)],
        // The bottom is where the selected plates come to rest on the stack.
        end: [({ q, push }) => push(300 * (sledTravel(q, body) - STACK_REST))],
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
        // The stack's cable pulls the sled back along its rails, which press both soles square to the leaning plate.
        contacts: [
          {
            kind: "rest",
            anchors: SIDES.flatMap((side) => footContact(side).anchors),
            normal: [plateNormal.x, plateNormal.y, plateNormal.z],
            share: ALONG_RAIL,
          },
        ],
      },
      required: [
        { label: "Seat", anchor: "pelvisBottom", part: "seated-leg-press.seat_pad" },
        { label: "Backrest", anchor: "upperBack", part: "seated-leg-press.back_pad" },
        { label: "Left heel", anchor: "heel_L", part: "seated-leg-press.footplate" },
        { label: "Right heel", anchor: "heel_R", part: "seated-leg-press.footplate" },
        { label: "Left forefoot", anchor: "ballIn_L", part: "seated-leg-press.footplate" },
        { label: "Right forefoot", anchor: "ballIn_R", part: "seated-leg-press.footplate" },
      ],
      checks: checks(body),
      cameraHint: { view: "Side", elevationDeg: 8, zoom: 1.1 },
    };
  },
});
