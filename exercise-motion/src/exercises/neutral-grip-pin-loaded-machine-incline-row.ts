import { Vector3 } from "three";
import { anchorPoint, SIDES, sideSign } from "../body";
import { everyFrame } from "../checks";
import { pointOnPad } from "../equipment";
import { footContact, type FormCheck } from "../exercise";
import { holdGrasp } from "../grasp";
import { leverLoad } from "../levers";
import { PIN_ROW_LIFT, pinRowInclineMachine } from "../machines";
import { POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, keepApart, lockAngle, mirrored, pin, plantFootFlat, within } from "../solver";
import {
  armsStraight,
  bladesApart,
  bladesTogether,
  chestOnPad,
  controlledReturn,
  elbowBehind,
  elbowsReachTorso,
  flareDeg,
  offPad,
  PULL_PHASES,
  PULL_TEMPO,
} from "./_rows";

// The catalog has no instructions for this row; its cues are the chest-supported T-bar row's, which it moves like.
const LOAD_KG = 45;
/** Where the heels sit up the footplate from its top edge, in metres. */
const HEEL_ALONG = 0.05;
/** Where the chest presses on the pad, up from its low end. */
const CHEST_ALONG = 0.36;

const still = pinRowInclineMachine();
const pivots = { L: still.pivots!.lever_L, R: still.pivots!.lever_R };
const handle = still.handles!.neutral_L.pos;
/** One stack under both levers at their mean turn, `PIN_ROW_LIFT` metres per radian: each hand carries half of it. */
const SHARE = PIN_ROW_LIFT["pin-row-incline"] / Math.hypot(handle[1] - pivots.L.origin[1], handle[2] - pivots.L.origin[2]) / 2;
const PAD = still.surfaces!.chest;
const PAD_ORIGIN = new Vector3(...PAD.origin);
const PAD_NORMAL = new Vector3(...PAD.normal);
const FEET = still.surfaces!.feet;
const FEET_ORIGIN = new Vector3(...FEET.origin);
const FEET_NORMAL = new Vector3(...FEET.normal);

const checks: FormCheck[] = [
  chestOnPad("Keep your torso in contact with the chest pad throughout the set rather than arching your lower back to lift your chest up off the pad.", PAD_ORIGIN, PAD_NORMAL),
  {
    id: "soles-on-plate",
    label: "Soles flat on the footplate",
    cue: "You will be most stable when the entirety of the soles of your feet are in contact with the foot plates.",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) =>
          Math.max(
            ...SIDES.flatMap((side) =>
              ["heel", "ballIn", "ballOut", "toe"].map((part) => Math.abs(anchorPoint(context.body, frame, `${part}_${side}`).sub(FEET_ORIGIN).dot(FEET_NORMAL))),
            ),
          ) * 1000,
        12,
        " mm off the footplate",
      ),
  },
  armsStraight("Lower the handles until your elbows are extended."),
  {
    id: "elbows-tucked",
    label: "Elbows tucked",
    cue: "Keep your elbows tucked fairly close to your sides with this neutral grip rather than notably flaring them away from your sides.",
    evaluate: ({ body, frames, bottom }) => {
      const flare = SIDES.map((side) => flareDeg(body, frames[bottom], side));
      return { pass: flare.every((f) => f <= 30), measured: `elbows flare ${flare.map((f) => f.toFixed(0)).join("° and ")}° at the top` };
    },
  },
  elbowsReachTorso(
    "Pull through your available range of motion, which will typically result in your elbows being level with your torso or slightly behind your torso at the end of the lifting phase.",
  ),
  bladesTogether("Pull the handles upward and back toward your torso by driving your elbows upward and backward while pulling your shoulder blades together."),
  bladesApart("In this bottom position, allow the weight to pull your shoulder blades apart from one another."),
  controlledReturn("You should avoid letting the handles drop abruptly in an uncontrolled fashion."),
];

export const spec = composeExercise({
  id: "neutral-grip-pin-loaded-machine-incline-row",
  catalogId: "3aa5c6f170d880f98633df6bbaf3663e",
  name: "Neutral Grip Pin-Loaded Machine Incline Row",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  machines: () => pinRowInclineMachine({ drive: (_frame, extras) => ({ pullDeg: extras[0] }) }),
  setup(body, ctx) {
    const m = ctx.machine!;
    const grasps = SIDES.map((side) => m.grasp(side, `neutral_${side}`));
    const chest = pointOnPad(PAD, CHEST_ALONG, 0);
    const lean = {
      ...POSTURE_HINTS.pronePlank,
      "root.y": 0.7,
      "root.z": -0.1,
      "root.pitch": 50,
      "hip.flex": 10,
      "hip.abd": 6,
      "hip.rot": 0,
      "knee.flex": 15,
      "ankle.dorsi": -20,
      "toes.ext": 0,
      "lumbar.flex": 0,
      "thoracic.flex": 0,
      "neck.flex": -15,
      "clavicle.prot": 15,
      "shoulder.elev": 55,
      "shoulder.plane": 90,
      "shoulder.twist": 0,
      "elbow.flex": 5,
      "forearm.pron": 0,
      "wrist.flex": 0,
      "wrist.dev": 0,
    };
    return {
      hints: {
        start: lean,
        end: { ...lean, "clavicle.prot": -15, "shoulder.elev": 50, "shoulder.plane": -60, "shoulder.twist": 10, "elbow.flex": 100 },
      },
      extras: 1,
      extraStart: [12],
      goals: [
        within(({ frame }) => offPad(body, frame, "chestFront", PAD_ORIGIN, PAD_NORMAL) / 100, -0.006, 0.003, 2000),
        pin(body, "chestFront", () => chest, 200),
        ...SIDES.flatMap((side) => plantFootFlat(body, side, FEET, pointOnPad(FEET, HEEL_ALONG, 0, sideSign(side) * 0.12), 0.1, 140)),
        mirrored(body, 40),
        lockAngle(body, "lumbar.flex", 0, 25),
        lockAngle(body, "thoracic.flex", 0, 25),
        lockAngle(body, "neck.flex", -10, 8),
        keepApart(
          body,
          SIDES.flatMap((side): [string, string][] => [
            [`forearm_${side}`, "abdomen"],
            [`forearm_${side}`, "chest"],
            [`upperarm_${side}`, "chest"],
          ]),
        ),
        ...SIDES.flatMap((side, i) => [
          ...holdGrasp(body, grasps[i], ctx.live, { style: "neutral", weight: 400, align: 16, wrist: 1 }),
          angleWithin(body, `knee_${side}.flex`, 0, 35, 30),
        ]),
      ],
      effort: true,
      steady: [(frame) => frame.pos[0].y, (frame) => frame.pos[0].z, (frame) => frame.pos[body.index.knee_L].y, (frame) => frame.pos[body.index.knee_L].z],
      keyGoals: {
        start: [
          ...SIDES.map((side) => angleWithin(body, `elbow_${side}.flex`, 0, 8, 60)),
          ...SIDES.map((side) => angleWithin(body, `clavicle_${side}.prot`, 10, 25, 60)),
        ],
        end: [
          ...SIDES.map((side) => within(({ frame }) => elbowBehind(body, frame, side), 0, 0.06, 300)),
          ...SIDES.map((side) => angleWithin(body, `clavicle_${side}.prot`, -25, -10, 60)),
        ],
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => anchorPoint(body, frame, "grip_L").y,
      ground: "heel_L",
      grasps,
      // The levers lift by turning positively about +X, so they fall back by turning negatively.
      loads: grasps.map((g) => leverLoad(g, SHARE, pivots[g.side], -1)),
      support: {
        kind: "planted",
        contacts: [
          { kind: "rest", anchors: ["chestFront", "sternum"], normal: [PAD.normal[0], PAD.normal[1], PAD.normal[2]] },
          ...SIDES.map((side) => footContact(side, { normal: [FEET.normal[0], FEET.normal[1], FEET.normal[2]] })),
        ],
      },
      required: [
        { label: "Chest", anchor: "chestFront", part: "pin-row-incline.chest_pad" },
        ...SIDES.flatMap((side) =>
          (["heel", "ballIn", "ballOut", "toe"] as const).map((part) => ({
            label: `${side === "L" ? "Left" : "Right"} ${part}`,
            anchor: `${part}_${side}`,
            part: "pin-row-incline.footplate",
          })),
        ),
      ],
      tempo: PULL_TEMPO,
      phaseLabels: PULL_PHASES,
      checks,
      cameraHint: { view: "Side", azimuthDeg: -125, elevationDeg: 35, zoom: 1.05 },
    };
  },
});
