import { Vector3 } from "three";
import { anchorPoint, sideSign, SIDES, type Body, type Frame, type Side } from "../../body";
import { everyFrame } from "../../checks";
import { footContact, TOES_ONLY, type FormCheck, type RequiredContact, type Touch, type WaypointSpec } from "../../exercise";
import { carryProp, graspProp } from "../../grasp";
import { deg } from "../../math";
import { dumbbellProp, propHandles } from "../../machines";
import { POSTURE_HINTS } from "../../postures";
import { composeExercise } from "../../scene";
import { angleWithin, lockAngle, plantFootFlat, within, type Goal } from "../../solver";

const LOAD_KG = 24;
/** Feet this far off the midline, about hip width. */
const FOOT_X = 0.09;
/** One step, heel to heel: "it is natural to take shorter strides" under a heavy carry. */
const STEP = 0.55;
/** Heel strike to midstance, midstance to the heel rising, and on to the other heel strike, in seconds: about 110 steps a minute. */
const TO_MIDSTANCE = 0.2;
const TO_HEEL_OFF = 0.15;
/** The stance heel is up only this long before the other heel lands: on its toes alone the foot is a base 8 cm long. */
const TO_STRIKE = 0.1;
/**
 * Heel strike to the rear toes leaving the floor, in seconds: the double support of a walk. Where the floor pushes
 * can't jump from one foot to the other, so it travels across under both feet in this time.
 */
const DOUBLE_SUPPORT = 0.1;

const other = (side: Side): Side => (side === "L" ? "R" : "L");
const name = (side: Side) => (side === "L" ? "left" : "right");

function torsoLean(body: Body, frame: Frame): number {
  const up = new Vector3(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(Math.atan2(up.z, up.y));
}

/** How far the shoulders tip off level, in degrees. */
function shouldersTilt(body: Body, frame: Frame): number {
  const l = frame.pos[body.index.shoulder_L];
  const r = frame.pos[body.index.shoulder_R];
  return deg(Math.atan2(Math.abs(l.y - r.y), Math.abs(l.x - r.x)));
}

/** How far the hip bones tip off level, in degrees. */
function pelvisTilt(body: Body, frame: Frame): number {
  const across = new Vector3(1, 0, 0).applyQuaternion(frame.rot[body.index.pelvis]);
  return deg(Math.asin(Math.min(1, Math.abs(across.y))));
}

/** How far a palm turns away from facing its thigh, in degrees, seen from above. */
function palmOffThigh(body: Body, frame: Frame, side: Side): number {
  const palm = new Vector3(-sideSign(side), 0, 0).applyQuaternion(frame.rot[body.index[`wrist_${side}`]]).setY(0).normalize();
  return deg(Math.acos(Math.min(1, -sideSign(side) * palm.x)));
}

/** Each dumbbell hangs outside its thigh. */
function atSides(body: Body, weight: number): Goal {
  const grip = new Vector3();
  return ({ frame, push }) => {
    for (const side of SIDES) {
      anchorPoint(body, frame, `grip_${side}`, grip);
      push(weight * Math.min(0, sideSign(side) * (grip.x - frame.pos[body.index[`hip_${side}`]].x) - 0.17));
    }
  };
}

// The toe is listed with the sole so the flat foot and its toes are one foot to the schedule: a heel that rises while
// the toes stay down is the foot rolling, not leaving the floor.
const sole = (side: Side): RequiredContact[] =>
  (["heel", "ballIn", "ballOut", "toe"] as const).map((part) => ({ label: `${sideSide(side)} ${part}`, anchor: `${part}_${side}`, surfaceY: 0 }));
const sideSide = (side: Side) => (side === "L" ? "Left" : "Right");

const checks: FormCheck[] = [
  {
    id: "upright",
    label: "Walks upright",
    cue: "Walk forward while holding the dumbbells at your sides, maintaining an upright posture with your shoulders approximately level.",
    evaluate: (context) => everyFrame(context, (frame) => Math.abs(torsoLean(context.body, frame)), 8, "° of torso lean"),
  },
  {
    id: "shoulders-level",
    label: "Shoulders stay level",
    cue: "Walk forward while holding the dumbbells at your sides, maintaining an upright posture with your shoulders approximately level.",
    evaluate: (context) => everyFrame(context, (frame) => shouldersTilt(context.body, frame), 5, "° of shoulder tilt"),
  },
  {
    id: "hips-level",
    label: "Hip bones stay level",
    cue: "Keep the tops of your hip bones approximately level throughout your set rather than letting them drop down to one side when taking each step.",
    evaluate: (context) => everyFrame(context, (frame) => pelvisTilt(context.body, frame), 6, "° of pelvic tilt"),
  },
  {
    id: "arms-still",
    label: "Arms don't swing",
    cue: "While you will not swing your arms like you would when walking normally, your torso and lower body should look similar to how they would when you walk normally.",
    evaluate: (context) =>
      everyFrame(context, (_, a) => Math.max(...SIDES.map((side) => deg(a[`shoulder_${side}.elev`]))), 15, "° of arm swing off hanging"),
  },
  {
    id: "palms-in",
    label: "Palms face the thighs",
    cue: "Hold the dumbbells at your sides with straight elbows as your palms face in toward your thighs.",
    evaluate: (context) =>
      everyFrame(context, (frame) => Math.max(...SIDES.map((side) => palmOffThigh(context.body, frame, side))), 20, "° off facing the thigh"),
  },
];

export const spec = composeExercise({
  id: "dumbbell-farmers-carry",
  catalogId: "1a15c6f170d88079bb03fe2e496567d8",
  name: "Dumbbell Farmer’s Carry",
  defaultLoadKg: LOAD_KG,
  loadUnit: "perSide",
  laterality: "alternating",
  setup(body) {
    const handle = propHandles("prop-dumbbell").grip;
    const props = [dumbbellProp("dbL"), dumbbellProp("dbR")];
    const grasps = [graspProp("L", "dbL", handle), graspProp("R", "dbR", handle)];
    const upright = {
      ...POSTURE_HINTS.standing,
      "shoulder.elev": 6,
      "shoulder.plane": 10,
      "elbow.flex": 4,
      "forearm.pron": 0,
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
          { label: `${sideSide(side)} forefoot`, anchor: `forefoot_${side}`, surfaceY: 0 },
          { label: `${sideSide(side)} toes`, anchor: `toe_${side}`, surfaceY: 0 },
        ],
        lift: 0.05,
      },
    ]);
    /** The heel of `side` just down a step ahead, the other foot pushing off its toes behind. */
    const strike = (side: Side): WaypointSpec => {
      const back = other(side);
      return {
        hints: {
          ...upright,
          "root.z": heelAt(side).z - STEP / 2 + 0.05,
          "root.y": 0.95,
          [`hip_${side}.flex`]: 22,
          [`knee_${side}.flex`]: 5,
          [`ankle_${side}.dorsi`]: 0,
          [`hip_${back}.flex`]: -12,
          [`knee_${back}.flex`]: 20,
          [`ankle_${back}.dorsi`]: -15,
          [`toes_${back}.ext`]: 35,
        },
        touching: [`${name(side)} foot`, `${name(side)} toes`, `${name(back)} toes`],
        duration: TO_STRIKE,
        hold: 0,
        ease: "linear",
        label: `${sideSide(side)} step`,
      };
    };
    /** Both feet down: weight rolling onto the heel of `side` ahead as the other pushes off its toes behind. */
    const loading = (side: Side): WaypointSpec => {
      const back = other(side);
      const struck = strike(side);
      return {
        hints: {
          ...struck.hints,
          "root.z": heelAt(side).z - STEP / 2 + 0.12,
          [`hip_${side}.flex`]: 16,
          [`knee_${side}.flex`]: 10,
          [`hip_${back}.flex`]: -8,
          [`knee_${back}.flex`]: 28,
          [`ankle_${back}.dorsi`]: -22,
          [`toes_${back}.ext`]: 45,
        },
        touching: struck.touching,
        duration: DOUBLE_SUPPORT,
        hold: 0,
        ease: "linear",
        label: `${sideSide(side)} loading`,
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
          [`knee_${side}.flex`]: 8,
          [`hip_${swing}.flex`]: 22,
          [`knee_${swing}.flex`]: 50,
          [`ankle_${swing}.dorsi`]: 2,
        },
        touching: [`${name(side)} foot`, `${name(side)} toes`],
        duration: TO_MIDSTANCE,
        hold: 0,
        ease: "linear",
        side: swing,
        label: `${sideSide(swing)} swing`,
      };
    };
    /** Still flat on `side`, the weight passing ahead of it and the other leg reaching for its step. */
    const heelOff = (side: Side): WaypointSpec => {
      const swing = other(side);
      const mid = midstance(side);
      return {
        hints: {
          ...mid.hints,
          "root.z": heelAt(side).z + 0.17,
          "root.y": 0.96,
          [`hip_${side}.flex`]: -5,
          [`hip_${swing}.flex`]: 24,
          [`knee_${swing}.flex`]: 25,
          [`ankle_${swing}.dorsi`]: 4,
        },
        touching: mid.touching,
        duration: TO_HEEL_OFF,
        hold: 0,
        ease: "linear",
        side: swing,
        label: `${sideSide(swing)} reach`,
      };
    };
    return {
      hints: { start: strike("R").hints, end: midstance("R").hints },
      waypoints: [strike("R"), loading("R"), midstance("R"), heelOff("R"), strike("L"), loading("L"), midstance("L"), heelOff("L")],
      touches,
      travel: [0, 0, 2 * STEP],
      goals: [
        ...SIDES.flatMap((side) => [
          angleWithin(body, `elbow_${side}.flex`, 2, 8, 60),
          angleWithin(body, `shoulder_${side}.elev`, 0, 10, 60),
          // The arms hang still under the shoulders: "you will not swing your arms like you would when walking".
          within(({ frame }) => anchorPoint(body, frame, `grip_${side}`).z - frame.pos[body.index[`shoulder_${side}`]].z, -0.015, 0.015, 300),
          angleWithin(body, `forearm_${side}.pron`, -15, 15, 40),
          within(({ frame }) => palmOffThigh(body, frame, side), 0, 10, 3),
          angleWithin(body, `wrist_${side}.flex`, -8, 8, 60),
          angleWithin(body, `ankle_${side}.inv`, -4, 4, 60),
        ]),
        atSides(body, 200),
        within(({ frame }) => pelvisTilt(body, frame), 0, 4, 3),
        within(({ frame }) => shouldersTilt(body, frame), 0, 3, 3),
        within(({ frame }) => torsoLean(body, frame), -3, 5, 3),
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
      props,
      propState: (frame) => props.map((prop) => carryProp(body, frame, prop, grasps)),
      grasps,
      loads: SIDES.map((side) => ({ anchor: `grip_${side}`, share: 1, grip: "hang" as const })),
      support: { kind: "standing" },
      required: [],
      checks,
      cameraHint: { view: "Side", azimuthDeg: 75, elevationDeg: 8, zoom: 1.1 },
    };
  },
});
