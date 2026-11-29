import { Vector3 } from "three";
import { anchorPoint, SIDES, sideSign, type Body, type Frame } from "../body";
import { everyFrame } from "../checks";
import { pointOnPad } from "../equipment";
import { footContact, type FormCheck } from "../exercise";
import { holdGrasp } from "../grasp";
import { deg } from "../math";
import { tBarRowMachine } from "../machines";
import { POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, pin, plantFootFlat, restOnPlane, within } from "../solver";
import {
  armsStraight,
  bladesApart,
  bladesTogether,
  chestOnPad,
  controlledReturn,
  elbowBehind,
  elbowsReachTorso,
  flareDeg,
  PULL_PHASES,
  PULL_TEMPO,
} from "./_rows";

const LOAD_KG = 40;
/**
 * What the hands carry of the plates, as a share: the horns sit about three quarters as far from the pivot as the
 * handles. The lever swings the handles through a short arc about a pivot level with the top of the row, so the
 * plates pull them within 15° of straight down and the load is read as hanging from the hands.
 */
const LEVERAGE = 0.75;
/** Where the heels sit up the ramp, in metres. */
const HEEL_ALONG = 0.05;
/** Where the chest presses on the pad, up from its low end: "the uppermost aspect of the chest pad approximately level with your collarbone". */
const CHEST_ALONG = 0.22;

const machine = (drive?: boolean) =>
  tBarRowMachine(drive ? { drive: (_frame, extras) => ({ liftDeg: extras[0] }) } : {});
const still = machine();
const PAD = still.surfaces!.chest;
const PAD_ORIGIN = new Vector3(...PAD.origin);
const PAD_NORMAL = new Vector3(...PAD.normal);
const PAD_UP = new Vector3(...PAD.up);
const PAD_TOP = 0.42;
const FEET = still.surfaces!.feet;
const FEET_ORIGIN = new Vector3(...FEET.origin);
const FEET_NORMAL = new Vector3(...FEET.normal);

/** How far the collarbones sit along the pad from its top edge, in metres: positive is past it. */
function collarboneOffTop(body: Body, frame: Frame) {
  const mid = frame.pos[body.index.clavicle_L].clone().add(frame.pos[body.index.clavicle_R]).multiplyScalar(0.5);
  return mid.sub(PAD_ORIGIN).dot(PAD_UP) - PAD_TOP;
}

const palm = new Vector3();

const checks: FormCheck[] = [
  chestOnPad(
    "Keep your torso in contact with the chest pad throughout the set rather than arching your lower back to lift your chest up off the pad.",
    PAD_ORIGIN,
    PAD_NORMAL,
  ),
  {
    id: "pad-at-collarbone",
    label: "Top of the pad at the collarbones",
    cue: "You can initially see how you feel when positioning your knees to allow the uppermost aspect of the chest pad to be approximately level with your collarbone.",
    evaluate: ({ body, frames, top }) => {
      const off = collarboneOffTop(body, frames[top]) * 100;
      return { pass: Math.abs(off) <= 8, measured: `collarbones ${off.toFixed(1)} cm past the top of the pad` };
    },
  },
  {
    id: "soles-on-plates",
    label: "Soles flat on the footplate",
    cue: "You will be most stable when the entirety of the soles of your feet are in contact with the foot plates.",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) =>
          Math.max(
            ...SIDES.flatMap((side) =>
              ["heel", "ballIn", "ballOut", "toe"].map((part) =>
                Math.abs(anchorPoint(context.body, frame, `${part}_${side}`).sub(FEET_ORIGIN).dot(FEET_NORMAL)),
              ),
            ),
          ) * 1000,
        12,
        " mm off the footplate",
      ),
  },
  {
    id: "palms-back",
    label: "Palms face behind",
    cue: "Firmly grasp the outer horizontally directed handles with a mildly outside shoulder-width overhand grip such that your palms are directed behind you.",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) =>
          Math.max(
            ...SIDES.map((side) => {
              palm.set(-sideSign(side), 0, 0).applyQuaternion(frame.rot[context.body.index[`wrist_${side}`]]);
              return deg(Math.acos(Math.max(-1, Math.min(1, -palm.z))));
            }),
          ),
        45,
        "° of palm off facing behind",
      ),
  },
  armsStraight("Lift the bar up off the machine’s stopper, center the bar so that it no longer lies above the stopper, and lower it until your elbows are extended."),
  {
    id: "flare-moderate",
    label: "Elbows flare moderately",
    cue: "Allow your elbows to flare out moderately away from your sides to a degree that feels natural and comfortable to you.",
    evaluate: ({ body, frames, bottom }) => {
      const flare = SIDES.map((side) => flareDeg(body, frames[bottom], side));
      return {
        pass: flare.every((f) => f >= 25 && f <= 65),
        measured: `elbows flare ${flare.map((f) => f.toFixed(0)).join("° and ")}° at the top`,
      };
    },
  },
  {
    id: "flare-balanced",
    label: "Elbows halfway between tucked and flared",
    cue: "During the row, the appropriate grip width should allow your elbows to flare naturally out away from your sides. This should result in a fairly even balance between having them fully tucked by your sides (which can naturally occur with a close grip) and having them fully flared out away from your sides (which can naturally occur with a wide grip).",
    evaluate: ({ body, frames, bottom }) => {
      const flare = SIDES.map((side) => flareDeg(body, frames[bottom], side));
      return {
        pass: flare.every((f) => f >= 35 && f <= 55),
        measured: `elbows flare ${flare.map((f) => f.toFixed(0)).join("° and ")}° at the top (45 is halfway)`,
      };
    },
  },
  elbowsReachTorso(
    "Pull through your available range of motion, which will typically result in your elbows being level with your torso or slightly behind your torso at the end of the lifting phase.",
  ),
  bladesTogether(
    "Pull the bar upward and back toward your torso by driving your elbows simultaneously upward and backward. Simultaneously bend your elbows and pull your shoulder blades back together.",
  ),
  bladesApart(
    "In this bottom position, allow the weight to pull your shoulder blades apart from one another, which will likely prompt you to feel a stretching sensation in your upper back.",
  ),
  controlledReturn(
    "While you do not have to lower the bar extremely slowly, you should avoid letting the bar drop abruptly in an uncontrolled fashion.",
  ),
];

export const spec = composeExercise({
  id: "chest-supported-overhand-grip-t-bar-row",
  catalogId: "1a15c6f170d880a2ac20d8a1281d1d37",
  name: "Chest-Supported Overhand Grip T-Bar Row",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  machines: () => machine(true),
  setup(body, ctx) {
    const m = ctx.machine!;
    const grasps = SIDES.map((side) => m.grasp(side, `overhand_${side}`));
    const chest = pointOnPad(PAD, CHEST_ALONG, 0.01);
    const lean = {
      ...POSTURE_HINTS.pronePlank,
      "root.y": 0.74,
      "root.z": -0.02,
      "root.pitch": 55,
      "hip.flex": 5,
      "hip.abd": 6,
      "hip.rot": 0,
      "knee.flex": 10,
      "ankle.dorsi": -20,
      "toes.ext": 0,
      "lumbar.flex": 0,
      "thoracic.flex": 0,
      "neck.flex": -15,
      "clavicle.prot": 15,
      "shoulder.elev": 50,
      "shoulder.plane": 80,
      "shoulder.twist": 20,
      "elbow.flex": 5,
      "forearm.pron": 70,
      "wrist.flex": 0,
      "wrist.dev": 0,
    };
    return {
      hints: {
        start: lean,
        end: { ...lean, "clavicle.prot": -15, "shoulder.elev": 60, "shoulder.plane": 20, "shoulder.twist": 40, "elbow.flex": 95 },
      },
      extras: 1,
      extraStart: [3],
      goals: [
        restOnPlane(body, "chestFront", PAD_ORIGIN, PAD_NORMAL, 200, 0.01),
        pin(body, "chestFront", () => chest, 200),
        ...SIDES.flatMap((side) => plantFootFlat(body, side, FEET, pointOnPad(FEET, HEEL_ALONG, 0, sideSign(side) * 0.12), 0.1, 80)),
        mirrored(body, 40),
        lockAngle(body, "lumbar.flex", 0, 25),
        lockAngle(body, "thoracic.flex", 0, 25),
        lockAngle(body, "neck.flex", -10, 8),
        ...SIDES.flatMap((side) => [
          ...holdGrasp(body, grasps[side === "L" ? 0 : 1], ctx.live, { style: "overhand", weight: 90, align: 16, wrist: 1 }),
          angleWithin(body, `knee_${side}.flex`, 0, 35, 30),
        ]),
      ],
      effort: true,
      // The body holds still on the pad and plate; only the arms and shoulder blades move.
      steady: [(frame) => frame.pos[0].y, (frame) => frame.pos[0].z],
      keyGoals: {
        start: [
          ...SIDES.map((side) => angleWithin(body, `elbow_${side}.flex`, 0, 8, 60)),
          ...SIDES.map((side) => angleWithin(body, `clavicle_${side}.prot`, 10, 25, 60)),
          // Off the stopper: the bar hangs a little above it.
          ({ q, push }) => push(30 * Math.min(0, q[body.dofCount] - 2)),
        ],
        end: [
          ...SIDES.map((side) => within(({ frame }) => elbowBehind(body, frame, side), 0, 0.06, 300)),
          // Halfway between tucked (0°) and a T (90°): extension and horizontal extension shared about evenly.
          ...SIDES.map((side) => within(({ frame }) => flareDeg(body, frame, side), 40, 50, 3)),
          ...SIDES.map((side) => angleWithin(body, `clavicle_${side}.prot`, -25, -10, 60)),
        ],
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => anchorPoint(body, frame, "grip_L").y,
      ground: "heel_L",
      grasps,
      loads: [{ anchor: "grip_L", with: "grip_R", share: LEVERAGE, grip: "hang" }],
      support: {
        kind: "planted",
        contacts: [
          { kind: "rest", anchors: ["chestFront", "sternum"], normal: [PAD.normal[0], PAD.normal[1], PAD.normal[2]] },
          ...SIDES.map((side) => footContact(side, { normal: [FEET.normal[0], FEET.normal[1], FEET.normal[2]] })),
        ],
      },
      required: [
        { label: "Chest", anchor: "chestFront", part: "t-bar-row.chest_pad" },
        ...SIDES.flatMap((side) =>
          (["heel", "ballIn", "ballOut", "toe"] as const).map((part) => ({
            label: `${side === "L" ? "Left" : "Right"} ${part}`,
            anchor: `${part}_${side}`,
            part: "t-bar-row.footplate",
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
