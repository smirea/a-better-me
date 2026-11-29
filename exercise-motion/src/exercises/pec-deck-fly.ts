import { Vector3 } from "three";
import { SIDES, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { gripCenter, holdGrasp, type Grasp } from "../grasp";
import { handOnLever, leverLoad } from "../levers";
import { deg } from "../math";
import { PEC_DECK_LIFT, pecDeckMachine } from "../machines";
import { checkNeutralNeck, plantBothFeet, restBackOnPad } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, restOnPlane, within } from "../solver";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

const LOAD_KG = 50;
/** The seat lowered until the handles sit a little below the shoulders with the upper arms level. */
const SEAT = -0.02;
/** The pins stop the arms a little behind the T, where the stack rests. */
const REST_DEG = 95;

/** Read at bind, arms straight ahead, which is what the arm angles are measured from. */
const still = pecDeckMachine({ seatOffset: SEAT, restDeg: REST_DEG, openDeg: 0 });
const pivots = { L: still.pivots!.arm_L, R: still.pivots!.arm_R };
const bindHandles = { L: still.handles!.handle_L.pos, R: still.handles!.handle_R.pos };
/** Each arm lifts the stack `PEC_DECK_LIFT` per radian it turns, and its handle sits this far from the axle. */
const RADIUS = Math.hypot(bindHandles.L[0] - pivots.L.origin[0], bindHandles.L[2] - pivots.L.origin[2]);
const SHARE = PEC_DECK_LIFT / RADIUS / 2;

/** How far the arm has swung out from straight ahead, in degrees: the left arm turns positively about +Y to open. */
const opening = (body: Body, grasp: Grasp) => {
  const turn = handOnLever(body, grasp, pivots[grasp.side], bindHandles[grasp.side]);
  const sign = grasp.side === "L" ? 1 : -1;
  return (frame: Frame) => sign * deg(turn(frame));
};

/** How thick the closed fingers are around a handle. */
const FINGERS = 0.024;

/**
 * The gap between the two closed hands, in metres. With the fingers wrapped round them the handles can't meet before
 * the hands do, so "just about to contact" is read between the hands.
 */
function handleGap(body: Body, frame: Frame, grasps: Grasp[]) {
  const [l, r] = grasps.map((g) => gripCenter(body, frame, g.side, g.grip, g.handle.radius));
  return l.distanceTo(r) - grasps.reduce((sum, g) => sum + g.handle.radius + FINGERS, 0);
}

export const spec = composeExercise({
  id: "pec-deck-fly",
  catalogId: "1a15c6f170d8804d834cef49a7b23f12",
  name: "Pec Deck Fly",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  machines: (body) => {
    const left = opening(body, still.grasp("L", "handle_L"));
    const right = opening(body, still.grasp("R", "handle_R"));
    return pecDeckMachine({ seatOffset: SEAT, restDeg: REST_DEG, drive: (frame) => ({ openDegL: left(frame), openDegR: right(frame) }) });
  },
  setup(body, ctx) {
    const machine = ctx.machine!;
    const seat = machine.surfaces!.seat;
    const back = machine.surfaces!.back;
    const grasps = SIDES.map((side) => machine.grasp(side, `handle_${side}`));
    const open = opening(body, grasps[0]);
    const checks: FormCheck[] = [
      {
        id: "t-position",
        label: "Arms start in a T",
        cue: "While sitting with your back against the backrest, spread your arms backward into a “T-position” through your available range of motion.",
        evaluate: ({ angles, top }) => {
          const plane = Math.max(...SIDES.map((s) => deg(angles[top][`shoulder_${s}.plane`])));
          return { pass: plane <= 8, measured: `upper arms ${plane.toFixed(0)}° forward of the shoulders' line at the start` };
        },
      },
      {
        id: "arms-level",
        label: "Upper arms level or a little lower",
        cue: "Adjust the height of the seat so that your upper arms can be parallel with the floor or a little lower while grasping the handles.",
        evaluate: (context) =>
          everyFrame(
            context,
            (_, a) => Math.max(...SIDES.map((s) => Math.max(0, 70 - deg(a[`shoulder_${s}.elev`]), deg(a[`shoulder_${s}.elev`]) - 92))),
            0,
            "° outside level to a little below",
          ),
      },
      {
        id: "handles-meet",
        label: "Handles come together",
        cue: "Pull your arms together as the handles move toward each other until they are just about to contact each other or until they lightly contact each other.",
        evaluate: ({ frames, bottom }) => {
          const gap = handleGap(body, frames[bottom], grasps) * 100;
          return { pass: gap <= 3, measured: `hands on the handles ${gap.toFixed(1)} cm apart at the finish` };
        },
      },
      {
        id: "elbows-soft",
        label: "Slight bend in the elbows",
        cue: "Spread your arms apart into the “T-position” with a slight bend in your elbows before grasping the handles with a neutral grip (i.e., palms facing forward).",
        evaluate: (context) =>
          everyFrame(
            context,
            (_, a) => Math.max(...SIDES.map((s) => Math.max(0, 5 - deg(a[`elbow_${s}.flex`]), deg(a[`elbow_${s}.flex`]) - 30))),
            0,
            "° outside a slight bend",
          ),
      },
      {
        id: "blades-back",
        label: "Shoulder blades stay pulled back",
        cue: "Pull your shoulder blades back together. Keep your shoulder blades in this tucked back position throughout the set.",
        evaluate: (context) =>
          everyFrame(context, (_, a) => Math.max(...SIDES.map((s) => deg(a[`clavicle_${s}.prot`]))), -6, "° of protraction"),
      },
      checkNeutralNeck("While sitting with your back against the backrest, spread your arms backward into a “T-position” through your available range of motion."),
    ];
    const sitting = {
      "root.y": seat.origin[1] + 0.085,
      "root.z": back.origin[2] + 0.11,
      "hip.flex": 88,
      "hip.abd": 10,
      "knee.flex": 82,
      "clavicle.prot": -14,
      "shoulder.elev": 84,
      "elbow.flex": 15,
      "forearm.pron": 0,
    };
    return {
      hints: {
        // The T with thumbs up and palms forward turns each upper arm fully outward.
        start: { ...sitting, "shoulder.plane": -4, "shoulder.twist": -85, "forearm.pron": 5 },
        end: { ...sitting, "shoulder.plane": 86, "shoulder.twist": -10, "forearm.pron": 5 },
      },
      goals: [
        ...plantBothFeet(body, 0.16, seat.origin[2] + 0.3, 0.1, 0, 80),
        restOnPlane(body, "pelvisBottom", new Vector3(...seat.origin), new Vector3(...seat.normal), 300, 0.008),
        ...restBackOnPad(body, back, { sacrumAlong: null, occiputAlong: null, weight: 200 }),
        ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { style: "neutral", weight: 150, align: 16 })),
        mirrored(body, 40),
        ...SIDES.map((s) => angleWithin(body, `clavicle_${s}.prot`, -28, -9, 40)),
        ...SIDES.map((s) => angleWithin(body, `clavicle_${s}.elev`, -5, 12, 40)),
        ...SIDES.map((s) => angleWithin(body, `elbow_${s}.flex`, 8, 25, 40)),
        ...SIDES.map((s) => angleWithin(body, `shoulder_${s}.elev`, 72, 90, 40)),
        ...SIDES.map((s) => angleWithin(body, `wrist_${s}.flex`, -20, 20, 30)),
        lockAngle(body, "lumbar.flex", -4, 20),
        lockAngle(body, "thoracic.flex", -4, 20),
        lockAngle(body, "neck.flex", 0, 6),
      ],
      effort: true,
      keyGoals: {
        start: SIDES.map((s) => angleWithin(body, `shoulder_${s}.plane`, -8, 4, 40)),
        end: [within(({ frame }) => handleGap(body, frame, grasps), 0.004, 0.025, 200)],
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => -open(frame) / 57.3,
      ground: "pelvisBottom",
      grasps,
      // Each palm leans on its handle: the arm falls back open, the left one turning positively about +Y.
      loads: grasps.map((g) => leverLoad(g, SHARE, pivots[g.side], g.side === "L" ? 1 : -1, "press")),
      support: { kind: "seated", passive: ["hip", "knee", "ankle"], contacts: [{ kind: "rest", anchors: ["upperBack"], normal: back.normal }] },
      required: [
        { label: "Seat", anchor: "pelvisBottom", part: "pec-deck.seat_pad" },
        { label: "Back pad", anchor: "upperBack", part: "pec-deck.back_pad" },
        ...SIDES.flatMap((side: Side) =>
          (["heel", "ballIn"] as const).map((part) => ({ label: `${side === "L" ? "Left" : "Right"} ${part}`, anchor: `${part}_${side}`, surfaceY: 0 })),
        ),
      ],
      checks: [...checks, checkControlledLowering(
        "Reverse the motion by spreading your arms in a controlled manner until you have returned to your starting position (i.e., the “T-position”).",
        "toEnd",
      )],
      tempo: hypertrophyTempo("toEnd"),
      phaseLabels: ["Squeeze", "Hold", "Open", "Stretch"],
      cameraHint: { view: "Angle", azimuthDeg: -30, elevationDeg: 18 },
    };
  },
});
