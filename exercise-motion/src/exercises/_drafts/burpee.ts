import { Vector3 } from "three";
import { anchorPoint, SIDES, type Body, type Frame, type Side } from "../../body";
import { footContact, TOES_ONLY, palmContact, type FormCheck, type RequiredContact, type Touch, type WaypointSpec } from "../../exercise";
import { deg } from "../../math";
import { checkNeutralNeck, plantBothFeet, plantBothToes, POSTURE_HINTS } from "../../postures";
import { composeExercise } from "../../scene";
import { angleWithin, keepAbove, lockAngle, mirrored, palmOnFloor, within, type Goal } from "../../solver";

/** Feet about hip width, heels on the floor's origin. */
const FOOT_X = 0.13;
/** Palms "just outside the feet", 0.30 m ahead of the toes (the g02 dossier, from NASM and CrossFit). */
const HAND_X = 0.24;
const HAND_Z = 0.52;
/** The balls of the feet in the plank, as far behind the hands as the push-up's. */
const PLANK_BALL_Z = HAND_Z - 1.37;
/** The jump: 0.4 s in the air is about 20 cm. */
const FLIGHT = 0.4;
const FINGERS = new Vector3(0.18, 0, 0.984).normalize();

const Name = (side: Side) => (side === "L" ? "Left" : "Right");

const lowestFoot = (body: Body, frame: Frame) =>
  Math.min(...SIDES.flatMap((side) => ["heel", "toe", "forefoot"].map((part) => anchorPoint(body, frame, `${part}_${side}`).y)));

/** How far the hip sits off the shoulder-to-ankle line, seen from the side. */
function hipOffLine(body: Body, frame: Frame): number {
  let worst = 0;
  for (const side of SIDES) {
    const shoulder = frame.pos[body.index[`shoulder_${side}`]];
    const hip = frame.pos[body.index[`hip_${side}`]];
    const ankle = frame.pos[body.index[`ankle_${side}`]];
    const alongY = ankle.y - shoulder.y;
    const alongZ = ankle.z - shoulder.z;
    const cross = Math.abs(alongZ * (hip.y - shoulder.y) - alongY * (hip.z - shoulder.z));
    worst = Math.max(worst, cross / Math.hypot(alongY, alongZ));
  }
  return worst;
}

const checks: FormCheck[] = [
  {
    id: "chest-touches",
    label: "Chest lowers to the floor",
    cue: "Lower the chest to the floor (no catalog instructions; the g02 dossier, from NASM and CrossFit).",
    evaluate: ({ body, frames }) => {
      const gap = Math.min(...frames.map((frame) => anchorPoint(body, frame, "chestFront").y));
      return { pass: gap <= 0.03, measured: `chest ${(gap * 100).toFixed(1)} cm above the floor at the bottom` };
    },
  },
  {
    id: "straight-plank",
    label: "Body straight in the plank",
    cue: "A straight body line in the plank, hip within 5 cm of the shoulder-to-ankle line (no catalog instructions; the g02 dossier).",
    evaluate: ({ body, frames, bottom }) => {
      const off = hipOffLine(body, frames[bottom]) * 100;
      return { pass: off <= 5, measured: `hip ${off.toFixed(1)} cm off the line at the bottom of the push-up` };
    },
  },
  {
    id: "arms-overhead",
    label: "Jumps with the arms overhead",
    cue: "Stand and jump with the hands overhead (no catalog instructions; the g02 dossier).",
    evaluate: ({ frames, angles, body }) => {
      let best = 0;
      frames.forEach((frame, f) => {
        if (lowestFoot(body, frame) > 0.02) best = Math.max(best, Math.min(deg(angles[f]["shoulder_L.elev"]), deg(angles[f]["shoulder_R.elev"])));
      });
      return { pass: best >= 150, measured: `arms raised ${best.toFixed(0)}° in the air` };
    },
  },
  {
    id: "leaves-floor",
    label: "Feet leave the floor",
    cue: "Stand and jump (no catalog instructions; the g02 dossier).",
    evaluate: ({ body, frames }) => {
      const high = Math.max(...frames.map((frame) => lowestFoot(body, frame)));
      return { pass: high >= 0.08, measured: `feet ${(high * 100).toFixed(0)} cm off the floor at the top of the jump` };
    },
  },
  checkNeutralNeck("Keep the neck in line with the trunk (no catalog instructions; standard push-up and squat form)."),
];

export const spec = composeExercise({
  id: "burpee",
  catalogId: "31c5c6f170d8800685abe9fd6c2983de",
  name: "Burpee",
  defaultLoadKg: 0,
  loadUnit: "total",
  setup(body) {
    const fingers = (side: Side) => new Vector3(side === "L" ? FINGERS.x : -FINGERS.x, 0, FINGERS.z);
    const stand = POSTURE_HINTS.standing;
    const plank = POSTURE_HINTS.pronePlank;
    const shift = HAND_Z - 0.25;
    const tall = {
      ...plank,
      "root.y": 0.44,
      "root.z": -0.25 + shift,
      "root.pitch": 72,
      "hip.flex": 0,
      "hip.abd": 2,
      "knee.flex": 3,
      "ankle.dorsi": 12,
      "toes.ext": 52,
      "lumbar.flex": 0,
      "thoracic.flex": 0,
      "neck.flex": 2,
      "clavicle.elev": 8,
      "shoulder.elev": 70,
      "shoulder.plane": 80,
      "shoulder.twist": 5,
      "elbow.flex": 5,
      "forearm.pron": 50,
      "wrist.flex": -78,
      "wrist.dev": -10,
    };
    const low = {
      ...tall,
      "root.y": 0.15,
      "root.z": -0.15 + shift,
      "root.pitch": 90,
      "toes.ext": 70,
      "clavicle.prot": -12,
      "shoulder.elev": 45,
      "shoulder.plane": 10,
      "shoulder.twist": 0,
      "elbow.flex": 145,
      "wrist.flex": -45,
      "wrist.dev": -12,
    };
    const squat = {
      ...stand,
      "root.y": 0.5,
      "root.z": -0.05,
      "root.pitch": 35,
      "hip.flex": 115,
      "hip.abd": 12,
      "knee.flex": 125,
      "ankle.dorsi": 25,
      "lumbar.flex": 15,
      "thoracic.flex": 10,
      "shoulder.elev": 60,
      "shoulder.plane": 85,
      "elbow.flex": 5,
      "forearm.pron": 50,
      "wrist.flex": -70,
      "neck.flex": -15,
    };
    const takeOff = {
      ...stand,
      "root.y": 1.0,
      "hip.abd": 4,
      "knee.flex": 4,
      "ankle.dorsi": -25,
      "toes.ext": 40,
      "shoulder.elev": 165,
      "shoulder.plane": 85,
      "elbow.flex": 10,
    };
    const landing = {
      ...stand,
      "root.y": 0.88,
      "root.z": -0.04,
      "root.pitch": 12,
      "hip.flex": 30,
      "hip.abd": 6,
      "knee.flex": 35,
      "ankle.dorsi": 15,
      "shoulder.elev": 90,
      "shoulder.plane": 85,
      "elbow.flex": 10,
    };
    const sole = (side: Side): RequiredContact[] =>
      (["heel", "ballIn", "ballOut", "toe"] as const).map((part) => ({ label: `${Name(side)} ${part}`, anchor: `${part}_${side}`, surfaceY: 0 }));
    // The flat feet and the balls they rise onto share the toe, so rising onto them is a roll, not a step; the plank's
    // feet share nothing with them, so the jumps back and in are in the air.
    const touches: Touch[] = [
      { name: "feet", goals: plantBothFeet(body, FOOT_X, 0, 0.2, 0, 300), contacts: SIDES.map((side) => footContact(side)), required: SIDES.flatMap(sole), lift: 0.08 },
      {
        name: "balls",
        goals: SIDES.flatMap((side) => TOES_ONLY.map((part) => within(({ frame }) => anchorPoint(body, frame, `${part}_${side}`).y, 0, 0.006, 300))),
        contacts: SIDES.map((side) => footContact(side, { points: TOES_ONLY })),
        required: SIDES.map((side) => ({ label: `${Name(side)} toes`, anchor: `toe_${side}`, surfaceY: 0 })),
      },
      {
        name: "plank",
        goals: plantBothToes(body, 0.12, PLANK_BALL_Z, 0, 70),
        contacts: SIDES.map((side) => footContact(side, { points: TOES_ONLY })),
        required: SIDES.map((side) => ({ label: `${Name(side)} forefoot`, anchor: `forefoot_${side}`, surfaceY: 0 })),
        lift: 0.08,
      },
      {
        name: "hands",
        goals: SIDES.flatMap((side) => palmOnFloor(body, side, new Vector3(side === "L" ? HAND_X : -HAND_X, 0, HAND_Z), fingers(side), 100)),
        contacts: SIDES.map((side) => palmContact(side)),
        required: SIDES.map((side) => ({ label: `${Name(side)} palm`, anchor: `palm_${side}`, surfaceY: 0 })),
        free: true,
      },
    ];
    const straight: Goal[] = [
      lockAngle(body, "knee_L.flex", 3, 20),
      lockAngle(body, "knee_R.flex", 3, 20),
      within(({ frame }) => hipOffLine(body, frame), 0, 0.03, 300),
    ];
    const crouched = ["feet", "balls", "hands"];
    const waypoints: WaypointSpec[] = [
      { hints: tall, touching: ["plank", "hands"], goals: straight, duration: 0.35, hold: 0, label: "Jump back" },
      {
        hints: low,
        touching: ["plank", "hands"],
        goals: [...straight, within(({ frame }) => anchorPoint(body, frame, "chestFront").y, 0.006, 0.02, 300)],
        duration: 0.45,
        hold: 0,
        label: "Lower",
      },
      { hints: tall, touching: ["plank", "hands"], goals: straight, duration: 0.4, hold: 0, label: "Push up" },
      { hints: squat, touching: crouched, duration: 0.35, hold: 0, label: "Jump in" },
      {
        hints: takeOff,
        touching: ["balls"],
        goals: SIDES.map((side) => angleWithin(body, `shoulder_${side}.elev`, 155, 175, 60)),
        duration: 0.4,
        hold: 0,
        ease: "in",
        label: "Drive up",
      },
      { hints: landing, touching: ["feet", "balls"], flight: true, duration: FLIGHT, hold: 0, label: "Jump" },
      { hints: squat, touching: crouched, duration: 0.5, hold: 0, ease: "out", label: "Squat down" },
    ];
    return {
      hints: { start: tall, end: low },
      waypoints,
      touches,
      goals: [
        mirrored(body, 40),
        lockAngle(body, "neck.flex", 0, 6),
        keepAbove(body, "chestFront", 0.004, 180),
        ...SIDES.map((side) => keepAbove(body, `elbowTip_${side}`, 0.07, 28)),
      ],
      effort: true,
      keyGoals: { start: [], end: [] },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => -anchorPoint(body, frame, "chestFront").y,
      ground: "forefoot_L",
      grips: "flat-floor",
      loads: [],
      support: { kind: "planted" },
      required: [],
      checks,
      cameraHint: { view: "Side", azimuthDeg: -70, elevationDeg: 10, zoom: 1.0 },
    };
  },
});
