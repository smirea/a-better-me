import { Quaternion, Vector3 } from "three";
import { anchorPoint, SIDES, sideSign, type Body, type Frame, type PoseHints, type Side } from "../body";
import { everyFrame } from "../checks";
import { footContact, palmContact, TOES_ONLY, type Contact, type FormCheck, type RequiredContact } from "../exercise";
import { deg, type Vec3 } from "../math";
import { stabilityBallProp } from "../machines";
import { canonicalProp, plateGlbId } from "../machines/existing-equipment-props";
import { machineSpec } from "../machines/core";
import { composeExercise } from "../scene";
import { angleWithin, braceHandOnSurface, keepAbove, palmFlatOn, restOnBall, restOnPlane, within, type Goal } from "../solver";
import type { PropDef, PropState } from "../equipment";
import { mirroredAbout, unwound } from "./_g01-lying";

const UP = new Vector3(0, 1, 0);
const FLOOR = new Vector3();

/** "approximately hip-width apart": each foot this far off the midline. */
export const FOOT_X = 0.1;
/** The stability ball's radius and where it sits, centred on the midline ahead of the body. */
export const BALL_R = machineSpec("prop-stability-ball").params.radius as number;

export type PlankArms = "forearm" | "longLever" | "tall" | "ball";

/** Shoulder-width: the elbows or hands under the shoulder joints. */
export const ARM_X = 0.19;
/** Long lever: the elbows this far ahead of the shoulders, "under your eyes". */
export const LONG_LEVER_AHEAD = 0.17;

/** Holds a value read off the pose inside a range. */
export const holdWithin = (read: (frame: Frame) => number, lo: number, hi: number, weight: number): Goal => within(({ frame }) => read(frame), lo, hi, weight);

/**
 * How far the hip joints sit above (+) or below the line from the shoulders to the ankles, in metres, in the side view.
 * The ankles' height is the lower one's, so a leg lifted off the floor doesn't raise the line.
 */
export function hipOffLine(body: Body, frame: Frame) {
  const mid = (name: string) => frame.pos[body.index[`${name}_L`]].clone().add(frame.pos[body.index[`${name}_R`]]).multiplyScalar(0.5);
  const shoulder = mid("shoulder");
  const hip = mid("hip");
  const ankle = mid("ankle");
  ankle.y = Math.min(frame.pos[body.index.ankle_L].y, frame.pos[body.index.ankle_R].y);
  const dy = ankle.y - shoulder.y;
  const dz = ankle.z - shoulder.z;
  const t = ((hip.z - shoulder.z) * dz + (hip.y - shoulder.y) * dy) / (dz * dz + dy * dy);
  return hip.y - (shoulder.y + t * dy);
}

/** How far ahead (+Z) of its shoulder joint an elbow (or the palm) sits, in metres. */
export const aheadOfShoulder = (body: Body, frame: Frame, side: Side, part: "elbow" | "wrist" | "palm") =>
  (part === "palm" ? anchorPoint(body, frame, `palm_${side}`) : frame.pos[body.index[`${part}_${side}`]]).z - frame.pos[body.index[`shoulder_${side}`]].z;

/** A foot on its toes with the heel up, wherever along the floor it lands, `x` off the midline. */
export function toesDown(body: Body, side: Side, x = sideSign(side) * FOOT_X, weight = 80) {
  return {
    goals: [
      ...["forefoot", "toe", "toeTip"].map((p) => restOnPlane(body, `${p}_${side}`, FLOOR, UP, weight, 0.002)),
      ...["heel", "ballIn", "ballOut", "heelBack"].map((p) => keepAbove(body, `${p}_${side}`, 0.01, weight)),
      holdWithin((frame) => frame.pos[body.index[`ankle_${side}`]].x, x - 0.015, x + 0.015, 200),
      angleWithin(body, `ankle_${side}.inv`, -4, 4, 40),
    ],
    contact: footContact(side, { points: TOES_ONLY }),
    required: (["forefoot", "toe"] as const).map((p) => ({ label: `${side === "L" ? "Left" : "Right"} ${p}`, anchor: `${p}_${side}`, surfaceY: 0 })),
  };
}

/** A point in the pelvis's frame, from the pelvis joint. */
/** The palm's anchors all lie down its middle, so it could roll onto an edge with them on the floor: face it down. */
const palmDown = (body: Body, side: Side) =>
  holdWithin((frame) => new Vector3(-sideSign(side), 0, 0).applyQuaternion(frame.rot[body.index[`wrist_${side}`]]).y, -1, -0.985, 200);

/** What one arm rests on: a forearm on the floor or the ball, or a straight arm on its palm. */
export function armDown(body: Body, side: Side, arms: PlankArms, ball: Vector3, elbowsFree = false) {
  const s = sideSign(side);
  const label = side === "L" ? "Left" : "Right";
  if (arms === "tall") {
    const at = new Vector3(s * ARM_X, 0, 0);
    return {
      goals: [
        // The spread fingers' skin reaches some 1 cm under the palm's midline, so the palm rests that much proud.
        ...braceHandOnSurface(body, side, 0, at, new Vector3(s * 0.18, 0, 0.984), 200, -0.009),
        ...["fingertips", "knuckles", "palmHeel"].map((a) => keepAbove(body, `${a}_${side}`, 0.004, 120)),
        palmDown(body, side),
        // The wrist, not the palm's centre 7 cm on, just ahead of the shoulder: a flat hand on a plumb forearm needs 90°
        // of wrist extension and this wrist stops at 85°, so the shoulders sit a few centimetres back over the heels
        // of the hands and the forearms lean back with them. A shoulder over the wrist tips the fingers into the floor.
        // At 4.5 cm the forearm leans back only 5° and the wrist still sits on its 85° stop; 5.5 cm takes it off.
        holdWithin((frame) => aheadOfShoulder(body, frame, side, "wrist"), 0.055, 0.06, 300),
        // Held that proud while a leg lifts too, so the hand never leaves the floor.
        holdWithin((frame) => anchorPoint(body, frame, `palm_${side}`).y, 0.006, 0.0105, 300),
        angleWithin(body, `elbow_${side}.flex`, 0, 5, 60),
      ],
      contacts: [palmContact(side)],
      required: [{ label: `${label} palm`, anchor: `palm_${side}`, surfaceY: 0 }] as RequiredContact[],
    };
  }
  if (arms === "ball") {
    const c: Vec3 = [ball.x, ball.y, ball.z];
    return {
      goals: [
        restOnBall(body, `forearmProx_${side}`, ball, BALL_R, 200, 0.008),
        holdWithin((frame) => anchorPoint(body, frame, `forearmProx_${side}`).x, s * ARM_X - 0.02, s * ARM_X + 0.02, 300),
        ...(elbowsFree ? [] : [holdWithin((frame) => aheadOfShoulder(body, frame, side, "elbow"), -0.02, 0.02, 300)]),
        ...[`forearmFront_${side}`, `forearmBack_${side}`, `palm_${side}`, `fistKnuckles_${side}`, `handBack_${side}`].map((a) =>
          holdWithin((frame) => anchorPoint(body, frame, a).distanceTo(ball) - BALL_R, -0.004, 1, 120),
        ),
        // The forearm lies along the ball: a straight forearm resting near its elbow end on a ball this size lifts
        // its wrist end several centimetres off the curve, and no further.
        holdWithin((frame) => anchorPoint(body, frame, `wristCuff_${side}`).distanceTo(ball) - BALL_R, 0, 0.07, 120),
      ],
      contacts: [{ kind: "rest", anchors: [`forearmProx_${side}`], curve: { center: c, radius: BALL_R } } as Contact],
      required: [] as RequiredContact[],
    };
  }
  const ahead = arms === "longLever" ? LONG_LEVER_AHEAD : 0;
  return {
    goals: [
      restOnPlane(body, `forearmProx_${side}`, FLOOR, UP, 200, 0.004),
      // The forearm carries the arm here; the hand only lies flat, 7 mm proud of the floor so the spread fingers' skin,
      // which reaches about 1 cm under the palm's midline, stays out of it.
      ...palmFlatOn(body, side, 0, new Vector3(arms === "longLever" ? -s * 0.03 : -s * 0.15, 0, 1), 120, -0.007),
      palmDown(body, side),
      ...["fingertips", "knuckles", "palmHeel"].map((a) => keepAbove(body, `${a}_${side}`, 0.005, 120)),
      keepAbove(body, `forearmFront_${side}`, -0.006, 60),
      keepAbove(body, `forearmBack_${side}`, -0.006, 60),
      holdWithin((frame) => frame.pos[body.index[`elbow_${side}`]].x, s * ARM_X - 0.02, s * ARM_X + 0.02, 300),
      ...(elbowsFree ? [] : [holdWithin((frame) => aheadOfShoulder(body, frame, side, "elbow"), ahead - 0.02, ahead + 0.02, 300)]),
    ],
    contacts: [{ kind: "rest", anchors: [`forearmProx_${side}`] } as Contact, palmContact(side)],
    required: [
      { label: `${label} forearm`, anchor: `forearmProx_${side}`, surfaceY: 0 },
      { label: `${label} palm`, anchor: `palm_${side}`, surfaceY: 0 },
    ] as RequiredContact[],
  };
}

/** The plank's pose hints, the elbows (or palms) under the shoulders at z = 0 and the body running back toward -Z. */
export function plankHints(arms: PlankArms): PoseHints {
  const base: PoseHints = {
    "root.x": 0,
    "hip.flex": 0,
    "hip.abd": 2,
    "hip.rot": 0,
    "knee.flex": 2,
    "ankle.dorsi": 10,
    "toes.ext": 55,
    "lumbar.flex": 2,
    "thoracic.flex": 2,
    "neck.flex": -2,
    "clavicle.prot": 8,
    "clavicle.elev": 4,
    "shoulder.plane": 90,
    "shoulder.twist": 0,
  };
  if (arms === "tall")
    return { ...base, "root.y": 0.5, "root.z": -0.59, "root.pitch": 68, "shoulder.elev": 74, "shoulder.plane": 90, "elbow.flex": 2, "forearm.pron": 80, "wrist.flex": -84, "wrist.dev": 0 };
  if (arms === "ball")
    return { ...base, "root.y": 0.62, "root.z": -0.4, "root.pitch": 52, "shoulder.elev": 85, "elbow.flex": 90, "forearm.pron": 10 };
  if (arms === "longLever")
    return { ...base, "root.y": 0.28, "root.z": -0.62, "root.pitch": 79, "shoulder.elev": 110, "elbow.flex": 75, "forearm.pron": 80, "wrist.flex": -10 };
  return { ...base, "root.y": 0.3, "root.z": -0.45, "root.pitch": 78, "shoulder.elev": 80, "elbow.flex": 88, "forearm.pron": 80, "wrist.flex": -10 };
}

/**
 * A front plank: the forearms (or palms, or the forearms on a ball) under the shoulders and the toes on the floor, the
 * body straight. Spread its parts into the plan; `feet` and `hands` leave the feet or the hands out, for a rep that
 * lifts them in turn and lists them as touches from `feetParts` and `armParts`.
 */
export function plank(
  body: Body,
  arms: PlankArms,
  options: { feet?: boolean; hands?: boolean; footX?: number; legsFree?: boolean; elbowsFree?: boolean } = {},
) {
  const { feet = true, hands = true, footX = FOOT_X, legsFree = false, elbowsFree = false } = options;
  const ball = new Vector3(0, BALL_R, 0);
  const allArms = SIDES.map((side) => armDown(body, side, arms, ball, elbowsFree));
  const allFeet = SIDES.map((side) => toesDown(body, side, sideSign(side) * footX));
  const armParts = hands ? allArms : [];
  const feetParts = feet ? allFeet : [];
  const goals: Goal[] = [
    ...armParts.flatMap((part) => part.goals),
    ...feetParts.flatMap((part) => part.goals),
    // The arms are where the body stands on the floor: at z = 0, so the hold has somewhere to stand.
    ...(hands
      ? [
          holdWithin(
            (frame) =>
              arms === "tall"
                ? anchorPoint(body, frame, "palm_L").z + anchorPoint(body, frame, "palm_R").z
                : frame.pos[body.index.elbow_L].z + frame.pos[body.index.elbow_R].z,
            -0.01,
            0.01,
            300,
          ),
        ]
      : []),
    ...SIDES.flatMap((side) => [
      ...(legsFree ? [] : [angleWithin(body, `hip_${side}.flex`, -4, 4, 60)]),
      angleWithin(body, `knee_${side}.flex`, 0, 6, 60),
      angleWithin(body, `hip_${side}.rot`, -6, 6, 30),
      // "Do not allow your chest to sag down, which would result in your shoulder blades being pinched back together."
      angleWithin(body, `clavicle_${side}.prot`, 2, 18, 40),
      angleWithin(body, `clavicle_${side}.elev`, 0, 7, 60),
    ]),
    angleWithin(body, "lumbar.flex", 0, 6, 60),
    angleWithin(body, "thoracic.flex", 0, 8, 40),
    angleWithin(body, "neck.flex", -10, 8, 40),
    ...["lumbar", "thoracic"].flatMap((level) => [angleWithin(body, `${level}.twist`, -3, 3, 40), angleWithin(body, `${level}.bend`, -3, 3, 40)]),
    angleWithin(body, "neck.twist", -3, 3, 40),
    angleWithin(body, "neck.bend", -3, 3, 40),
    ...(hands
      ? [
          holdWithin((frame) => frame.pos[body.index.elbow_L].x + frame.pos[body.index.elbow_R].x, -0.01, 0.01, 200),
          holdWithin((frame) => frame.pos[body.index.elbow_L].z - frame.pos[body.index.elbow_R].z, -0.01, 0.01, 200),
          holdWithin((frame) => frame.pos[body.index.wrist_L].x + frame.pos[body.index.wrist_R].x, -0.01, 0.01, 200),
          holdWithin((frame) => frame.pos[body.index.wrist_L].z - frame.pos[body.index.wrist_R].z, -0.01, 0.01, 200),
          holdWithin((frame) => frame.pos[body.index.elbow_L].y - frame.pos[body.index.elbow_R].y, -0.01, 0.01, 200),
          holdWithin((frame) => frame.pos[body.index.wrist_L].y - frame.pos[body.index.wrist_R].y, -0.01, 0.01, 200),
        ]
      : []),
    ...(feet
      ? [
          holdWithin((frame) => frame.pos[body.index.ankle_L].x + frame.pos[body.index.ankle_R].x, -0.01, 0.01, 200),
          holdWithin((frame) => frame.pos[body.index.ankle_L].y - frame.pos[body.index.ankle_R].y, -0.01, 0.01, 200),
          holdWithin((frame) => frame.pos[body.index.ankle_L].z - frame.pos[body.index.ankle_R].z, -0.01, 0.01, 200),
          ...mirroredAbout(body, "pelvis", ["ankle"]),
        ]
      : []),
    holdWithin((frame) => hipOffLine(body, frame), -0.02, 0.02, 300),
    ...unwound(body),
    // Hips and shoulders square to the floor and level: the body faces straight down its own line.
    ...(["hip", "shoulder"] as const).flatMap((joint) => [
      holdWithin((frame) => frame.pos[body.index[`${joint}_L`]].y - frame.pos[body.index[`${joint}_R`]].y, -0.008, 0.008, 200),
      holdWithin((frame) => frame.pos[body.index[`${joint}_L`]].z - frame.pos[body.index[`${joint}_R`]].z, -0.008, 0.008, 200),
      holdWithin((frame) => frame.pos[body.index[`${joint}_L`]].x + frame.pos[body.index[`${joint}_R`]].x, -0.008, 0.008, 200),
    ]),
  ];
  const contacts: Contact[] = [...armParts.flatMap((part) => part.contacts), ...feetParts.map((part) => part.contact)];
  const required: RequiredContact[] = [...armParts.flatMap((part) => part.required), ...feetParts.flatMap((part) => part.required)];
  return { goals, contacts, required, ball, armParts: allArms, feetParts: allFeet, hints: plankHints(arms) };
}

/** Feet hip-width (or the `lo` to `hi` the instructions give) on their toes. */
export const checkFeetWidth = (body: Body, cue: string, lo = 0.15, hi = 0.3): FormCheck => ({
  id: "feet-width",
  label: "Feet hip-width on the toes",
  cue,
  evaluate: ({ frames, top }) => {
    const apart = Math.abs(frames[top].pos[body.index.ankle_L].x - frames[top].pos[body.index.ankle_R].x);
    return { pass: apart >= lo && apart <= hi, measured: `ankles ${(apart * 100).toFixed(0)} cm apart` };
  },
});

/** What any plank asks of the line, the lower back, the shoulder blades and the neck. */
export const trunkChecks = (body: Body, cues: { line: string; sag: string; chest: string; neck: string }, lineLabel: string): FormCheck[] => [
  {
    id: "straight-line",
    label: lineLabel,
    cue: cues.line,
    evaluate: (context) => everyFrame(context, (frame) => Math.abs(hipOffLine(body, frame)) * 100, 4, " cm off the shoulder-ankle line"),
  },
  {
    id: "no-sag",
    label: "Lower back flat, not arched",
    cue: cues.sag,
    evaluate: (context) => everyFrame(context, (_, a) => -deg(a["lumbar.flex"]), 3, "° of lower-back arch"),
  },
  {
    id: "blades-apart",
    label: "Chest held up, shoulder blades not pinched",
    cue: cues.chest,
    evaluate: (context) => everyFrame(context, (_, a) => -Math.min(...SIDES.map((s) => deg(a[`clavicle_${s}.prot`]))), 0, "° of shoulder blade retraction"),
  },
  {
    id: "neutral-neck",
    label: "Neck near neutral",
    cue: cues.neck,
    evaluate: (context) => everyFrame(context, (_, a) => Math.abs(deg(a["neck.flex"])), 15, "° of neck bend"),
  },
];

export const plankChecks = (body: Body, arms: PlankArms, cues: { line: string; sag: string; chest: string; neck: string; arms: string }): FormCheck[] => [
  ...trunkChecks(body, cues, "Straight line from the legs through the hips to the torso"),
  {
    id: "arms-placed",
    label: arms === "longLever" ? "Elbows forward, under the eyes" : arms === "tall" ? "Hands under the shoulders" : "Elbows under the shoulders",
    cue: cues.arms,
    evaluate: ({ frames, top }) => {
      const ahead = SIDES.map((side) => aheadOfShoulder(body, frames[top], side, arms === "tall" ? "wrist" : "elbow") * 100);
      const [lo, hi] = arms === "longLever" ? [12, 22] : arms === "tall" ? [-6, 6] : [-5, 5];
      return {
        pass: ahead.every((v) => v >= lo && v <= hi),
        measured: `${arms === "tall" ? "wrists" : "elbows"} ${ahead.map((v) => v.toFixed(1)).join(" and ")} cm ahead of the shoulders`,
      };
    },
  },
];

/** A 20 kg plate lying flat across the shoulder blades, square to the back. */
export function plateOnBack(body: Body, kg: number) {
  const glb = plateGlbId(kg);
  const t = machineSpec(glb).params.thickness as number;
  const prop: PropDef = canonicalProp("plate", glb);
  const a = new Vector3();
  const b = new Vector3();
  const low = new Vector3();
  const across = new Vector3();
  const out = new Vector3();
  const quat = new Quaternion();
  const state = (frame: Frame): PropState => {
    anchorPoint(body, frame, "blade_L", a);
    anchorPoint(body, frame, "blade_R", b);
    anchorPoint(body, frame, "lowBack", low);
    across.subVectors(a, b).normalize();
    const mid = a.clone().add(b).multiplyScalar(0.5);
    // The back's face between the blades and the lower back, the plate's disc axis (its local X) square to it.
    const down = low.clone().sub(mid).normalize();
    out.crossVectors(across, down).normalize();
    if (out.y < 0) out.negate();
    const centre = mid.clone().addScaledVector(down, 0.1).addScaledVector(out, t / 2 + 0.004);
    quat.setFromUnitVectors(new Vector3(1, 0, 0), out);
    return { pos: centre.toArray() as Vec3, quat: [quat.x, quat.y, quat.z, quat.w] };
  };
  return { prop, state, thickness: t };
}

export interface StaticPlankOptions {
  id: string;
  catalogId: string;
  name: string;
  arms: PlankArms;
  /** A plate of this many kilograms on the back. */
  plateKg?: number;
  cues: { line: string; sag: string; chest: string; neck: string; arms: string; feet: string; hold: string };
}

export function staticPlank(options: StaticPlankOptions) {
  const { arms, plateKg, cues } = options;
  return composeExercise({
    id: options.id,
    catalogId: options.catalogId,
    name: options.name,
    defaultLoadKg: plateKg ?? 0,
    loadUnit: "total",
    setup(body) {
      const p = plank(body, arms);
      const plate = plateKg ? plateOnBack(body, plateKg) : null;
      const ball = arms === "ball" ? stabilityBallProp("ball") : null;
      const props = [...(plate ? [plate.prop] : []), ...(ball ? [ball] : [])];
      const ballState: PropState = { pos: [p.ball.x, p.ball.y, p.ball.z], quat: [0, 0, 0, 1] };
      return {
        hints: { start: p.hints, end: p.hints },
        isometric: true,
        goals: p.goals,
        steady: [(frame: Frame) => frame.pos[0].y, (frame: Frame) => frame.pos[0].z],
        keyGoals: { start: [], end: [] },
        stiffness: { default: 0.3, root: 0.3 },
        progress: (frame: Frame) => frame.pos[0].y,
        ground: "toe_L",
        props,
        propState: (frame: Frame) => [...(plate ? [plate.state(frame)] : []), ...(ball ? [ballState] : [])],
        contacts: {
          ...(plate ? { "plate.": { chest: 0.03, girdle: 0.03, abdomen: 0.02 } } : {}),
          ...(ball ? { "ball.": { forearm_L: 0.02, forearm_R: 0.02, upperarm_L: 0.01, upperarm_R: 0.01 } } : {}),
        } as Record<string, Record<string, number>>,
        loads: plate ? [{ anchor: "upperBack", share: 1, grip: "rest" as const }] : [],
        grips: arms === "ball" ? ("fist" as const) : ("flat-floor" as const),
        support: { kind: "planted" as const, contacts: p.contacts },
        required: p.required,
        phaseLabels: ["Hold", "Hold", "Hold", "Hold"] as [string, string, string, string],
        checks: [...plankChecks(body, arms, cues), checkFeetWidth(body, cues.feet)],
        cameraHint: { view: "Angle" as const, azimuthDeg: -62, elevationDeg: 18, zoom: 1.1 },
      };
    },
  });
}

/** The cues every front plank in the catalog shares, quoted from the forearm plank's instructions. */
export const PLANK_CUES = {
  line: "In this position, you should be able to draw a straight line from your legs through your hips to your torso.",
  sag: "Doing so keeps your hips up (but not excessively hiked) rather than letting them sag, which would result in an exaggerated arch in your lower back.",
  chest: "Do not allow your chest to sag down, which would result in your shoulder blades being pinched back together.",
  neck: "Keep your neck near a neutral position like you would normally do when standing upright.",
  arms: "",
  feet: "Straighten one knee to move your foot behind you and position the bottom of its toes onto the ground before doing the same with your other leg.",
  hold: "Statically hold the position you adopted after performing steps 1 and 2 until you have completed your set.",
};
