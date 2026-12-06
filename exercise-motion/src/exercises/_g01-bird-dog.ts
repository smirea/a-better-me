import { Vector3 } from "three";
import { otherSide, SIDES, sideSign, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import { palmContact, type Contact, type FormCheck, type RequiredContact, type WaypointSpec } from "../exercise";
import { deg } from "../math";
import { checkNeutralNeck, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, braceHandOnSurface, keepAbove, pin, restOnPlane, within, type Goal } from "../solver";
import { girdleRhythm } from "./_g01-p3";

/** Hands slightly ahead of the shoulders (x ±0.19, z 0.34) so wrists stay clear of their extension limit, knees under the hips. */
const HAND_X = 0.19;
const HAND_Z = 0.34;
const KNEE_X = 0.13;
const KNEE_Z = -0.2;

const UP = new Vector3(0, 1, 0);
const FLOOR = new Vector3();
const name = (side: Side) => (side === "L" ? "Left" : "Right");

/** What lifts in each part: both a leg and the opposite arm, only an arm, or only a leg. */
export type BirdDogLift = "diagonal" | "arm" | "leg";

/** How far the pelvis (or the chest) rolls off level, in degrees. */
function pelvisRoll(body: Body, frame: Frame, joint = "pelvis") {
  const across = new Vector3(1, 0, 0).applyQuaternion(frame.rot[body.index[joint]]);
  return deg(Math.asin(Math.max(-1, Math.min(1, across.y))));
}

/** How far the shoulders sit above the hips, in metres. */
function trunkRise(body: Body, frame: Frame) {
  const p = frame.pos;
  const i = body.index;
  return (p[i.shoulder_L].y + p[i.shoulder_R].y - p[i.hip_L].y - p[i.hip_R].y) / 2;
}

/** How far a limb (shoulder to wrist or hip to ankle) points off level, in degrees: positive above. */
function limbPitch(body: Body, frame: Frame, from: string, to: string) {
  const a = frame.pos[body.index[from]];
  const b = frame.pos[body.index[to]];
  return deg(Math.atan2(b.y - a.y, Math.hypot(b.x - a.x, b.z - a.z)));
}

function handDown(body: Body, side: Side) {
  return {
    goals: [
      ...braceHandOnSurface(body, side, 0, new Vector3(sideSign(side) * HAND_X, 0, HAND_Z), new Vector3(sideSign(side) * 0.1, 0, 1).normalize(), 200, -0.004),
      restOnPlane(body, `palmHeel_${side}`, FLOOR, UP, 200, 0),
      keepAbove(body, `fingertips_${side}`, 0.004, 200),
      keepAbove(body, `knuckles_${side}`, 0.004, 200),
    ],
    contacts: [palmContact(side)] as Contact[],
    required: [{ label: `${name(side)} palm`, anchor: `palm_${side}`, surfaceY: 0 }] as RequiredContact[],
  };
}

/** A knee and the tucked toes of its foot on the floor: "on your palms, knees, and toes". */
function legDown(body: Body, side: Side) {
  const anchors = [`kneecap_${side}`, `forefoot_${side}`, `toe_${side}`];
  return {
    goals: [
      restOnPlane(body, `kneecap_${side}`, FLOOR, UP, 150, -0.002),
      restOnPlane(body, `forefoot_${side}`, FLOOR, UP, 180, -0.002),
      restOnPlane(body, `toe_${side}`, FLOOR, UP, 180, -0.002),
      pin(body, `kneecap_${side}`, () => new Vector3(sideSign(side) * KNEE_X, 0, KNEE_Z), 80, "xz"),
      pin(body, `forefoot_${side}`, () => new Vector3(sideSign(side) * KNEE_X, 0, KNEE_Z - 0.44), 80, "xz"),
    ],
    contacts: [{ kind: "rest", anchors }] as Contact[],
    required: anchors.map((anchor) => ({ label: `${name(side)} ${anchor.split("_")[0]}`, anchor, surfaceY: 0 })) as RequiredContact[],
  };
}

/** Joints that hold the box of the quadruped: arms and thighs straight down, the back flat. */
const stacked = (body: Body, side: Side, limb: "arm" | "leg"): Goal[] =>
  limb === "arm"
    ? [within(({ frame }) => -90 - limbPitch(body, frame, `shoulder_${side}`, `wrist_${side}`), -6, 6, 30), angleWithin(body, `elbow_${side}.flex`, 0, 6, 60)]
    : [within(({ frame }) => -90 - limbPitch(body, frame, `hip_${side}`, `knee_${side}`), -6, 6, 30), angleWithin(body, `knee_${side}.flex`, 85, 115, 60)];

const reached = (body: Body, side: Side, limb: "arm" | "leg"): Goal[] =>
  limb === "arm"
    ? [
        within(({ frame }) => limbPitch(body, frame, `shoulder_${side}`, `wrist_${side}`), -12, 0, 30),
        angleWithin(body, `elbow_${side}.flex`, 2, 6, 60),
        angleWithin(body, `wrist_${side}.flex`, -10, 10, 40),
        // Straight ahead, not out to the side: "level" alone takes either.
        angleWithin(body, `shoulder_${side}.plane`, 80, 100, 60),
        angleWithin(body, `shoulder_${side}.elev`, 150, 178, 60),
      ]
    : [
        within(({ frame }) => limbPitch(body, frame, `hip_${side}`, `ankle_${side}`), -8, 4, 30),
        angleWithin(body, `knee_${side}.flex`, 0, 6, 60),
        angleWithin(body, `hip_${side}.flex`, -12, 6, 60),
        angleWithin(body, `hip_${side}.abd`, 0, 8, 40),
        angleWithin(body, `hip_${side}.rot`, -8, 8, 40),
      ];

const quad = {
  ...POSTURE_HINTS.pronePlank,
  "root.y": 0.5,
  "root.z": KNEE_Z,
  "root.pitch": 76,
  "hip.flex": 78,
  "hip.abd": 3,
  "knee.flex": 98,
  "ankle.dorsi": 12,
  "toes.ext": 80,
  "lumbar.flex": 0,
  "thoracic.flex": 0,
  "neck.flex": 0,
  "shoulder.elev": 76,
  "shoulder.plane": 88,
  "elbow.flex": 2,
  "forearm.pron": 80,
  "wrist.flex": -75,
};

function lifted(leg: Side | null, arm: Side | null) {
  const hints: Record<string, number> = { ...quad };
  if (leg) Object.assign(hints, { [`hip_${leg}.flex`]: -5, [`knee_${leg}.flex`]: 3, [`ankle_${leg}.dorsi`]: -10, [`toes_${leg}.ext`]: 10 });
  if (arm) Object.assign(hints, { [`shoulder_${arm}.elev`]: 165, [`shoulder_${arm}.plane`]: 90, [`elbow_${arm}.flex`]: 2, [`forearm_${arm}.pron`]: 0, [`wrist_${arm}.flex`]: 0 });
  return hints;
}

export function birdDog(config: { id: string; catalogId: string; name: string; lift: BirdDogLift; cues: { lift: string; hold: string; level: string; spine: string; neck: string; start: string } }) {
  const { lift } = config;
  const movesArm = lift !== "leg";
  const movesLeg = lift !== "arm";
  return composeExercise({
    id: config.id,
    catalogId: config.catalogId,
    name: config.name,
    defaultLoadKg: 0,
    loadUnit: "total",
    laterality: "alternating",
    setup(body) {
      const hands = SIDES.map((side) => handDown(body, side));
      const legs = SIDES.map((side) => legDown(body, side));
      const fixed = [...(movesArm ? [] : hands), ...(movesLeg ? [] : legs)];
      const handOf = (side: Side) => hands[SIDES.indexOf(side)];
      const legOf = (side: Side) => legs[SIDES.indexOf(side)];
      /** The part that lifts `leg` (and the opposite arm), or `arm` alone. */
      const part = (side: Side): WaypointSpec => {
        const leg = movesLeg ? side : null;
        const arm = movesArm ? (lift === "diagonal" ? otherSide(side) : side) : null;
        const stay = SIDES.flatMap((s) => [
          ...(movesLeg && s !== leg ? [...legOf(s).goals, ...stacked(body, s, "leg")] : []),
          ...(movesArm && s !== arm ? [...handOf(s).goals, ...stacked(body, s, "arm")] : []),
        ]);
        return {
          hints: lifted(leg, arm),
          goals: [...(leg ? reached(body, leg, "leg") : []), ...(arm ? reached(body, arm, "arm") : [])],
          along: stay,
          duration: 1.4,
          hold: 2,
          side: leg ?? arm!,
          progress: (frame) => (leg ? -frame.pos[body.index[`ankle_${leg}`]].z : 0) + (arm ? frame.pos[body.index[`wrist_${arm}`]].z : 0),
          label: lift === "diagonal" ? `${name(side)} leg, ${name(otherSide(side)).toLowerCase()} arm` : `${name(side)} ${lift}`,
        };
      };
      const down = (label: string): WaypointSpec => ({
        hints: quad,
        goals: [
          ...(movesArm ? hands.flatMap((h) => h.goals) : []),
          ...(movesLeg ? legs.flatMap((l) => l.goals) : []),
          ...SIDES.flatMap((s) => [...stacked(body, s, "arm"), ...stacked(body, s, "leg")]),
        ],
        duration: 1.4,
        hold: 0.4,
        label,
      });
      const holdCheck: FormCheck = {
        id: "pelvis-level",
        label: movesLeg ? "Hips stay level" : "Chest stays square to the floor",
        cue: config.cues.level,
        evaluate: (context) =>
          everyFrame(context, (frame) => Math.abs(pelvisRoll(context.body, frame, movesLeg ? "pelvis" : "thoracic")), 5, movesLeg ? "° of pelvic roll" : "° of chest roll"),
      };
      const reach: FormCheck = {
        id: "limbs-reach",
        label: "Limbs reach out straight, about level",
        cue: config.cues.lift,
        evaluate: ({ body, frames, angles, bottom }) => {
          const f = frames[bottom];
          const a = angles[bottom];
          const parts: string[] = [];
          let pass = true;
          if (movesLeg) {
            const pitch = limbPitch(body, f, "hip_R", "ankle_R");
            const knee = deg(a["knee_R.flex"]);
            pass &&= Math.abs(pitch) <= 15 && knee <= 10;
            parts.push(`right leg ${pitch.toFixed(0)}° off level, knee ${knee.toFixed(0)}°`);
          }
          if (movesArm) {
            const arm = lift === "diagonal" ? "L" : "R";
            const pitch = limbPitch(body, f, `shoulder_${arm}`, `wrist_${arm}`);
            const elbow = deg(a[`elbow_${arm}.flex`]);
            pass &&= pitch >= -25 && pitch <= 15 && elbow <= 10;
            parts.push(`${name(arm).toLowerCase()} arm ${pitch.toFixed(0)}° off level, elbow ${elbow.toFixed(0)}°`);
          }
          return { pass, measured: parts.join("; ") };
        },
      };
      const spine: FormCheck = {
        id: "spine-still",
        label: "Lower back doesn't arch",
        cue: config.cues.spine,
        evaluate: (context) => {
          const start = deg(context.angles[context.top]["lumbar.flex"]);
          return everyFrame(context, (_, a) => Math.abs(deg(a["lumbar.flex"]) - start), 5, "° of lumbar change");
        },
      };
      const startStacked: FormCheck = {
        id: "start-stacked",
        label: "Arms and thighs straight down at the start",
        cue: config.cues.start,
        evaluate: ({ body, frames, top }) => {
          const f = frames[top];
          const offs = SIDES.flatMap((s) => [90 + limbPitch(body, f, `shoulder_${s}`, `wrist_${s}`), 90 + limbPitch(body, f, `hip_${s}`, `knee_${s}`)]);
          const worst = Math.max(...offs.map(Math.abs));
          return { pass: worst <= 10, measured: `arms and thighs up to ${worst.toFixed(0)}° off plumb at the start` };
        },
      };
      const holds: FormCheck = {
        id: "hold",
        label: "Holds the lift about two seconds",
        cue: config.cues.hold,
        evaluate: ({ sequence }) => {
          const hold = sequence.phases.find((p) => p.name === "bottom")!;
          const seconds = (hold.to - hold.from + 1) / sequence.fps;
          return { pass: seconds >= 1.5, measured: `holds ${seconds.toFixed(1)} s at the top` };
        },
      };
      const contacts: Contact[] = [
        ...(movesArm ? [{ kind: "rest" as const, anchors: SIDES.flatMap((side) => palmContact(side).anchors) }] : hands.flatMap((h) => h.contacts)),
        ...(movesLeg
          ? [
              { kind: "rest" as const, anchors: SIDES.map((side) => `kneecap_${side}`) },
              { kind: "rest" as const, anchors: SIDES.flatMap((side) => [`forefoot_${side}`, `toe_${side}`]) },
            ]
          : legs.flatMap((l) => l.contacts)),
      ];
      return {
        hints: { start: quad, end: lifted(movesLeg ? "R" : null, movesArm ? (lift === "diagonal" ? "L" : "R") : null) },
        waypoints: [down("Return"), part("R"), down("Return"), part("L")],
        loopMode: "cycle",
        goals: [
          ...fixed.flatMap((t) => t.goals),
          ...(!movesArm ? SIDES.flatMap((s) => stacked(body, s, "arm")) : []),
          ...(!movesLeg ? SIDES.flatMap((s) => stacked(body, s, "leg")) : []),
          angleWithin(body, "lumbar.flex", -1, 2, 100),
          angleWithin(body, "thoracic.flex", -2, 4, 40),
          angleWithin(body, "neck.flex", 0, 5, 60),
          within(({ frame }) => pelvisRoll(body, frame), -2, 2, 12),
          within(({ frame }) => pelvisRoll(body, frame, "thoracic"), -2, 2, 12),
          ...SIDES.flatMap((side) => [
            girdleRhythm(body, side),
            angleWithin(body, `clavicle_${side}.prot`, -6, 6, 40),
            angleWithin(body, `shoulder_${side}.twist`, -30, 30, 60),
            keepAbove(body, `kneecap_${side}`, 0.002, 80),
            keepAbove(body, `shinFront_${side}`, 0.02, 120),
            keepAbove(body, `forefoot_${side}`, 0.004, 120),
            keepAbove(body, `toe_${side}`, 0.004, 120),
            keepAbove(body, `ballIn_${side}`, 0.004, 120),
            keepAbove(body, `ballOut_${side}`, 0.004, 120),
            keepAbove(body, `palm_${side}`, 0.004, 120),
            keepAbove(body, `fingertips_${side}`, 0.004, 120),
          ]),
          ...(["lumbar", "thoracic"] as const).flatMap((seg) => [angleWithin(body, `${seg}.bend`, -3, 3, 30), angleWithin(body, `${seg}.twist`, -3, 3, 30)]),
          angleWithin(body, "neck.bend", -3, 3, 30),
          angleWithin(body, "neck.twist", -3, 3, 30),
          // The back stays a flat table: the shoulders a little above the hips, as with the hands under the shoulders.
          within(({ frame }) => trunkRise(body, frame), 0.02, 0.14, 100),
        ],
        effort: true,
        keyGoals: { start: [], end: [] },
        stiffness: { default: 0.3, root: 0.3 },
        progress: (frame) => frame.pos[body.index.ankle_R].y + frame.pos[body.index.wrist_L].y + frame.pos[body.index.wrist_R].y,
        ground: "kneecap_L",
        grips: "flat-floor",
        loads: [],
        // Grouped floor contacts drop a lifted limb automatically once its anchors rise > 3 cm above its grounded pair.
        support: { kind: "planted", contacts },
        required: fixed.flatMap((t) => t.required),
        checks: [reach, holds, holdCheck, spine, startStacked, checkNeutralNeck(config.cues.neck)],
        cameraHint: { view: "Angle", azimuthDeg: -60, elevationDeg: 22, zoom: 1.1 },
      };
    },
  });
}
