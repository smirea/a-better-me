import { Vector3 } from "three";
import { anchorPoint, SIDES } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { holdGrasp } from "../grasp";
import { rowMachine } from "../machines";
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
import { elbowOut } from "./_g16-pulldown-shared";
import { elbowsTucked, palmsFace, shouldersLevel } from "./_g21-pin-row";

const LOAD_KG = 20;
/**
 * What each hand carries of its lever's plates, as a share: the horn sits about half as far from the pivot as the
 * handles. The handles swing back from the top of their arc through about 40°, so the plates pull each hand forward
 * and a little up, read as a fixed pull along the middle of that arc.
 */
const LEVERAGE = 0.48;
const SEAT_Z = -0.27;

const machine = (drive?: boolean) => rowMachine(drive ? { drive: (_frame, extras) => ({ pullDeg: extras[0] }) } : {});
const still = machine();
const PAD = still.surfaces!.chest;
const PAD_ORIGIN = new Vector3(...PAD.origin);
const PAD_NORMAL = new Vector3(...PAD.normal);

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
  palmsFace("Reach fully forward with straight elbows to grasp the parallel handles firmly with your palms facing each other (i.e., a neutral grip).", "in"),
  shouldersLevel("While you can initially adjust the seat to a height that situates your shoulders approximately level with the parallel handles, the seat height that is best for you depends on the specific machine you use, and trying out different positions may be helpful."),
  bladesApart(
    "To row through your full range of motion, ideally place the chest pad far enough back that you have to push your shoulder blades forward and apart to grasp the handles with your elbows fully straight.",
  ),
  bladesTogether(
    "Pull the handles back toward the sides of your torso by driving your elbows backward while simultaneously bending them and pulling your shoulder blades together.",
  ),
  elbowsTucked("Move your elbows through a path of motion that feels comfortable to you, which will typically involve keeping them tucked close to your sides with this grip rather than notably flaring your elbows away from your sides.", 8),
  elbowsReachTorso(
    "Pull through your available range of motion, which will typically result in your elbows being level with your torso or slightly behind your torso at the end of the lifting phase.",
  ),
  controlledReturn(
    "While you do not have to perform this step extremely slowly, you should avoid letting the weight abruptly yank your arms forward in an uncontrolled fashion.",
  ),
];

export const spec = composeExercise({
  id: "neutral-grip-plate-loaded-machine-row",
  catalogId: "1a15c6f170d8809eabb9d8ff10141916",
  name: "Neutral Grip Plate-Loaded Machine Row",
  defaultLoadKg: LOAD_KG,
  loadUnit: "perSide",
  machines: () => machine(true),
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
      extras: 1,
      extraStart: [3],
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
          ...holdGrasp(body, grasps[side === "L" ? 0 : 1], ctx.live, { style: "neutral", weight: 500, align: 16 }),
          within(({ frame }) => elbowOut(body, frame, side), 0, 0.06, 300),
        ]),
      ],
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
      loads: SIDES.map((side) => ({ anchor: `grip_${side}`, share: LEVERAGE, grip: "hang" as const, direction: [0, 0.34, 0.94] as [number, number, number] })),
      support: {
        kind: "seated",
        contacts: [{ kind: "rest", anchors: ["chestFront", "sternum"], normal: [PAD.normal[0], PAD.normal[1], PAD.normal[2]] }],
        passive: ["hip", "knee", "ankle"],
      },
      required: [
        { label: "Seat", anchor: "pelvisBottom", part: "row-machine.seat_pad" },
        { label: "Chest", anchor: "chestFront", part: "row-machine.chest_pad" },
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
