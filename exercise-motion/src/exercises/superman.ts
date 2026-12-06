import { Vector3 } from "three";
import { anchorPoint, SIDES, type Frame } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { deg } from "../math";
import { composeExercise } from "../scene";
import { angleWithin, keepAbove, mirrored, restOnPlane, within } from "../solver";
import { angleEveryFrame, girdleRhythm } from "./_g01-p3";
import { checkControlledLowering } from "./_tempo";

const UP = new Vector3(0, 1, 0);
const FLOOR = new Vector3();
/** What stays on the floor through the lift: "your abdomen and the front of your hips remain in contact with the ground". */
const BASE = ["bellyLow", "beltFront"];
/** What rests on the floor between lifts and leaves it at the top. */
const CHEST = ["pec_L", "pec_R"];
const FEET = ["toesTop_L", "toesTop_R"];

const LIFT = "Lift your chest, arms, and feet as high off the ground as you comfortably can by arching your lower back in a controlled manner and squeezing your glutes while keeping your knees and elbows straight.";

const checks: FormCheck[] = [
  {
    id: "lift-ends",
    label: "Chest, hands and feet leave the floor",
    cue: LIFT,
    evaluate: ({ body, frames, bottom }) => {
      const f = frames[bottom];
      const y = (a: string) => anchorPoint(body, f, a).y * 100;
      const chest = Math.min(...CHEST.map(y));
      const hands = Math.min(y("fingertips_L"), y("fingertips_R"), y("palmHeel_L"), y("palmHeel_R"));
      const feet = Math.min(...FEET.map(y), y("toe_L"), y("toe_R"));
      return {
        pass: chest >= 5 && hands >= 8 && feet >= 6,
        measured: `chest ${chest.toFixed(1)} cm, hands ${hands.toFixed(1)} cm, feet ${feet.toFixed(1)} cm off the floor at the top`,
      };
    },
  },
  {
    id: "belly-down",
    label: "Abdomen and hips stay on the floor",
    cue: "Throughout the set, continue keeping your chin mildly tucked without moving your neck as your abdomen and the front of your hips remain in contact with the ground.",
    evaluate: (context) =>
      everyFrame(context, (frame) => Math.max(...BASE.map((a) => anchorPoint(context.body, frame, a).y)) * 100, 1.5, " cm off the floor"),
  },
  angleEveryFrame("knees-straight", "Knees stay straight", LIFT, "knee.flex", 10),
  angleEveryFrame("elbows-straight", "Elbows stay straight", LIFT, "elbow.flex", 10),
  {
    id: "chin-tucked",
    label: "Chin stays mildly tucked",
    cue: "Throughout the set, continue keeping your chin mildly tucked without moving your neck",
    evaluate: (context) => {
      const start = deg(context.angles[context.top]["neck.flex"]);
      const tuck = everyFrame(context, (_, a) => -deg(a["neck.flex"]), 5, "° of neck extension");
      const moved = everyFrame(context, (_, a) => Math.abs(deg(a["neck.flex"]) - start), 10, "° of neck movement");
      return { pass: tuck.pass && moved.pass, measured: `${tuck.measured}; ${moved.measured}` };
    },
  },
  {
    id: "hold",
    label: "Holds the top about two seconds",
    cue: "After you have fully lifted up, statically hold this position for a brief period of time, such as about two seconds.",
    evaluate: ({ sequence }) => {
      const hold = sequence.phases.find((p) => p.name === "bottom")!;
      const seconds = (hold.to - hold.from + 1) / sequence.fps;
      return { pass: seconds >= 1.5, measured: `holds ${seconds.toFixed(1)} s at the top` };
    },
  },
  checkControlledLowering("Reverse the movement by gradually lowering your chest, arms, and feet back onto the ground.", "toEnd"),
];

export const spec = composeExercise({
  id: "superman",
  catalogId: "1a45c6f170d8807cae53dd7f488cd0f3",
  name: "Superman",
  defaultLoadKg: 0,
  loadUnit: "total",
  setup(body) {
    const prone = {
      "root.y": 0.12,
      "root.z": 0,
      "root.pitch": 90,
      "hip.flex": 0,
      "hip.abd": 4,
      "hip.rot": 0,
      "knee.flex": 3,
      "ankle.dorsi": -40,
      "lumbar.flex": 0,
      "thoracic.flex": 0,
      "neck.flex": 8,
      "shoulder.elev": 162,
      "shoulder.plane": 90,
      "shoulder.twist": 0,
      "elbow.flex": 3,
      "forearm.pron": 0,
      "wrist.flex": 0,
    };
    const lifted = {
      ...prone,
      "root.pitch": 88,
      "hip.flex": -18,
      "lumbar.flex": -18,
      "thoracic.flex": -8,
      "neck.flex": 8,
      "shoulder.elev": 162,
    };
    const handsY = (frame: Frame) => Math.min(frame.pos[body.index.wrist_L].y, frame.pos[body.index.wrist_R].y);
    return {
      hints: { start: prone, end: lifted },
      goals: [
        ...BASE.map((a) => restOnPlane(body, a, FLOOR, UP, 450, 0.004)),
        keepAbove(body, "nose", 0.02, 60),
        keepAbove(body, "brow", 0.02, 60),
        ...SIDES.flatMap((side) => [
          angleWithin(body, `knee_${side}.flex`, 2, 6, 40),
          angleWithin(body, `elbow_${side}.flex`, 2, 6, 40),
          angleWithin(body, `hip_${side}.abd`, 2, 8, 30),
          angleWithin(body, `hip_${side}.rot`, -5, 5, 30),
          angleWithin(body, `shoulder_${side}.plane`, 84, 90, 60),
          angleWithin(body, `forearm_${side}.pron`, -10, 10, 30),
          angleWithin(body, `shoulder_${side}.elev`, 158, 166, 60),
          angleWithin(body, `shoulder_${side}.twist`, -10, 10, 60),
          girdleRhythm(body, side),
          angleWithin(body, `wrist_${side}.flex`, -10, 10, 30),
          angleWithin(body, `clavicle_${side}.prot`, -5, 5, 30),
          angleWithin(body, `ankle_${side}.dorsi`, -24, -14, 40),
          keepAbove(body, `fingertips_${side}`, 0, 40),
          keepAbove(body, `knuckles_${side}`, 0, 40),
          keepAbove(body, `kneecap_${side}`, 0.008, 40),
          keepAbove(body, `toe_${side}`, 0.024, 120),
          keepAbove(body, `toesTop_${side}`, 0.024, 120),
          keepAbove(body, `forefoot_${side}`, 0.024, 120),
          // Hands about shoulder-width apart in front, as when reaching overhead standing.
          within(({ frame }) => Math.abs(frame.pos[body.index[`wrist_${side}`]].x), 0.15, 0.24, 100),
        ]),
        angleWithin(body, "neck.flex", 2, 12, 80),
        angleWithin(body, "neck.bend", -3, 3, 30),
        angleWithin(body, "neck.twist", -3, 3, 30),
        angleWithin(body, "lumbar.twist", -2, 2, 30),
        angleWithin(body, "thoracic.twist", -2, 2, 30),
        angleWithin(body, "lumbar.bend", -2, 2, 30),
        angleWithin(body, "thoracic.bend", -2, 2, 30),
        angleWithin(body, "thoracic.flex", -12, 3, 30),
        mirrored(body, 40),
      ],
      effort: true,
      keyGoals: {
        start: [
          ...CHEST.map((a) => restOnPlane(body, a, FLOOR, UP, 80, 0.004)),
          ...FEET.map((a) => restOnPlane(body, a, FLOOR, UP, 80, -0.024)),
          within(({ frame }) => handsY(frame), 0, 0.06, 100),
          angleWithin(body, "lumbar.flex", -3, 3, 40),
          angleWithin(body, "thoracic.flex", -2, 2, 40),
        ],
        end: [
          angleWithin(body, "lumbar.flex", -22, -15, 60),
          angleWithin(body, "thoracic.flex", -10, -6, 40),
          ...SIDES.map((side) => angleWithin(body, `hip_${side}.flex`, -22, -14, 60)),
          ...FEET.map((a) => within(({ frame }) => anchorPoint(body, frame, a).y, 0.08, 0.16, 200)),
          within(({ frame }) => handsY(frame), 0.17, 0.3, 100),
        ],
      },
      steady: BASE.flatMap((a) => [(frame: Frame) => anchorPoint(body, frame, a).x, (frame: Frame) => anchorPoint(body, frame, a).z]),
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => anchorPoint(body, frame, "chest").y,
      ground: "bellyLow",
      grips: "relaxed",
      tempo: { lower: 1.2, bottom: 2, raise: 1.8, top: 0.4 },
      phaseLabels: ["Lift", "Hold", "Lower", "Rest"],
      loads: [],
      support: {
        kind: "planted",
        contacts: [{ kind: "rest", anchors: [...BASE, ...CHEST, ...FEET] }],
      },
      required: BASE.map((anchor) => ({ label: anchor, anchor, surfaceY: 0 })),
      checks,
      cameraHint: { view: "Side", azimuthDeg: -90, elevationDeg: 10, zoom: 1.1 },
    };
  },
});
