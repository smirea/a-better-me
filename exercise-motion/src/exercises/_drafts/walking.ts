import { Vector3 } from "three";
import { anchorPoint, sideSign, SIDES, type Body, type Frame, type Side } from "../../body";
import { everyFrame } from "../../checks";
import { footContact, TOES_ONLY, type FormCheck, type RequiredContact, type Touch, type WaypointSpec } from "../../exercise";
import { deg } from "../../math";
import { POSTURE_HINTS } from "../../postures";
import { composeExercise } from "../../scene";
import { angleWithin, lockAngle, plantFootFlat, within } from "../../solver";

/** Feet this far off the midline, about hip width. */
const FOOT_X = 0.09;
/** One step, heel to heel, and its parts in seconds: about 0.7 m at 105 steps a minute, 1.2 m/s (Missouri PM&R, "Normal Gait"). */
const STEP = 0.7;
const DOUBLE_SUPPORT = 0.1;
const TO_MIDSTANCE = 0.2;
const TO_HEEL_OFF = 0.17;
/** The stance heel is up only this long before the other heel lands: on its toes alone the foot is a base 8 cm long. */
const TO_STRIKE = 0.1;
/** How far each hand swings ahead of or behind its shoulder at heel strike. */
const SWING = 0.1;

const other = (side: Side): Side => (side === "L" ? "R" : "L");
const name = (side: Side) => (side === "L" ? "left" : "right");
const Name = (side: Side) => (side === "L" ? "Left" : "Right");

function torsoLean(body: Body, frame: Frame): number {
  const up = new Vector3(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(Math.atan2(up.z, up.y));
}

function pelvisTilt(body: Body, frame: Frame): number {
  const across = new Vector3(1, 0, 0).applyQuaternion(frame.rot[body.index.pelvis]);
  return deg(Math.asin(Math.min(1, Math.abs(across.y))));
}

/** How far a hand hangs ahead of its shoulder. */
const handAhead = (body: Body, frame: Frame, side: Side) =>
  anchorPoint(body, frame, `palm_${side}`).z - frame.pos[body.index[`shoulder_${side}`]].z;

const sole = (side: Side): RequiredContact[] =>
  (["heel", "ballIn", "ballOut", "toe"] as const).map((part) => ({ label: `${Name(side)} ${part}`, anchor: `${part}_${side}`, surfaceY: 0 }));

const checks: FormCheck[] = [
  {
    id: "upright",
    label: "Walks upright",
    cue: "Walk tall with the trunk upright and the head level (no catalog instructions; standard gait).",
    evaluate: (context) => everyFrame(context, (frame) => Math.abs(torsoLean(context.body, frame)), 8, "° of torso lean"),
  },
  {
    id: "hips-level",
    label: "Hips stay near level",
    cue: "The pelvis stays near level as the weight passes from foot to foot (no catalog instructions; standard gait).",
    evaluate: (context) => everyFrame(context, (frame) => pelvisTilt(context.body, frame), 8, "° of pelvic tilt"),
  },
  {
    id: "arms-swing",
    label: "Arms swing against the legs",
    cue: "Each arm swings forward with the opposite leg (no catalog instructions; standard gait).",
    evaluate: ({ body, frames }) => {
      const reach = SIDES.map((side) => Math.max(...frames.map((frame) => handAhead(body, frame, side))) - Math.min(...frames.map((frame) => handAhead(body, frame, side))));
      return { pass: reach.every((r) => r >= 0.1), measured: `hands swing ${reach.map((r) => (r * 100).toFixed(0)).join(" and ")} cm` };
    },
  },
];

export const spec = composeExercise({
  id: "walking",
  catalogId: "2ed5c6f170d8802aacffdd1b108eddfa",
  name: "Walking",
  defaultLoadKg: 0,
  loadUnit: "total",
  laterality: "alternating",
  setup(body) {
    const upright = {
      ...POSTURE_HINTS.standing,
      "shoulder.elev": 6,
      "shoulder.plane": 60,
      "elbow.flex": 15,
      "forearm.pron": 10,
      "lumbar.flex": 0,
      "thoracic.flex": 0,
      "neck.flex": 0,
    };
    // The right heel lands at the floor's origin and the left one a step on; a loop is two steps.
    const heelAt = (side: Side) => new Vector3(sideSign(side) * FOOT_X, 0, side === "R" ? 0 : STEP);
    const touches: Touch[] = SIDES.flatMap((side) => [
      {
        name: `${name(side)} foot`,
        goals: plantFootFlat(body, side, 0, heelAt(side), 0.08, 300),
        contacts: [footContact(side)],
        required: sole(side),
      },
      {
        name: `${name(side)} toes`,
        goals: TOES_ONLY.map((part) => within(({ frame }) => anchorPoint(body, frame, `${part}_${side}`).y, 0, 0.006, 300)),
        contacts: [footContact(side, { points: TOES_ONLY })],
        required: [
          { label: `${Name(side)} forefoot`, anchor: `forefoot_${side}`, surfaceY: 0 },
          { label: `${Name(side)} toes`, anchor: `toe_${side}`, surfaceY: 0 },
        ],
        lift: 0.04,
      },
    ]);
    /** Each arm swung with the opposite leg: `side`'s leg forward, its arm back. */
    const armsWith = (side: Side, share: number) => [
      within(({ frame }) => handAhead(body, frame, other(side)), share * SWING - 0.02, share * SWING + 0.02, 100),
      within(({ frame }) => handAhead(body, frame, side), -share * SWING - 0.02, -share * SWING + 0.02, 100),
    ];
    /** The heel of `side` just down a step ahead, the other foot pushing off its toes behind. */
    const strike = (side: Side): WaypointSpec => {
      const back = other(side);
      return {
        hints: {
          ...upright,
          "root.z": heelAt(side).z - STEP / 2 + 0.05,
          "root.y": 0.95,
          [`hip_${side}.flex`]: 22,
          [`knee_${side}.flex`]: 4,
          [`ankle_${side}.dorsi`]: 0,
          [`hip_${back}.flex`]: -12,
          [`knee_${back}.flex`]: 18,
          [`ankle_${back}.dorsi`]: -15,
          [`toes_${back}.ext`]: 35,
        },
        goals: armsWith(side, 1),
        touching: [`${name(side)} foot`, `${name(side)} toes`, `${name(back)} toes`],
        duration: TO_STRIKE,
        hold: 0,
        ease: "linear",
        label: `${Name(side)} step`,
      };
    };
    /** Both feet down: the weight rolling onto the heel ahead as the other foot pushes off its toes behind. */
    const loading = (side: Side): WaypointSpec => {
      const back = other(side);
      const struck = strike(side);
      return {
        hints: {
          ...struck.hints,
          "root.z": heelAt(side).z - STEP / 2 + 0.12,
          [`hip_${side}.flex`]: 16,
          [`knee_${side}.flex`]: 12,
          [`hip_${back}.flex`]: -10,
          [`knee_${back}.flex`]: 30,
          [`ankle_${back}.dorsi`]: -22,
          [`toes_${back}.ext`]: 45,
        },
        goals: armsWith(side, 0.8),
        touching: struck.touching,
        duration: DOUBLE_SUPPORT,
        hold: 0,
        ease: "linear",
        label: `${Name(side)} loading`,
      };
    };
    /** Standing on `side` over its foot, the other swinging through. */
    const midstance = (side: Side): WaypointSpec => {
      const swing = other(side);
      return {
        hints: {
          ...upright,
          "root.z": heelAt(side).z + 0.08,
          "root.y": 0.97,
          [`hip_${side}.flex`]: 0,
          [`knee_${side}.flex`]: 6,
          [`hip_${swing}.flex`]: 20,
          [`knee_${swing}.flex`]: 55,
          [`ankle_${swing}.dorsi`]: 2,
        },
        goals: armsWith(side, 0),
        touching: [`${name(side)} foot`, `${name(side)} toes`],
        duration: TO_MIDSTANCE,
        hold: 0,
        ease: "linear",
        side: swing,
        label: `${Name(swing)} swing`,
      };
    };
    /** Still flat on `side`, the weight passing ahead of it and the other leg reaching for its step. */
    const heelOff = (side: Side): WaypointSpec => {
      const swing = other(side);
      const mid = midstance(side);
      return {
        hints: {
          ...mid.hints,
          "root.z": heelAt(side).z + 0.2,
          "root.y": 0.96,
          [`hip_${side}.flex`]: -6,
          [`hip_${swing}.flex`]: 25,
          [`knee_${swing}.flex`]: 25,
          [`ankle_${swing}.dorsi`]: 4,
        },
        goals: armsWith(swing, 0.6),
        touching: mid.touching,
        duration: TO_HEEL_OFF,
        hold: 0,
        ease: "linear",
        side: swing,
        label: `${Name(swing)} reach`,
      };
    };
    return {
      hints: { start: strike("R").hints, end: midstance("R").hints },
      waypoints: [strike("R"), loading("R"), midstance("R"), heelOff("R"), strike("L"), loading("L"), midstance("L"), heelOff("L")],
      touches,
      travel: [0, 0, 2 * STEP],
      goals: [
        ...SIDES.flatMap((side) => [
          angleWithin(body, `elbow_${side}.flex`, 10, 25, 60),
          angleWithin(body, `wrist_${side}.flex`, -10, 10, 60),
          angleWithin(body, `ankle_${side}.inv`, -4, 4, 60),
          within(({ frame }) => Math.abs(anchorPoint(body, frame, `palm_${side}`).x - frame.pos[body.index[`hip_${side}`]].x), 0.1, 0.16, 100),
        ]),
        within(({ frame }) => pelvisTilt(body, frame), 0, 5, 3),
        within(({ frame }) => torsoLean(body, frame), -2, 5, 3),
        lockAngle(body, "lumbar.flex", 0, 16),
        lockAngle(body, "thoracic.flex", 0, 14),
        lockAngle(body, "neck.flex", 0, 8),
        lockAngle(body, "neck.twist", 0, 20),
        lockAngle(body, "neck.bend", 0, 20),
      ],
      effort: true,
      keyGoals: { start: [], end: [] },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => frame.pos[body.index.pelvis].z,
      ground: "heel_L",
      grips: "relaxed",
      loads: [],
      support: { kind: "standing" },
      required: [],
      checks,
      cameraHint: { view: "Side", azimuthDeg: 75, elevationDeg: 8, zoom: 1.1 },
    };
  },
});
