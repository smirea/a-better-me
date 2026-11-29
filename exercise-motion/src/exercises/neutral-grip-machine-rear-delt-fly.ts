import { Vector3 } from "three";
import { anchorPoint, SIDES, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { gripCenter, holdGrasp, type Grasp } from "../grasp";
import { handOnLever, leverLoad } from "../levers";
import { deg } from "../math";
import { PEC_DECK_LIFT, pecDeckMachine } from "../machines";
import { checkNeutralNeck, plantBothFeet } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, restOnPlane, within } from "../solver";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

const LOAD_KG = 35;
const SEAT = -0.02;
/** The pins stop the arms with the handles together in front of a lifter facing the pad, where the stack rests. */
const REST_DEG = 192;
/** Turned round so the lifter, facing the pad, still faces +Z. */
const YAW = 180;

const still = pecDeckMachine({ seatOffset: SEAT, restDeg: REST_DEG, openDeg: 0, yawDeg: YAW });
/** Facing the pad, the lifter's left hand holds the machine's right arm. */
const ARM: Record<Side, "L" | "R"> = { L: "R", R: "L" };
const pivot = (side: Side) => still.pivots![`arm_${ARM[side]}`];
const bindHandle = (side: Side) => still.handles![`handle_${ARM[side]}`].pos;
const RADIUS = Math.hypot(bindHandle("L")[0] - pivot("L").origin[0], bindHandle("L")[2] - pivot("L").origin[2]);
const SHARE = PEC_DECK_LIFT / RADIUS / 2;

/**
 * How far the machine arm a hand holds has swung out from straight ahead of the pad, in degrees: the machine's left
 * arm turns positively about +Y to open. Facing the pad the arms work past 180°, so the turn is read on 0–360°.
 */
const opening = (body: Body, grasp: Grasp) => {
  const turn = handOnLever(body, grasp, pivot(grasp.side), bindHandle(grasp.side));
  const sign = ARM[grasp.side] === "L" ? 1 : -1;
  return (frame: Frame) => {
    const open = sign * deg(turn(frame));
    return open < 0 ? open + 360 : open;
  };
};

/** The gap between the two closed hands, in metres (see `pec-deck-fly.ts`). */
const FINGERS = 0.024;
function handGap(body: Body, frame: Frame, grasps: Grasp[]) {
  const [l, r] = grasps.map((g) => gripCenter(body, frame, g.side, g.grip, g.handle.radius));
  return l.distanceTo(r) - grasps.reduce((sum, g) => sum + g.handle.radius + FINGERS, 0);
}

export const spec = composeExercise({
  id: "neutral-grip-machine-rear-delt-fly",
  catalogId: "1a15c6f170d880db8633e3bec8b7e8fe",
  name: "Neutral Grip Machine Rear Delt Fly",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  machines: (body) => {
    const left = opening(body, still.grasp("L", "handle_R"));
    const right = opening(body, still.grasp("R", "handle_L"));
    return pecDeckMachine({
      seatOffset: SEAT,
      restDeg: REST_DEG,
      yawDeg: YAW,
      drive: (frame) => ({ openDegR: left(frame), openDegL: right(frame) }),
    });
  },
  setup(body, ctx) {
    const machine = ctx.machine!;
    const seat = machine.surfaces!.seat;
    const pad = machine.surfaces!.back;
    // A flye's palm pushes the way the arm closes; pulling it back open, the palm wraps the handle from the other side.
    const grasps = SIDES.map((side) => {
      const g = machine.grasp(side, `handle_${ARM[side]}`);
      const [x, y, z] = g.handle.palmNormal;
      return { ...g, handle: { ...g.handle, palmNormal: [-x, -y, -z] as [number, number, number] } };
    });
    const open = opening(body, grasps[0]);
    const checks: FormCheck[] = [
      {
        id: "t-shape",
        label: "Arms finish in a T",
        cue: "Spread the handles apart and backward until your arms and torso form a “T-shape.”",
        evaluate: ({ angles, bottom }) => {
          const plane = Math.max(...SIDES.map((s) => Math.abs(deg(angles[bottom][`shoulder_${s}.plane`]))));
          return { pass: plane <= 10, measured: `upper arms ${plane.toFixed(0)}° off the shoulders' line at the finish` };
        },
      },
      {
        id: "elbows-soft",
        label: "Slight bend in the elbows, held",
        cue: "After sitting down with your chest against the pad, grasp the vertical handles with a neutral grip such that your palms face toward each other and slightly bend your elbows. Maintain the slight bend in your elbows throughout the set.",
        evaluate: (context) =>
          everyFrame(
            context,
            (_, a) => Math.max(...SIDES.map((s) => Math.max(0, 5 - deg(a[`elbow_${s}.flex`]), deg(a[`elbow_${s}.flex`]) - 30))),
            0,
            "° outside a slight bend",
          ),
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
        id: "hands-close",
        label: "Hands start close together",
        cue: "Adjust the pins above the handles to a position that allows you to grasp the handles with your hands as close as they can be to each other while your chest is facing the machine’s pad.",
        evaluate: ({ frames, top }) => {
          const gap = handGap(body, frames[top], grasps) * 100;
          return { pass: gap <= 4, measured: `hands ${gap.toFixed(1)} cm apart at the start` };
        },
      },
      checkNeutralNeck("After sitting down with your chest against the pad, grasp the vertical handles with a neutral grip such that your palms face toward each other and slightly bend your elbows."),
    ];
    const sitting = {
      "root.y": seat.origin[1] + 0.085,
      "root.z": pad.origin[2] - 0.135,
      "hip.flex": 85,
      "hip.abd": 24,
      "hip.rot": 10,
      "knee.flex": 85,
      "clavicle.prot": 0,
      "shoulder.elev": 84,
      "elbow.flex": 15,
      "forearm.pron": 5,
    };
    return {
      hints: {
        start: { ...sitting, "shoulder.plane": 86, "shoulder.twist": -10 },
        end: { ...sitting, "clavicle.prot": -14, "shoulder.plane": -2, "shoulder.twist": -85 },
      },
      goals: [
        // Feet either side of the pad's post.
        ...plantBothFeet(body, 0.24, pad.origin[2] + 0.2, 0.3, 0, 80),
        restOnPlane(body, "pelvisBottom", new Vector3(...seat.origin), new Vector3(...seat.normal), 300, 0.008),
        restOnPlane(body, "chestFront", new Vector3(...pad.origin), new Vector3(...pad.normal), 200, 0.008),
        ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { style: "neutral", weight: 150, align: 16 })),
        mirrored(body, 40),
        ...SIDES.map((s) => angleWithin(body, `clavicle_${s}.elev`, -5, 12, 40)),
        ...SIDES.map((s) => angleWithin(body, `elbow_${s}.flex`, 8, 25, 40)),
        ...SIDES.map((s) => angleWithin(body, `shoulder_${s}.elev`, 72, 90, 40)),
        ...SIDES.map((s) => angleWithin(body, `wrist_${s}.flex`, -20, 20, 30)),
        lockAngle(body, "lumbar.flex", 0, 20),
        lockAngle(body, "thoracic.flex", 0, 20),
        lockAngle(body, "neck.flex", 0, 6),
      ],
      effort: true,
      steady: [(frame) => anchorPoint(body, frame, "pelvisBottom").z],
      keyGoals: {
        start: [within(({ frame }) => handGap(body, frame, grasps), 0.005, 0.03, 200)],
        end: SIDES.map((s) => angleWithin(body, `shoulder_${s}.plane`, -6, 6, 40)),
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => -open(frame) / 57.3,
      ground: "pelvisBottom",
      grasps,
      // The stack pulls each arm back toward the front of the pad; the hands hold on and pull.
      loads: grasps.map((g) => leverLoad(g, SHARE, pivot(g.side), ARM[g.side] === "L" ? 1 : -1, "hang")),
      support: { kind: "seated", passive: ["hip", "knee", "ankle"], contacts: [{ kind: "rest", anchors: ["chestFront"], normal: pad.normal }] },
      required: [
        { label: "Seat", anchor: "pelvisBottom", part: "pec-deck.seat_pad" },
        { label: "Chest pad", anchor: "chestFront", part: "pec-deck.back_pad" },
        ...SIDES.flatMap((side) =>
          (["heel", "ballIn"] as const).map((part) => ({ label: `${side === "L" ? "Left" : "Right"} ${part}`, anchor: `${part}_${side}`, surfaceY: 0 })),
        ),
      ],
      checks: [...checks, checkControlledLowering(
        "Reverse the motion by bringing the handles forward and toward each other until they have returned to their starting position.",
        "toEnd",
      )],
      tempo: hypertrophyTempo("toEnd"),
      phaseLabels: ["Spread", "Hold", "Return", "Stretch"],
      cameraHint: { view: "Back", azimuthDeg: -150, elevationDeg: 30 },
    };
  },
});
