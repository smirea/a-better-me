import { Vector3 } from "three";
import { anchorPoint, SIDES, sideSign, type Body, type Frame, type PoseHints, type Side } from "../body";
import { everyFrame } from "../checks";
import {
  footContact,
  palmContact,
  type Contact,
  type FormCheck,
  type LoadAttachment,
  type RequiredContact,
  type Tempo,
} from "../exercise";
import type { PropDef, PropState } from "../equipment";
import { deg } from "../math";
import { checkFlatBack, checkNeutralNeck, plantBothToes, POSTURE_HINTS } from "../postures";
import { composeExercise, type SceneBodyPlan } from "../scene";
import {
  angleWithin,
  braceHandOnSurface,
  keepAbove,
  lockAngle,
  mirrored,
  pin,
  within,
  type Goal,
  type Surface,
} from "../solver";
import { checkControlledLowering } from "./_tempo";

/**
 * The push-up family (dossier g02, "Push-ups"): a tall plank lowered until the chest touches what is under it, and
 * pressed back up, on the toes or on the knees, the hands flat on the floor, on plates, on a medicine ball or on the
 * fists. Each variant passes what makes it different; the plank, the body line and the checks the catalog repeats
 * for every variant live here.
 */

const FOOT_X = 0.12;
const FOOT_Z = -1.12;
/** Lower fronts of the thighs hip-width apart, where a body straight from knee to shoulder puts the shoulders over the hands. */
const KNEE_X = 0.1;
const KNEE_Z = -0.69;

export const fingersOut = (side: Side, deg: number) => new Vector3(sideSign(side) * Math.sin((deg * Math.PI) / 180), 0, Math.cos((deg * Math.PI) / 180));

/** Angle between the upper arm and the torso, viewed from above. 0° is tucked along the body, 90° is a T. */
export function elbowFlareDeg(body: Body, frame: Frame, side: Side): number {
  const shoulder = frame.pos[body.index[`shoulder_${side}`]];
  const elbow = frame.pos[body.index[`elbow_${side}`]];
  const hip = frame.pos[body.index[`hip_${side}`]];
  const ax = elbow.x - shoulder.x;
  const az = elbow.z - shoulder.z;
  const tx = hip.x - shoulder.x;
  const tz = hip.z - shoulder.z;
  const arm = Math.hypot(ax, az);
  const torso = Math.hypot(tx, tz);
  if (arm < 0.06 || torso < 0.05) return 0;
  const cos = Math.min(1, Math.max(-1, (ax * tx + az * tz) / (arm * torso)));
  return (Math.acos(cos) * 180) / Math.PI;
}

/** How far the hip sits off the shoulder-to-knee line, in the side view. */
function hipOffLine(body: Body, frame: Frame): number {
  let worst = 0;
  for (const side of SIDES) {
    const shoulder = frame.pos[body.index[`shoulder_${side}`]];
    const hip = frame.pos[body.index[`hip_${side}`]];
    const knee = frame.pos[body.index[`knee_${side}`]];
    const alongY = knee.y - shoulder.y;
    const alongZ = knee.z - shoulder.z;
    const len = Math.hypot(alongY, alongZ);
    const cross = Math.abs(alongZ * (hip.y - shoulder.y) - alongY * (hip.z - shoulder.z));
    worst = Math.max(worst, cross / len);
  }
  return worst;
}

/** Where a hand bears: the goals that put it there, what it pushes with, and what QA holds to its surface. */
export interface HandPlacement {
  goals: (body: Body, side: Side) => Goal[];
  contact: (side: Side) => Contact;
  required: (side: Side) => RequiredContact[];
  /** The height of what the hand bears on, for the hand-height part of the hints. */
  height: number;
  /** Finger pose: a flat hand or a fist. */
  grip: "flat-floor" | "fist";
}

/** A palm flat on a horizontal surface at `x` either side of the midline, `z` forward, fingers turned out `outDeg`. */
export function flatHands(
  x: number,
  z: number,
  outDeg: number,
  y = 0,
  fingers = (side: Side) => fingersOut(side, outDeg),
  sink = -0.005,
): HandPlacement {
  return {
    goals: (body, side) => [
      ...braceHandOnSurface(body, side, y, new Vector3(sideSign(side) * x, y, z), fingers(side), 100, sink),
      keepAbove(body, `palmHeel_${side}`, y + (sink < 0 ? 0.001 : -0.002), 60),
      keepAbove(body, `fingertips_${side}`, y + (sink < 0 ? 0.001 : -0.002), 60),
    ],
    contact: (side) => palmContact(side),
    required: (side) => [{ label: `${side === "L" ? "Left" : "Right"} palm`, anchor: `palm_${side}`, surfaceY: y }],
    height: y,
    grip: "flat-floor",
  };
}

/** A palm on a tilted face (the top of a medicine ball), pressing along its normal. */
export function handsOnFaces(faces: Record<Side, Surface & { origin: [number, number, number] }>, fingers: (side: Side) => Vector3, contact: (side: Side) => Contact, prop: string): HandPlacement {
  return {
    goals: (body, side) => braceHandOnSurface(body, side, faces[side], new Vector3(...faces[side].origin), fingers(side), 100, -0.003),
    contact,
    required: (side) => [{ label: `${side === "L" ? "Left" : "Right"} palm on the ball`, anchor: `palm_${side}`, prop }],
    height: faces.L.origin[1],
    grip: "flat-floor",
  };
}

/**
 * A fist on its first two knuckles, the palm turned in to face the other fist and the wrist straight: the knuckles on
 * the floor at `x` either side and `z` forward, the forearm in line with the hand.
 */
export function fists(x: number, z: number): HandPlacement {
  return {
    goals: (body, side) => {
      const s = sideSign(side);
      const j = body.index[`wrist_${side}`];
      const at = new Vector3(s * x, 0.005, z);
      const facing = new Vector3();
      return [
        pin(body, `fistKnuckles_${side}`, () => at, 130),
        // Palms face each other: the palm's outward direction points across the body.
        ({ frame, push }) => {
          facing.set(-s, 0, 0).applyQuaternion(frame.rot[j]);
          push(25 * (facing.x + s));
          push(25 * facing.y);
        },
        angleWithin(body, `wrist_${side}.flex`, -8, 8, 60),
        angleWithin(body, `wrist_${side}.dev`, -8, 8, 60),
        keepAbove(body, `knuckles_${side}`, 0.005, 60),
        keepAbove(body, `palmHeel_${side}`, 0.02, 60),
      ];
    },
    contact: (side) => ({ kind: "rest", anchors: [`fistKnuckles_${side}`] }),
    required: (side) => [{ label: `${side === "L" ? "Left" : "Right"} knuckles`, anchor: `fistKnuckles_${side}`, surfaceY: 0 }],
    height: 0.04,
    grip: "fist",
  };
}

/** The tall plank's angles and the bottom's, from the shipped push-up; `lift` raises both for hands on a platform. */
function plankHints(knees: boolean, lift: number): { top: PoseHints; bottom: PoseHints } {
  const top: PoseHints = {
    ...POSTURE_HINTS.pronePlank,
    "root.y": (knees ? 0.36 : 0.44) + lift,
    "root.z": knees ? -0.24 : -0.25,
    "root.pitch": knees ? 62 : 72,
    "hip.flex": 0,
    "hip.abd": 2,
    "knee.flex": knees ? 105 : 3,
    "ankle.dorsi": knees ? -20 : 12,
    "toes.ext": knees ? 0 : 52,
    "lumbar.flex": 0,
    "thoracic.flex": 0,
    "neck.flex": 2,
    "clavicle.elev": 8,
    "clavicle.prot": 0,
    "shoulder.elev": 70,
    "shoulder.plane": 80,
    "shoulder.twist": 5,
    "elbow.flex": 5,
    "forearm.pron": 50,
    "wrist.flex": -78,
    "wrist.dev": -10,
  };
  return {
    top,
    bottom: {
      ...top,
      "root.y": (knees ? 0.14 : 0.15) + lift,
      "root.z": knees ? -0.18 : -0.15,
      "root.pitch": knees ? 85 - (lift > 0.05 ? 12 : 0) : 90 - (lift > 0.05 ? 8 : 0),
      "toes.ext": knees ? 0 : 70,
      "clavicle.prot": -12,
      "shoulder.elev": 45,
      "shoulder.plane": 10,
      "shoulder.twist": 0,
      "elbow.flex": 145,
      "wrist.flex": -45,
      "wrist.dev": -12,
    },
  };
}

/** The toes on the floor behind, hip-width apart, with the legs straight. */
function onToes(body: Body) {
  return {
    goals: [...plantBothToes(body, FOOT_X, FOOT_Z, 0, 110), ...SIDES.map((side) => lockAngle(body, `knee_${side}.flex`, 3, 25))],
    contacts: SIDES.map((side) => footContact(side)),
    required: SIDES.flatMap((side): RequiredContact[] => [
      { label: `${side === "L" ? "Left" : "Right"} forefoot`, anchor: `forefoot_${side}`, surfaceY: 0 },
      { label: `${side === "L" ? "Left" : "Right"} toes`, anchor: `toe_${side}`, surfaceY: 0 },
    ]),
  };
}

/**
 * On the lower fronts of the thighs just above the patella, hip-width apart, shins raised and feet off the floor.
 * `kneecap` sits on the shank and swings backward once the knee bends past 90°, so the thigh's lower front is what
 * actually bears on the floor.
 */
function onKnees(body: Body) {
  return {
    goals: SIDES.flatMap((side) => {
      const at = new Vector3(sideSign(side) * KNEE_X, 0.009, KNEE_Z);
      return [
        pin(body, `thighFrontLow_${side}`, () => at, 140),
        lockAngle(body, `knee_${side}.flex`, 108, 50),
        angleWithin(body, `hip_${side}.abd`, 2, 10, 30),
        angleWithin(body, `hip_${side}.rot`, -6, 6, 30),
        lockAngle(body, `ankle_${side}.dorsi`, -15, 35),
        angleWithin(body, `ankle_${side}.inv`, -5, 5, 30),
        angleWithin(body, `toes_${side}.ext`, -4, 4, 40),
        keepAbove(body, `kneecap_${side}`, 0.001, 40),
        keepAbove(body, `thighFrontMid_${side}`, -0.009, 100),
        keepAbove(body, `shin_${side}`, 0.02, 60),
        ...["toe", "heel", "ballIn", "ballOut"].map((part) => keepAbove(body, `${part}_${side}`, 0.08, 40)),
      ];
    }),
    contacts: [{ kind: "rest" as const, anchors: ["thighFrontLow_L", "thighFrontLow_R"] }],
    required: SIDES.map((side): RequiredContact => ({ label: `${side === "L" ? "Left" : "Right"} knee`, anchor: `thighFrontLow_${side}`, surfaceY: 0 })),
  };
}

export interface PushUpVariant {
  id: string;
  catalogId: string;
  name: string;
  defaultLoadKg?: number;
  hands: HandPlacement;
  knees?: boolean;
  /** The flare the catalog asks for at the bottom, as [lo, hi] degrees, the cue it quotes, and where the solve aims inside it. */
  flare: { lo: number; hi: number; aim?: [number, number]; cue: string; label?: string };
  /** What the chest touches at the bottom: the check, and the goals that put the chest there at the bottom key. */
  depth: { check: FormCheck; goals: (body: Body) => Goal[]; keepOff: (body: Body) => Goal[] };
  cues?: { blades?: string; lowering?: string; line?: string };
  props?: PropDef[];
  propState?: (body: Body, frame: Frame) => PropState[];
  loads?: LoadAttachment[];
  tempo?: Tempo;
  extraChecks?: FormCheck[];
  extraGoals?: (body: Body) => Goal[];
  bottomHints?: PoseHints;
  topHints?: PoseHints;
  cameraHint?: { view: "Front" | "Back" | "Side" | "Angle" | "Top"; azimuthDeg?: number; elevationDeg?: number; zoom?: number };
}

const elbowsStraight: FormCheck = {
  id: "elbows-straight",
  label: "Elbows finish straight",
  cue: "Finish with your elbows fully straightened.",
  evaluate: ({ angles, top }) => {
    const left = deg(angles[top]["elbow_L.flex"]);
    const right = deg(angles[top]["elbow_R.flex"]);
    return { pass: Math.max(left, right) <= 10, measured: `elbows ${left.toFixed(0)}° and ${right.toFixed(0)}° bent at the top` };
  },
};

const legsStraight: FormCheck = {
  id: "legs-straight",
  label: "Legs stay straight",
  cue: "While keeping your torso rigid and your legs straight, bend your elbows to lower your chest",
  evaluate: (context) => {
    const left = everyFrame(context, (_, a) => deg(a["knee_L.flex"]), 12, "° of left knee bend");
    const right = everyFrame(context, (_, a) => deg(a["knee_R.flex"]), 12, "° of right knee bend");
    return { pass: left.pass && right.pass, measured: `${left.measured}; ${right.measured}` };
  },
};

const hipsStraight: FormCheck = {
  id: "hips-straight",
  label: "Hips stay straight on the knees",
  cue: "Walk your hands forward while allowing your hips to straighten until you can draw a straight line from your thighs through your hips to your torso",
  evaluate: (context) => {
    const worst = everyFrame(context, (_, a) => Math.max(Math.abs(deg(a["hip_L.flex"])), Math.abs(deg(a["hip_R.flex"]))), 8, "° of hip bend");
    return worst;
  },
};

const feetUp: FormCheck = {
  id: "feet-up",
  label: "Feet stay off the floor",
  cue: "Lift your feet up off the ground by bending your knees further, and keep them off the ground throughout your set.",
  evaluate: ({ body, frames }) => {
    const lowest = Math.min(
      ...frames.flatMap((frame) => SIDES.flatMap((side) => ["toe", "toeTip", "heel"].map((part) => anchorPoint(body, frame, `${part}_${side}`).y))),
    );
    return { pass: lowest >= 0.03, measured: `the feet stay at least ${(lowest * 100).toFixed(1)} cm off the floor` };
  },
};

const straightLine = (cue: string): FormCheck => ({
  id: "straight-line",
  label: "Body stays in a straight line",
  cue,
  evaluate: (context) => everyFrame(context, (frame) => hipOffLine(context.body, frame) * 100, 5, " cm off the shoulder-knee line"),
});

const shouldersDown: FormCheck = {
  id: "shoulders-down",
  label: "Shoulders stay down",
  cue: "Without shrugging your shoulders up toward your ears, allow your shoulder blades to pull back together as you lower yourself",
  evaluate: (context) => {
    const left = everyFrame(context, (_, a) => deg(a["clavicle_L.elev"]), 16, "° of left shrug");
    const right = everyFrame(context, (_, a) => deg(a["clavicle_R.elev"]), 16, "° of right shrug");
    return { pass: left.pass && right.pass, measured: `${left.measured}; ${right.measured}` };
  },
};

const bladesTogether = (cue: string): FormCheck => ({
  id: "blades-together",
  label: "Shoulder blades retract at the bottom",
  cue,
  evaluate: ({ angles, top, bottom }) => {
    const change = (side: Side) => deg(angles[top][`clavicle_${side}.prot`] - angles[bottom][`clavicle_${side}.prot`]);
    const left = change("L");
    const right = change("R");
    return { pass: left >= 8 && right >= 8, measured: `retraction increases ${left.toFixed(0)}° and ${right.toFixed(0)}° from the top to the bottom` };
  },
});

const flareCheck = (flare: PushUpVariant["flare"]): FormCheck => ({
  id: "elbow-flare",
  label: flare.label ?? "Elbows flare as the grip asks",
  cue: flare.cue,
  evaluate: ({ body, frames, bottom }) => {
    const left = elbowFlareDeg(body, frames[bottom], "L");
    const right = elbowFlareDeg(body, frames[bottom], "R");
    const ok = (v: number) => v >= flare.lo && v <= flare.hi;
    return { pass: ok(left) && ok(right), measured: `upper arm to torso ${left.toFixed(0)}° and ${right.toFixed(0)}° at the bottom` };
  },
});

/** The chest lightly touching the floor at the bottom: chest surface 0 to 2 cm up. */
export function chestToFloor(cue = "bend your elbows to lower your chest in a controlled manner until it lightly touches the ground."): PushUpVariant["depth"] {
  return {
    check: {
      id: "chest-touches",
      label: "Chest touches the floor",
      cue,
      evaluate: ({ body, frames, bottom }) => {
        const gap = anchorPoint(body, frames[bottom], "chestFront").y;
        return { pass: gap <= 0.02 && gap >= -0.008, measured: `chest surface is ${(gap * 100).toFixed(1)} cm above the floor at the bottom` };
      },
    },
    goals: (body) => [({ frame, push }) => push(300 * (anchorPoint(body, frame, "chestFront").y - 0.006))],
    keepOff: (body) => [keepAbove(body, "chestFront", 0, 180)],
  };
}

/** The plates' and the ball's own positions are fixed: a static prop's state every frame. */
export const still = (states: PropState[]) => () => states;

/**
 * The push-up's setup, from the variant's hands, knees or toes, flare and depth. `handsDown` false leaves the hands'
 * goals, contacts and required touches out, for a variant that lifts them off mid-rep as a `Touch`.
 */
export function pushUpSetup(v: PushUpVariant, body: Body, handsDown = true): SceneBodyPlan {
  const hands = handsDown ? SIDES : [];
  const base = v.knees ? onKnees(body) : onToes(body);
  const hints = plankHints(!!v.knees, v.hands.height);
  const aim = v.flare.aim ?? [v.flare.lo, v.flare.hi];
  const lowering =
    v.cues?.lowering ??
    "There is no need to lower yourself extremely slowly, but you should actively control the entire descent, rather than dropping in an uncontrolled fashion.";
  return {
    hints: { start: { ...hints.top, ...v.topHints }, end: { ...hints.bottom, ...v.bottomHints } },
    goals: [
      ...base.goals,
      ...hands.flatMap((side) => v.hands.goals(body, side)),
      ...(v.knees
        ? [angleWithin(body, "hip_L.flex", 0, 5.5, 40), angleWithin(body, "hip_R.flex", 0, 5.5, 40)]
        : [lockAngle(body, "hip_L.flex", 0, 30), lockAngle(body, "hip_R.flex", 0, 30)]),
      lockAngle(body, "lumbar.flex", 0, 35),
      lockAngle(body, "thoracic.flex", 0, 30),
      angleWithin(body, "neck.flex", -6, 6, 40),
      angleWithin(body, "clavicle_L.elev", 0, 9, 60),
      angleWithin(body, "clavicle_R.elev", 0, 9, 60),
      ...v.depth.keepOff(body),
      // The face stays off the floor: the brow and the tip of the nose are a face-down body's lowest points.
      keepAbove(body, "nose", 0.025, 120),
      keepAbove(body, "brow", 0.025, 120),
      keepAbove(body, "elbowTip_L", 0.07 + v.hands.height, 28),
      keepAbove(body, "elbowTip_R", 0.07 + v.hands.height, 28),
      // The wrist and elbow joints ride above what the hand rests on, as in the shipped push-up: lower, the drawn palm
      // folds down through the floor under a bent-back wrist.
      ({ frame, push }) => {
        for (const side of SIDES) {
          const elbow = frame.pos[body.index[`elbow_${side}`]];
          const wrist = frame.pos[body.index[`wrist_${side}`]];
          const low = Math.min(elbow.y - 0.046, wrist.y - 0.036) - v.hands.height;
          push(48 * Math.min(0, low - 0.004));
        }
      },
      ...(v.extraGoals?.(body) ?? []),
      mirrored(body, 40),
    ],
    effort: true,
    keyGoals: {
      start: [
        lockAngle(body, "elbow_L.flex", 5, 60),
        lockAngle(body, "elbow_R.flex", 5, 60),
        angleWithin(body, "clavicle_L.prot", -2, 15, 40),
        angleWithin(body, "clavicle_R.prot", -2, 15, 40),
      ],
      end: [
        ...SIDES.map((side) => within(({ frame }) => elbowFlareDeg(body, frame, side), aim[0], aim[1], 2)),
        angleWithin(body, "clavicle_L.prot", -28, -10, 40),
        angleWithin(body, "clavicle_R.prot", -28, -10, 40),
        ...v.depth.goals(body),
      ],
    },
    stiffness: { default: 0.3, root: 0.3 },
    progress: (frame) => -anchorPoint(body, frame, "chestFront").y,
    ground: v.knees ? "thighFrontLow_L" : "forefoot_L",
    grips: v.hands.grip,
    props: v.props,
    propState: v.propState && ((frame: Frame) => v.propState!(body, frame)),
    // Added load sits across the upper back unless the variant says where.
    loads: v.loads ?? [{ anchor: "upperBack", share: 1, grip: "rest" }],
    support: { kind: "planted", contacts: [...hands.map((side) => v.hands.contact(side)), ...base.contacts] },
    tempo: v.tempo,
    required: [...hands.flatMap((side) => v.hands.required(side)), ...base.required],
    checks: [
      elbowsStraight,
      checkControlledLowering(lowering, "toStart"),
      v.depth.check,
      flareCheck(v.flare),
      ...(v.knees ? [hipsStraight, feetUp] : [legsStraight]),
      straightLine(
        v.cues?.line ??
          "you should still be able to draw a straight line from your thighs through your torso at the bottom of the rep.",
      ),
      shouldersDown,
      bladesTogether(
        v.cues?.blades ??
          "allow your shoulder blades to pull back together as you lower yourself, which will result in you having a “proud chest posture” by the time you contact the ground",
      ),
      checkNeutralNeck(
        "Keep your neck near a neutral position, as you would normally do when standing upright, which should direct your gaze to the ground slightly out in front of you.",
      ),
      checkFlatBack(
        "Contracting your abs and glutes will help you keep your back in a mostly flat position with your hips held up (but not excessively hiked up)",
        8,
      ),
      ...(v.extraChecks ?? []),
    ],
    // Three-quarter, a little above: the body line and the depth, and the elbows' flare the side view hid.
    cameraHint: v.cameraHint ?? { view: "Angle", azimuthDeg: -60, elevationDeg: 22, zoom: 1.1 },
  };
}

/** The push-up, from the variant's hands, knees or toes, flare and depth. */
export function pushUp(v: PushUpVariant) {
  return composeExercise({
    id: v.id,
    catalogId: v.catalogId,
    name: v.name,
    defaultLoadKg: v.defaultLoadKg ?? 0,
    loadUnit: "total",
    setup: (body) => pushUpSetup(v, body),
  });
}

/** The standard flare cue and the tucked one, as the catalog words them. */
export const FLARE = {
  moderate: {
    lo: 45,
    hi: 75,
    aim: [50, 70] as [number, number],
    label: "Elbows flare moderately",
    cue: "This commonly results in the upper arms forming approximately 45-75-degree angles with the torso (when viewed from above) at the bottom of the push-up.",
  },
  tucked: {
    lo: 10,
    hi: 40,
    aim: [20, 35] as [number, number],
    label: "Elbows stay tucked",
    cue: "Rather than excessively flaring your elbows out away from your sides, keep your elbows reasonably tucked by your sides to a degree that feels comfortable and natural to you as you descend.",
  },
  wide: {
    lo: 60,
    hi: 90,
    aim: [62, 80] as [number, number],
    label: "Elbows flare wide",
    cue: "This commonly results in the upper arms forming at least 60-degree angles with the torso (when viewed from above) at the bottom of a wide grip push-up.",
  },
};
