import { Vector3 } from "three";
import { anchorPoint, SIDES, type Body, type Frame, type Side } from "../body";
import { BAR_RADIUS } from "../equipment";
import type { FormCheck } from "../exercise";
import { carryProp, graspProp, holdGrasp } from "../grasp";
import { loadedBarbell, propHandles, sealRowBenchMachine, specParam, machineSpec } from "../machines";
import { POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, pin, restOnPlane, within } from "../solver";
import { armsStraight, bladesApart, bladesTogether, chestOnPad, controlledReturn, flareDeg, PULL_PHASES, PULL_TEMPO } from "./_rows";

const LOAD_KG = 40;
/** Half the grip, between the middles of the hands: "slightly outside shoulder-width". */
const GRIP = 0.27;
/** Where the front of the chest presses on the pad, in world Z: the shoulders end up over the pad's head end. */
const CHEST_Z = 0.1;

const SPEC = machineSpec("seal-row-bench");
const PAD_TOP = specParam(SPEC, "padTop");
/** Underside of the steel plate under the pad's head half, which stops the bar at the top of the row. */
const BAR_STOP = PAD_TOP - specParam(SPEC, "barStopBelowPad");
const PAD_ORIGIN = new Vector3(0, PAD_TOP, 0);
const PAD_NORMAL = new Vector3(0, 1, 0);

const centre = new Vector3();
function barCentre(body: Body, frame: Frame) {
  return anchorPoint(body, frame, "grip_L", centre).add(anchorPoint(body, frame, "grip_R")).multiplyScalar(0.5);
}

/** How far an elbow sits below its shoulder, in metres. */
const elbowBelowShoulder = (body: Body, frame: Frame, side: Side) =>
  frame.pos[body.index[`shoulder_${side}`]].y - frame.pos[body.index[`elbow_${side}`]].y;

const checks: FormCheck[] = [
  chestOnPad(
    "Rather than lifting your chest up through excessive lower back arching, keep your chest and the rest of your torso in contact with the bench throughout your set.",
    PAD_ORIGIN,
    PAD_NORMAL,
  ),
  armsStraight("If your bench is tall enough to do so, lower the bar until your elbows have fully straightened."),
  {
    id: "elbows-shoulder-height",
    label: "Elbows finish near shoulder height",
    cue: "Row through your full range of motion, which ideally results in your elbows finishing at shoulder height or close to this point. Your setup can affect your end range, since the bottom of your bench may physically determine how high you may lift the bar.",
    evaluate: ({ body, frames, bottom }) => {
      const below = Math.max(...SIDES.map((side) => elbowBelowShoulder(body, frames[bottom], side))) * 100;
      return { pass: below <= 8, measured: `elbows ${below.toFixed(1)} cm below the shoulders at the top` };
    },
  },
  {
    id: "flare-natural",
    label: "Elbows neither tucked nor flared",
    cue: "Rather than fully flaring your elbows straight out to the sides or keeping them fully tucked by your sides, let your elbows naturally flare out away from your sides to a degree that feels comfortable to you.",
    evaluate: ({ body, frames, bottom }) => {
      const flare = SIDES.map((side) => flareDeg(body, frames[bottom], side));
      return { pass: flare.every((f) => f >= 20 && f <= 75), measured: `elbows flare ${flare.map((f) => f.toFixed(0)).join("° and ")}° at the top` };
    },
  },
  {
    id: "plates-clear",
    label: "Plates clear the floor",
    cue: "load it with weight plates that will not touch the ground when your arms are hanging down with straight elbows when holding the bar in the starting position of your seal row.",
    evaluate: ({ sequence }) => {
      const lowest = Math.min(...sequence.propStates.map((s) => s[0].pos[1])) - 0.225;
      return { pass: lowest >= 0, measured: `a full-size plate's rim is ${(lowest * 100).toFixed(1)} cm off the floor at the lowest` };
    },
  },
  bladesTogether(
    "Pull the bar up toward your upper abdomen/lower chest by driving your elbows simultaneously backward and upward while pulling your shoulder blades together.",
  ),
  bladesApart("Allow the weight to pull your shoulder blades apart to stretch your upper back muscles."),
  controlledReturn(
    "You do not have to perform an extremely slow lowering phase, but you should actively control the entire descent rather than letting the weight pull your arms down rapidly.",
  ),
];

export const spec = composeExercise({
  id: "barbell-seal-row",
  catalogId: "2e35c6f170d880c0b0cde92fcc3eee3d",
  name: "Barbell Seal Row",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  machines: () => sealRowBenchMachine(),
  setup(body, ctx) {
    const handle = propHandles("prop-barbell").grip;
    const loaded = loadedBarbell("bar", LOAD_KG);
    const grasps = SIDES.map((side) => graspProp(side, "bar", handle));
    const prone = {
      ...POSTURE_HINTS.pronePlank,
      "root.y": PAD_TOP + 0.11,
      "root.z": -0.33,
      "root.pitch": 90,
      "hip.flex": 0,
      "hip.abd": 4,
      "hip.rot": 0,
      "knee.flex": 6,
      "ankle.dorsi": -30,
      "toes.ext": 0,
      "lumbar.flex": 0,
      "thoracic.flex": 0,
      "neck.flex": -25,
      "clavicle.prot": 18,
      "clavicle.elev": 0,
      "shoulder.elev": 88,
      "shoulder.plane": 85,
      "shoulder.twist": 10,
      "elbow.flex": 4,
      "forearm.pron": 80,
      "wrist.flex": 0,
      "wrist.dev": 0,
    };
    return {
      hints: {
        start: prone,
        end: { ...prone, "clavicle.prot": -18, "shoulder.elev": 70, "shoulder.plane": 30, "shoulder.twist": 40, "elbow.flex": 100 },
      },
      goals: [
        restOnPlane(body, "chestFront", PAD_ORIGIN, PAD_NORMAL, 200, 0.008),
        pin(body, "chestFront", () => new Vector3(0, PAD_TOP - 0.008, CHEST_Z), 150),
        restOnPlane(body, "belly", PAD_ORIGIN, PAD_NORMAL, 80, 0),
        restOnPlane(body, "pelvisFront", PAD_ORIGIN, PAD_NORMAL, 80, -0.005),
        ...SIDES.map((side) => restOnPlane(body, `thighFront_${side}`, PAD_ORIGIN, PAD_NORMAL, 60, -0.012)),
        mirrored(body, 40),
        lockAngle(body, "lumbar.flex", 0, 30),
        lockAngle(body, "thoracic.flex", 0, 30),
        // "tucking your chin and lifting your head slightly up to keep your face off the bench".
        angleWithin(body, "neck.flex", -35, -10, 20),
        ...SIDES.flatMap((side) => [
          ...holdGrasp(body, grasps[side === "L" ? 0 : 1], ctx.live, { at: side === "L" ? GRIP : -GRIP, style: "overhand", weight: 90, align: 10, wrist: 1 }),
          lockAngle(body, `knee_${side}.flex`, 10, 30),
          angleWithin(body, `hip_${side}.flex`, -5, 10, 30),
        ]),
        // "let your elbows naturally flare out away from your sides", from the hang to the top.
        ...SIDES.map((side) => within(({ frame }) => flareDeg(body, frame, side), 20, 75, 4)),
        // The bar never rises through the plate under the pad.
        ({ frame, push }) => push(300 * Math.max(0, barCentre(body, frame).y + BAR_RADIUS - BAR_STOP)),
      ],
      effort: true,
      keyGoals: {
        start: [
          ...SIDES.map((side) => angleWithin(body, `elbow_${side}.flex`, 0, 6, 60)),
          ...SIDES.map((side) => angleWithin(body, `clavicle_${side}.prot`, 10, 25, 60)),
        ],
        end: [
          // The bar comes up against the plate under the lower chest.
          within(({ frame }) => BAR_STOP - (barCentre(body, frame).y + BAR_RADIUS), 0, 0.01, 300),
          // Under the upper abdomen or the lower chest: up to a hand's breadth toward the feet from the chest's front.
          within(({ frame }) => barCentre(body, frame).z - anchorPoint(body, frame, "chestFront").z, -0.1, -0.02, 200),
          ...SIDES.map((side) => within(({ frame }) => flareDeg(body, frame, side), 30, 70, 10)),
          ...SIDES.map((side) => within(({ frame }) => elbowBelowShoulder(body, frame, side), -0.04, 0.06, 100)),
          ...SIDES.map((side) => angleWithin(body, `clavicle_${side}.prot`, -25, -10, 60)),
        ],
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => barCentre(body, frame).y,
      ground: "chestFront",
      props: loaded.props,
      propState: (frame) => loaded.states(carryProp(body, frame, loaded.props[0], grasps)),
      grasps,
      contacts: { "seal-row-bench.pad": { upperarm_L: 0.02, upperarm_R: 0.02 } },
      loads: [{ anchor: "grip_L", with: "grip_R", share: 1, grip: "hang" }],
      support: {
        kind: "planted",
        passive: ["lumbar", "thoracic", "hip", "knee", "ankle"],
        bars: [["grip_L", "grip_R"]],
        contacts: [
          { kind: "rest", anchors: ["chestFront", "sternum", "belly", "pelvisFront", "thighFront_L", "thighFront_R"] },
        ],
      },
      required: [
        { label: "Chest", anchor: "chestFront", part: "seal-row-bench.pad" },
        { label: "Belly", anchor: "belly", part: "seal-row-bench.pad" },
      ],
      tempo: PULL_TEMPO,
      phaseLabels: PULL_PHASES,
      checks,
      cameraHint: { view: "Side", azimuthDeg: -120, elevationDeg: 15 },
    };
  },
});
