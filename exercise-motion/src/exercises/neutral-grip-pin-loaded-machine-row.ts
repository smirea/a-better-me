import { Vector3 } from "three";
import { anchorPoint, SIDES, sideSign, type Body, type Frame } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { holdGrasp } from "../grasp";
import { leverLoad } from "../levers";
import { deg } from "../math";
import { pinRowMachine, PIN_ROW_LIFT } from "../machines";
import { plantBothFeet, POSTURE_HINTS, sitOnSeat } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, keepApart, lockAngle, mirrored, within } from "../solver";
import {
  armsStraight,
  bladesApart,
  bladesTogether,
  chestOnPad,
  controlledReturn,
  elbowBehind,
  elbowsReachTorso,
  offPad,
  PULL_PHASES,
  PULL_TEMPO,
} from "./_rows";

const LOAD_KG = 55;
const SEAT_Z = -0.27;

const still = pinRowMachine();
const pivots = { L: still.pivots!.lever_L, R: still.pivots!.lever_R };
const bindHandles = { L: still.handles!.neutral_L.pos, R: still.handles!.neutral_R.pos };
/**
 * What each hand carries of the stack: both levers lift it at their mean turn, `PIN_ROW_LIFT` metres per radian, and
 * each neutral handle sits that far from its axle, so a hand pulls half the stack through its arc.
 */
const handleArm = Math.hypot(bindHandles.L[1] - pivots.L.origin[1], bindHandles.L[2] - pivots.L.origin[2]);
const SHARE = PIN_ROW_LIFT["pin-row-machine"] / handleArm / 2;
const PAD = still.surfaces!.chest;
const PAD_ORIGIN = new Vector3(...PAD.origin);
const PAD_NORMAL = new Vector3(...PAD.normal);

/** How far an elbow sits out from its shoulder, in metres, seen from above. */
function elbowOut(body: Body, frame: Frame, side: "L" | "R") {
  return sideSign(side) * (frame.pos[body.index[`elbow_${side}`]].x - frame.pos[body.index[`shoulder_${side}`]].x);
}

const palm = new Vector3();

const checks: FormCheck[] = [
  chestOnPad("Keep your chest in contact with the chest pad throughout the set.", PAD_ORIGIN, PAD_NORMAL),
  {
    id: "feet-flat",
    label: "Feet flat on the floor",
    cue: "Sit down with your chest resting snugly against the chest pad and your feet flat on the floor.",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) =>
          Math.max(
            ...SIDES.flatMap((side) =>
              ["heel", "ballIn", "ballOut", "toe"].map((part) => Math.abs(anchorPoint(context.body, frame, `${part}_${side}`).y)),
            ),
          ) * 1000,
        12,
        " mm off the floor",
      ),
  },
  armsStraight("Reach fully forward with straight elbows to grasp the parallel handles firmly with your palms facing each other (i.e., a neutral grip)."),
  {
    id: "palms-in",
    label: "Palms face each other",
    cue: "Reach fully forward with straight elbows to grasp the parallel handles firmly with your palms facing each other (i.e., a neutral grip).",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) =>
          Math.max(
            ...SIDES.map((side) => {
              palm.set(-sideSign(side), 0, 0).applyQuaternion(frame.rot[context.body.index[`wrist_${side}`]]);
              return deg(Math.acos(Math.min(1, -sideSign(side) * palm.x)));
            }),
          ),
        30,
        "° of palm off facing in",
      ),
  },
  {
    id: "shoulders-level",
    label: "Shoulders about level with the handles",
    cue: "While you can initially adjust the seat to a height that situates your shoulders approximately level with the parallel handles, the seat height that is best for you depends on the specific machine you use, and trying out different positions may be helpful.",
    evaluate: ({ body, frames, top }) => {
      const off = (frames[top].pos[body.index.shoulder_L].y - anchorPoint(body, frames[top], "grip_L").y) * 100;
      return { pass: Math.abs(off) <= 12, measured: `shoulders ${off.toFixed(1)} cm above the handles at full reach` };
    },
  },
  bladesApart(
    "To row through your full range of motion, ideally place the chest pad far enough back that you have to push your shoulder blades forward and apart to grasp the handles with your elbows fully straight.",
  ),
  bladesTogether(
    "Pull the handles back toward the sides of your torso by driving your elbows backward while simultaneously bending them and pulling your shoulder blades together.",
  ),
  {
    id: "elbows-tucked",
    label: "Elbows tucked by the sides",
    cue: "Move your elbows through a path of motion that feels comfortable to you, which will typically involve keeping them tucked close to your sides with this grip rather than notably flaring your elbows away from your sides.",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) => Math.max(...SIDES.map((side) => elbowOut(context.body, frame, side))) * 100,
        8,
        " cm of elbow out from the shoulder",
      ),
  },
  elbowsReachTorso(
    "Pull through your available range of motion, which will typically result in your elbows being level with your torso or slightly behind your torso at the end of the lifting phase.",
  ),
  controlledReturn(
    "While you do not have to perform this step extremely slowly, you should avoid letting the weight abruptly yank your arms forward in an uncontrolled fashion.",
  ),
];

export const spec = composeExercise({
  id: "neutral-grip-pin-loaded-machine-row",
  catalogId: "1a15c6f170d8807188c0da98a91c30c3",
  name: "Neutral Grip Pin-Loaded Machine Row",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  machines: () => pinRowMachine({ drive: (_frame, extras) => ({ pullDeg: extras[0] }) }),
  setup(body, ctx) {
    const m = ctx.machine!;
    const seat = m.surfaces!.seat;
    const grasps = SIDES.map((side) => m.grasp(side, `neutral_${side}`));
    const sit = {
      ...POSTURE_HINTS.seated,
      "root.y": seat.origin[1] + 0.09,
      "root.z": SEAT_Z,
      "root.pitch": 3,
      "hip.flex": 85,
      "knee.flex": 80,
      "lumbar.flex": 0,
      "thoracic.flex": 0,
      "neck.flex": 0,
      "clavicle.prot": 15,
      "shoulder.elev": 80,
      "shoulder.plane": 90,
      "shoulder.twist": 0,
      "elbow.flex": 5,
      "forearm.pron": 0,
      "wrist.flex": 0,
      "wrist.dev": 0,
    };
    return {
      hints: {
        start: sit,
        end: { ...sit, "clavicle.prot": -15, "shoulder.elev": 35, "shoulder.plane": -60, "elbow.flex": 100 },
      },
      goals: [
        ...sitOnSeat(body, seat.origin[1], SEAT_Z, 0.006, 400),
        ...plantBothFeet(body, 0.15, -0.02, 0.1, 0, 80),
        // Resting on the pad, pressed into it no deeper than its foam gives.
        within(({ frame }) => offPad(body, frame, "chestFront", PAD_ORIGIN, PAD_NORMAL) / 100, -0.015, 0.003, 2000),
        mirrored(body, 40),
        lockAngle(body, "lumbar.flex", 0, 25),
        lockAngle(body, "thoracic.flex", 0, 25),
        lockAngle(body, "neck.flex", 0, 8),
        keepApart(
          body,
          SIDES.flatMap((side): [string, string][] => [
            [`forearm_${side}`, "abdomen"],
            [`forearm_${side}`, "chest"],
            [`upperarm_${side}`, "chest"],
          ]),
        ),
        ...SIDES.flatMap((side) => [
          ...holdGrasp(body, grasps[side === "L" ? 0 : 1], ctx.live, { style: "neutral", weight: 500, align: 16, wrist: 1 }),
          within(({ frame }) => elbowOut(body, frame, side), 0, 0.06, 300),
        ]),
      ],
      extras: 1,
      extraStart: [3],
      effort: true,
      steady: [(frame) => frame.pos[0].z],
      keyGoals: {
        start: [
          ...SIDES.map((side) => angleWithin(body, `elbow_${side}.flex`, 0, 8, 60)),
          ...SIDES.map((side) => angleWithin(body, `clavicle_${side}.prot`, 10, 25, 60)),
        ],
        end: [
          ...SIDES.map((side) => within(({ frame }) => elbowBehind(body, frame, side), 0, 0.08, 300)),
          ...SIDES.map((side) => angleWithin(body, `clavicle_${side}.prot`, -25, -10, 60)),
        ],
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => -anchorPoint(body, frame, "grip_L").z,
      ground: "pelvisBottom",
      grasps,
      // The levers fall back toward full reach by turning positively about +X.
      loads: grasps.map((g) => leverLoad(g, SHARE, pivots[g.side], 1)),
      support: {
        kind: "seated",
        contacts: [{ kind: "rest", anchors: ["chestFront", "sternum"], normal: [PAD.normal[0], PAD.normal[1], PAD.normal[2]] }],
        passive: ["hip", "knee", "ankle"],
      },
      required: [
        { label: "Seat", anchor: "pelvisBottom", part: "pin-row-machine.seat_pad" },
        { label: "Chest", anchor: "chestFront", part: "pin-row-machine.chest_pad" },
        ...SIDES.flatMap((side) =>
          (["heel", "ballIn", "ballOut", "toe"] as const).map((part) => ({
            label: `${side === "L" ? "Left" : "Right"} ${part}`,
            anchor: `${part}_${side}`,
            surfaceY: 0,
          })),
        ),
      ],
      tempo: PULL_TEMPO,
      phaseLabels: PULL_PHASES,
      checks,
      cameraHint: { view: "Back", azimuthDeg: -145, elevationDeg: 15, zoom: 0.92 },
    };
  },
});
