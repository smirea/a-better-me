import { Vector3 } from "three";
import { anchorPoint, SIDES, sideSign, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import { pointOnPad } from "../equipment";
import type { CheckContext, FormCheck } from "../exercise";
import { carryProp, graspProp } from "../grasp";
import { deg } from "../math";
import { adjustableBenchMachine, dumbbellProp, propHandles } from "../machines";
import { PAD_RESTING, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, pin, plantFootOnToeBreak, restOnPlane, within } from "../solver";
import { controlledReturn, PULL_PHASES, PULL_TEMPO } from "./_rows";

const LOAD_KG = 14;
/** "A low incline angle (e.g., near 30 degrees)". */
const INCLINE = 30;
/** Where the top of the breastbone rests up the backrest, from the hinge: the head clears the pad's end. */
const CHEST_ALONG = 0.74;
/**
 * Where the balls of the feet land: wide beside the back of the bench, the legs straddling the seat ("your legs
 * spread out"), as in the catalog's photos. Legs held together behind the bench would have to pass through it.
 */
const FEET_Z = -0.32;
const FEET_X = 0.42;
/** Half the bench spine's width plus the dumbbell's reach inward of the hand: the bells hang outside the bench. */
const HANDS_CLEAR = 0.23;
/** The dumbbell's head radius: its lowest point sits this far under the handle. */
const HEAD_RADIUS = 0.094;

const fwd = new Vector3();
const spine = new Vector3();
const arm = new Vector3();

/** The thorax's forward (out of the chest) and up-the-spine directions in the world. */
function thoraxAxes(body: Body, frame: Frame) {
  const rot = frame.rot[body.index.thoracic];
  fwd.set(0, 0, 1).applyQuaternion(rot);
  spine.set(0, 1, 0).applyQuaternion(rot);
}

/** How far an elbow sits behind its shoulder toward the back, in metres: positive is past the torso. */
function elbowBehind(body: Body, frame: Frame, side: Side) {
  thoraxAxes(body, frame);
  arm.subVectors(frame.pos[body.index[`elbow_${side}`]], frame.pos[body.index[`shoulder_${side}`]]);
  return -arm.dot(fwd);
}

/**
 * How far an upper arm flares out from the side of the torso, in degrees, seen from behind: 0 tucked along the
 * ribs, 90 straight out to the side in a T.
 */
function flareDeg(body: Body, frame: Frame, side: Side) {
  thoraxAxes(body, frame);
  arm.subVectors(frame.pos[body.index[`elbow_${side}`]], frame.pos[body.index[`shoulder_${side}`]]);
  arm.addScaledVector(fwd, -arm.dot(fwd));
  const down = -arm.dot(spine);
  const out = sideSign(side) * arm.dot(new Vector3(1, 0, 0).applyQuaternion(frame.rot[body.index.thoracic]));
  return deg(Math.atan2(out, down));
}

/** How far a forearm leans off vertical, in degrees. */
function forearmTilt(body: Body, frame: Frame, side: Side) {
  arm.subVectors(frame.pos[body.index[`elbow_${side}`]], frame.pos[body.index[`wrist_${side}`]]).normalize();
  return deg(Math.acos(Math.min(1, Math.abs(arm.y))));
}

/**
 * Which way the point of an elbow faces, seen from above, in degrees: 0 straight back toward the feet, 90 straight
 * out to the side.
 */
function olecranonDeg(body: Body, frame: Frame, side: Side) {
  arm.subVectors(anchorPoint(body, frame, `elbowTip_${side}`), frame.pos[body.index[`elbow_${side}`]]);
  return deg(Math.atan2(sideSign(side) * arm.x, -arm.z));
}

const prot = (context: CheckContext, index: number, pick: (a: number, b: number) => number) =>
  pick(deg(context.angles[index]["clavicle_L.prot"]), deg(context.angles[index]["clavicle_R.prot"]));

const machine = adjustableBenchMachine({ backAngleDeg: INCLINE, seatTiltDeg: 0, yawDeg: 180 });
const back = machine.surfaces!.back;
const PAD_ORIGIN = new Vector3(...back.origin);
const PAD_NORMAL = new Vector3(...back.normal);

const checks: FormCheck[] = [
  {
    id: "arms-down",
    label: "Arms hang straight at the bottom",
    cue: "Reverse the movement by lowering the dumbbells in a controlled arcing motion until your arms are directed down toward the ground with straight elbows.",
    evaluate: ({ angles, top }) => {
      const elbow = Math.max(deg(angles[top]["elbow_L.flex"]), deg(angles[top]["elbow_R.flex"]));
      return { pass: elbow <= 15, measured: `elbows bent ${elbow.toFixed(0)}° at the bottom` };
    },
  },
  {
    id: "elbow-points",
    label: "Elbows point diagonally out and back",
    cue: "Rather than just rotating your palm as your elbow and upper arm remain still, rotate your whole arm through shoulder motion, resulting in the bony bump on the back of each elbow pointing diagonally outward and backward.",
    evaluate: ({ body, frames, top }) => {
      const point = SIDES.map((side) => olecranonDeg(body, frames[top], side));
      return {
        pass: point.every((p) => p >= 30 && p <= 60),
        measured: `elbows point ${point.map((p) => p.toFixed(0)).join("° and ")}° out from straight back at the bottom`,
      };
    },
  },
  {
    id: "flare-45",
    label: "Elbows flare about 45°",
    cue: "Aim to flare your elbows about 45 degrees away from your sides as you move them equally backward and out to the side.",
    evaluate: ({ body, frames, bottom }) => {
      const flare = SIDES.map((side) => flareDeg(body, frames[bottom], side));
      const worst = Math.max(...flare.map((f) => Math.abs(f - 45)));
      return { pass: worst <= 8, measured: `elbows flare ${flare.map((f) => f.toFixed(0)).join("° and ")}° at the top` };
    },
  },
  {
    id: "elbows-level",
    label: "Elbows reach the torso",
    cue: "Pull through your full range of motion, which will typically result in your elbows being level with your torso or slightly behind your torso at the top.",
    evaluate: ({ body, frames, bottom }) => {
      const behind = Math.min(...SIDES.map((side) => elbowBehind(body, frames[bottom], side))) * 100;
      return { pass: behind >= -2, measured: `elbows finish ${behind.toFixed(1)} cm behind the shoulders` };
    },
  },
  {
    id: "chest-on-bench",
    label: "Torso stays on the bench",
    cue: "Keep your torso in contact with the bench throughout the set rather than arching your lower back to lift your chest up.",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) => anchorPoint(context.body, frame, "chestFront").sub(PAD_ORIGIN).dot(PAD_NORMAL) * 100,
        1.5,
        " cm off the pad",
      ),
  },
  {
    id: "forearms-vertical",
    label: "Forearms stay near vertical",
    cue: "When allowing your elbows to bend naturally, your forearms should remain fairly close to being perpendicular to the ground throughout the row.",
    evaluate: (context) =>
      everyFrame(context, (frame) => Math.max(...SIDES.map((side) => forearmTilt(context.body, frame, side))), 20, "° off vertical"),
  },
  {
    id: "arc",
    label: "Dumbbells arc back, not straight up",
    cue: "The dumbbells should move in an arcing motion rather than move straight up toward your shoulders.",
    evaluate: ({ body, frames, top, bottom }) => {
      const travel = Math.min(
        ...SIDES.map(
          (side) => anchorPoint(body, frames[top], `grip_${side}`).z - anchorPoint(body, frames[bottom], `grip_${side}`).z,
        ),
      ) * 100;
      return { pass: travel >= 5, measured: `dumbbells travel ${travel.toFixed(1)} cm toward the feet as they rise` };
    },
  },
  {
    id: "hybrid-grip",
    label: "Palms stay diagonally back and in",
    cue: "Throughout your set, maintain this grip, which is a hybrid between an overhand grip and a neutral grip.",
    evaluate: (context) =>
      everyFrame(context, (_, angles) => {
        let worst = 0;
        for (const side of SIDES) {
          const pron = deg(angles[`forearm_${side}.pron`]);
          worst = Math.max(worst, 20 - pron, pron - 70);
        }
        return worst;
      }, 0, "° outside a hybrid grip"),
  },
  {
    id: "blades-together",
    label: "Shoulder blades squeeze together",
    cue: "Drive your elbows in an arcing motion backward, upward, and moderately out away from your sides to row the dumbbells. Simultaneously pull your shoulder blades back together.",
    evaluate: (context) => {
      const drawn = prot(context, context.top, Math.min) - prot(context, context.bottom, Math.max);
      return { pass: drawn >= 12, measured: `shoulder blades draw back ${drawn.toFixed(0)}°` };
    },
  },
  {
    id: "blades-apart",
    label: "Weights pull the shoulder blades apart",
    cue: "Allow the weights to pull your shoulder blades apart to stretch your upper back muscles.",
    evaluate: (context) => {
      const apart = prot(context, context.top, Math.min);
      return { pass: apart >= 5, measured: `shoulder blades protracted ${apart.toFixed(0)}° at the bottom` };
    },
  },
  {
    id: "clear-of-floor",
    label: "Dumbbells clear the floor",
    cue: "To be able to row through a full range of motion, the dumbbells should not be in contact with the ground or the base of the bench.",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) => -Math.min(...SIDES.map((side) => anchorPoint(context.body, frame, `grip_${side}`).y - HEAD_RADIUS)) * 100,
        -1,
        " cm below the floor (negative is clearance)",
      ),
  },
  {
    id: "balls-of-feet",
    label: "Balls of the feet on the floor",
    cue: "Lie down with your chest contacting the head of the bench and your legs spread out as you position the balls of your feet on the ground.",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) => Math.max(...SIDES.map((side) => Math.abs(anchorPoint(context.body, frame, `forefoot_${side}`).y))) * 1000,
        12,
        " mm off the floor",
      ),
  },
  controlledReturn(
    "You do not have to perform an extremely slow lowering phase, but you should actively control the entire descent rather than letting the weights pull your arms down rapidly.",
  ),
];

export const spec = composeExercise({
  id: "chest-supported-dumbbell-row-elbows-out",
  catalogId: "2ab5c6f170d880839baed369debc0459",
  name: "Chest-Supported Dumbbell Row (Elbows-Out)",
  defaultLoadKg: LOAD_KG,
  loadUnit: "perSide",
  machines: () => machine,
  setup(body) {
    const handle = propHandles("prop-dumbbell").grip;
    const props = [dumbbellProp("dbL"), dumbbellProp("dbR")];
    const grasps = [graspProp("L", "dbL", handle), graspProp("R", "dbR", handle)];
    const chest = pointOnPad(back, CHEST_ALONG, 0.01);
    const prone = {
      ...POSTURE_HINTS.pronePlank,
      "root.y": 0.62,
      "root.z": 0.1,
      "root.pitch": 90 - INCLINE,
      "hip.flex": 35,
      "hip.abd": 35,
      "hip.rot": 0,
      "knee.flex": 30,
      "ankle.dorsi": 10,
      "toes.ext": 40,
      "lumbar.flex": 0,
      "thoracic.flex": 0,
      "neck.flex": -15,
      "clavicle.prot": 15,
      "shoulder.elev": 60,
      "shoulder.plane": 90,
      "shoulder.twist": 20,
      "elbow.flex": 5,
      "forearm.pron": 45,
      "wrist.flex": 0,
      "wrist.dev": 0,
    };
    return {
      hints: {
        start: prone,
        end: {
          ...prone,
          "clavicle.prot": -15,
          "shoulder.elev": 60,
          "shoulder.plane": 20,
          "shoulder.twist": 40,
          "elbow.flex": 95,
        },
      },
      goals: [
        restOnPlane(body, "chestFront", PAD_ORIGIN, PAD_NORMAL, 200, 0.01),
        pin(body, "chestFront", () => chest, 100),
        ...SIDES.flatMap((side) =>
          plantFootOnToeBreak(body, side, 0, new Vector3(sideSign(side) * FEET_X, 0, FEET_Z), 0.15, { weight: 70 }),
        ),
        mirrored(body, 40),
        lockAngle(body, "lumbar.flex", 0, 25),
        lockAngle(body, "thoracic.flex", 0, 25),
        lockAngle(body, "neck.flex", -10, 8),
        ...SIDES.flatMap((side) => [
          angleWithin(body, `forearm_${side}.pron`, 25, 65, 60),
          angleWithin(body, `knee_${side}.flex`, 5, 60, 30),
          angleWithin(body, `hip_${side}.abd`, 28, 45, 30),
          // The dumbbells hang clear of the floor and outside the bench.
          within(({ frame }) => anchorPoint(body, frame, `grip_${side}`).y - HEAD_RADIUS, 0.02, 10, 300),
          within(({ frame }) => sideSign(side) * anchorPoint(body, frame, `grip_${side}`).x, HANDS_CLEAR, 1, 300),
          // "Your forearms should remain fairly close to being perpendicular to the ground."
          within(({ frame }) => forearmTilt(body, frame, side), 0, 12, 2),
        ]),
      ],
      effort: true,
      keyGoals: {
        start: [
          ...SIDES.map((side) => angleWithin(body, `elbow_${side}.flex`, 0, 8, 60)),
          ...SIDES.map((side) => angleWithin(body, `clavicle_${side}.prot`, 10, 25, 60)),
          ...SIDES.map((side) => within(({ frame }) => olecranonDeg(body, frame, side), 38, 52, 2)),
        ],
        end: [
          ...SIDES.map((side) => within(({ frame }) => elbowBehind(body, frame, side), 0, 0.06, 300)),
          ...SIDES.map((side) => within(({ frame }) => flareDeg(body, frame, side), 41, 50, 3)),
          ...SIDES.map((side) => angleWithin(body, `clavicle_${side}.prot`, -25, -10, 60)),
        ],
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => anchorPoint(body, frame, "grip_L").y,
      ground: "chestFront",
      props,
      propState: (frame) => props.map((prop) => carryProp(body, frame, prop, grasps)),
      grasps,
      loads: [
        { anchor: "grip_L", share: 1, grip: "hang" },
        { anchor: "grip_R", share: 1, grip: "hang" },
      ],
      // The pad holds the chest up as well as the hips, so the back has nothing to hold.
      // The tops of the thighs bear on the bottom of the backrest with the hips, as the legs spread round the seat.
      contacts: {
        "adjustable-bench.back_pad": Object.fromEntries(
          ["thigh_L", "thigh_R", "thighShaft_L", "thighShaft_R"].map((part) => [part, PAD_RESTING[part]]),
        ),
      },
      support: {
        kind: "supported",
        contacts: [{ kind: "rest", anchors: ["chestFront", "sternum", "belly"], normal: [back.normal[0], back.normal[1], back.normal[2]] }],
        passive: ["hip", "knee", "ankle", "toes"],
      },
      required: [
        { label: "Chest", anchor: "chestFront", part: "adjustable-bench.back_pad" },
        ...SIDES.flatMap((side) => [
          { label: `${side === "L" ? "Left" : "Right"} forefoot`, anchor: `forefoot_${side}`, surfaceY: 0 },
          { label: `${side === "L" ? "Left" : "Right"} toes`, anchor: `toe_${side}`, surfaceY: 0 },
        ]),
      ],
      tempo: PULL_TEMPO,
      phaseLabels: PULL_PHASES,
      checks,
      cameraHint: { view: "Side", azimuthDeg: -125, elevationDeg: 42, zoom: 1.08 },
    };
  },
});
