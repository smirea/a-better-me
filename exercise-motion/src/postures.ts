import { Vector3, type Matrix4 } from "three";
import { anchorPoint, SIDES, sideSign, type Body, type Frame, type Side } from "./body";
import { everyFrame, within } from "./checks";
import type { PadSurface } from "./equipment";
import { pointOnPad } from "./equipment";
import type { PerHandGrip } from "./contracts";
import type { Brace, Contact, FormCheck, RequiredContact } from "./exercise";
import { graspWorld, holdGrasp } from "./grasp";
import type { Vec3 } from "./math";
import { deg } from "./math";
import {
  angleWithin,
  braceHandOnSurface,
  footFlatOn,
  keepAbove,
  palmFlatOn,
  restOnBall,
  pin,
  plantFoot,
  plantFootFlat,
  plantToe,
  palmFacing,
  restOnPlane,
  touch,
  within as withinGoal,
  type Goal,
} from "./solver";
import type { PoseHints } from "./body";

/**
 * FK-verified starting hint poses for the 1.78 m body (`shank=0.438, ankleH=0.0735 => knee-to-sole=0.512 m`,
 * `pelvisBottom` sits ~0.085 m below hip joint so horizontal-thigh seated height with flat feet is `seatY ≈ 0.42–0.44 m`).
 */
export const POSTURE_HINTS: Record<string, PoseHints> = {
  standing: {
    "root.y": 0.947,
    "root.z": 0,
    "root.pitch": 0,
    "hip.flex": 2,
    "hip.abd": 4,
    "hip.rot": 6,
    "knee.flex": 3,
    "ankle.dorsi": 1,
  },
  seated: {
    "root.y": 0.505,
    "root.z": 0,
    "root.pitch": 0,
    "hip.flex": 88,
    "hip.abd": 10,
    "hip.rot": 6,
    "knee.flex": 88,
    "ankle.dorsi": 0,
  },
  seatedLeanBack: {
    "root.y": 0.5,
    "root.z": -0.02,
    "root.pitch": -12,
    "hip.flex": 76,
    "hip.abd": 10,
    "hip.rot": 6,
    "knee.flex": 88,
    "ankle.dorsi": 0,
  },
  incline45: {
    "root.y": 0.51,
    "root.z": -0.02,
    "root.pitch": -45,
    "hip.flex": 52,
    "hip.abd": 14,
    "hip.rot": 6,
    "knee.flex": 92,
    "ankle.dorsi": 2,
  },
  incline30: {
    "root.y": 0.51,
    "root.z": -0.02,
    "root.pitch": -60,
    "hip.flex": 36,
    "hip.abd": 14,
    "hip.rot": 6,
    "knee.flex": 92,
    "ankle.dorsi": 2,
  },
  supineFlat: {
    "root.y": 0.545,
    "root.z": 0,
    "root.pitch": -80,
    "lumbar.flex": -10,
    "thoracic.flex": -6,
    "neck.flex": 8,
    "hip.flex": -4,
    "hip.abd": 16,
    "hip.rot": 6,
    "knee.flex": 88,
    "ankle.dorsi": 2,
  },
  supineFloor: {
    "root.y": 0.115,
    "root.z": 0,
    "root.pitch": -88,
    "hip.flex": 55,
    "hip.abd": 10,
    "knee.flex": 95,
    "ankle.dorsi": 10,
  },
  pronePlank: {
    "root.y": 0.36,
    "root.z": 0,
    "root.pitch": 82,
    "hip.flex": 4,
    "hip.abd": 5,
    "knee.flex": 4,
    "ankle.dorsi": 15,
    "toes.ext": 60,
  },
  kneeling: {
    "root.y": 0.5,
    "root.z": 0,
    "root.pitch": 0,
    "hip.flex": 2,
    "hip.abd": 6,
    "knee.flex": 92,
    "ankle.dorsi": -35,
  },
  hanging: {
    "root.y": 1.22,
    "root.z": 0,
    "root.pitch": 0,
    "hip.flex": 6,
    "hip.abd": 4,
    "knee.flex": 25,
    "shoulder.elev": 172,
    "shoulder.plane": 20,
    "elbow.flex": 4,
  },
};

/**
 * Where a joint rests when the exercise leaves it alone, and how firmly a lifter keeps it there, in the units of
 * least effort per radian off neutral (`neutralPosture`, `src/effort.ts`). Neutral is 0° except the collarbone's
 * elevation, which only costs above what scapulohumeral rhythm raises it with the arm (`clavicleRhythm`); the spine's
 * only counts on a two-sided lift. Wrists have none: every hand either grips a handle, whose grasp sets its wrist
 * (`holdGrasp`), or rests on a surface, and a straight-wrist preference on top turned hands 26° across a squat bar
 * and pulled them 2 cm off row handles. Without these, a joint nothing
 * drives sits wherever the solve leaves it: shoulders shrugged to the edge of the cost-free band, a head rolled 20°
 * in a symmetric curl. A cue or a contact that asks for more moves them;
 * these only say which way an undecided joint falls.
 */
export const NEUTRAL_POSTURE: Record<string, number> = {
  "clavicle.elev": 6,
  "neck.flex": 1,
  "neck.bend": 2,
  "neck.twist": 1,
  "lumbar.bend": 1.5,
  "lumbar.twist": 1.5,
  "thoracic.bend": 1.5,
  "thoracic.twist": 1.5,
};
/**
 * How far apart, in degrees, a joint sits at the rep's two ends, both as an angle and off neutral, before it counts as
 * one the exercise works, which then keeps no neutral: a shrug raises the collarbone 35° from bottom to top, while a
 * pulldown's moves 27° but only as its arm's rhythm says, and a symmetric curl's head rolls 15° it shouldn't.
 */
export const NEUTRAL_WORKED = 20;
/** How firmly a two-sided lift keeps its left and right alike, per radian between them. */
export const NEUTRAL_SYMMETRY = 1;

/** Common resting collider penetration allowances for benches, seats, and pads. */
export const PAD_RESTING: Record<string, number> = {
  pelvis: 0.042,
  abdomen: 0.03,
  chest: 0.04,
  girdle: 0.04,
  neck: 0.02,
  head: 0.025,
  thigh_L: 0.045,
  thigh_R: 0.045,
  thighShaft_L: 0.045,
  thighShaft_R: 0.045,
  upperarm_L: 0.025,
  upperarm_R: 0.025,
  forearm_L: 0.025,
  forearm_R: 0.025,
  shank_L: 0.032,
  shank_R: 0.032,
};

/** Bilateral planted feet at `±stanceX` and `heelZ` on a horizontal surface `y` with `toeOutRad` outward angle. */
export function plantBothFeet(
  body: Body,
  stanceX: number,
  heelZ: number,
  toeOutRad = 0.2,
  surfaceY = 0,
  weight = 40,
): Goal[] {
  const out: Goal[] = [];
  for (const side of SIDES) {
    const s = sideSign(side);
    out.push(...plantFoot(body, side, new Vector3(s * stanceX, surfaceY, heelZ), toeOutRad, weight));
  }
  return out;
}

/** Pins sacrum, upperBack, and optionally occiput onto a tilted `PadSurface` (incline/decline/seated backrest). */
export function restBackOnPad(
  body: Body,
  back: PadSurface,
  options: {
    sacrumAlong?: number | null;
    upperBackAlong?: number;
    occiputAlong?: number | null;
    sink?: number;
    weight?: number;
  } = {},
): Goal[] {
  const {
    sacrumAlong = 0.08,
    upperBackAlong = 0.44,
    occiputAlong = 0.72,
    sink = 0.008,
    weight = 38,
  } = options;
  const origin = new Vector3(...back.origin);
  const normal = new Vector3(...back.normal);
  const goals: Goal[] = [
    restOnPlane(body, "upperBack", origin, normal, weight, sink),
    pin(body, "upperBack", () => pointOnPad(back, upperBackAlong, sink), weight * 0.4, "x"),
  ];
  if (sacrumAlong === null) {
    goals.push(restOnPlane(body, "sacrum", origin, normal, weight * 0.75, sink));
  } else {
    const sacrumPt = pointOnPad(back, sacrumAlong, sink);
    goals.push(pin(body, "sacrum", () => sacrumPt, weight));
  }
  if (occiputAlong !== null) {
    goals.push(
      restOnPlane(body, "occiput", origin, normal, weight * 0.6, sink),
      pin(body, "occiput", () => pointOnPad(back, occiputAlong, sink), weight * 0.3, "x"),
    );
  }
  return goals;
}

/** Plants the lifter's pelvis cleanly on a horizontal seat pad at `seatY`, centered at `(0, seatY, seatZ)`. */
export function sitOnSeat(
  body: Body,
  seatY: number,
  seatZ = 0,
  sink = 0.01,
  weight = 40,
): Goal[] {
  const target = new Vector3(0, seatY - sink, seatZ);
  return [pin(body, "pelvisBottom", () => target, weight)];
}


/**
 * Plants both feet flat on a tilted footplate (leg press, hack squat), heels `along` metres up the plate from its
 * origin and `stanceX` either side of the midline, toes turned out by `toeOutRad`.
 */
export function plantBothFeetOnPlate(
  body: Body,
  plate: PadSurface,
  stanceX: number,
  along: number,
  toeOutRad = 0.2,
  weight = 40,
  carry?: (frame: Frame, q: Float64Array) => Matrix4,
): Goal[] {
  return SIDES.flatMap((side) =>
    plantFootFlat(body, side, plate, pointOnPad(plate, along, 0, sideSign(side) * stanceX), toeOutRad, weight, 0, carry),
  );
}

/** Both hands braced flat `halfWidth` either side of `center` on a floor or pad, fingers along `fingers`. */
export function braceBothHands(
  body: Body,
  surface: PadSurface | number,
  center: Vector3,
  halfWidth: number,
  fingers: Vector3,
  weight = 40,
): Goal[] {
  return SIDES.flatMap((side) =>
    braceHandOnSurface(body, side, surface, center.clone().add(new Vector3(sideSign(side) * halfWidth, 0, 0)), fingers, weight),
  );
}

/** Plants both forefeet (toes/balls) with heels raised (for push-ups, planks, mountain climbers). */
export function plantBothToes(
  body: Body,
  stanceX: number,
  ballZ: number,
  surfaceY = 0,
  weight = 40,
): Goal[] {
  const out: Goal[] = [];
  for (const side of SIDES) {
    out.push(...plantToe(body, side, new Vector3(sideSign(side) * stanceX, surfaceY, ballZ), 0, weight));
  }
  return out;
}

/** A body-on-body contact: the goals that keep it touching and the brace that lets it carry load. */
export interface BodyBrace {
  goals: Goal[];
  brace: Brace;
  /** The finger pose for a hand laid flat on the body: put it in the plan's `grips` for that hand. */
  grip?: "open";
}

/**
 * One part of the body on another: `anchor` pressed on the skin anchor `on`. Spread `goals` into the plan's goals and
 * put `brace` in `support.braces`. `hold` is for a hand gripping (a wrist, the other hand), which can pull too.
 */
export function bodyBrace(
  body: Body,
  anchor: string,
  on: string,
  options: {
    kind?: "rest" | "hold";
    press?: number;
    weight?: number;
    slide?: boolean;
    at?: Vector3;
    /** For a palm: which way the fingers point, in the frame of the joint `on` rides. */
    fingers?: Vector3;
  } = {},
): BodyBrace {
  const { kind = "rest", fingers, ...touching } = options;
  const palm = /^palm_([LR])$/.exec(anchor)?.[1] as Side | undefined;
  // The palm anchor sits on the flat-hand contact plane, a little proud of the relaxed palm's skin.
  const goals = [touch(body, anchor, on, { press: palm ? 0 : undefined, ...touching })];
  if (!palm) return { goals, brace: { anchor, on, kind } };
  goals.push(palmFacing(body, palm, on, (touching.weight ?? 40) / 4, fingers));
  return { goals, brace: { anchor, on, kind }, grip: kind === "rest" ? "open" : undefined };
}

const other = (side: Side): Side => (side === "L" ? "R" : "L");

/** The back of the upper arm just above the elbow against the inside of the thigh: a concentration curl. */
export const elbowOnThigh = (body: Body, side: Side, thigh: Side = side, weight = 40) =>
  bodyBrace(body, `upperArmBackLow_${side}`, `thighInnerLow_${thigh}`, { weight });

/** A palm on the iliac crest: the hand on the hip. */
export const handOnHip = (body: Body, side: Side, weight = 30) =>
  bodyBrace(body, `palm_${side}`, `iliac_${side}`, { weight, fingers: new Vector3(0, -0.4, 1) });

/** A palm on the front of the thigh above the knee, fingers down the thigh: a hand steadying itself on a knee. */
export const handOnThigh = (body: Body, side: Side, thigh: Side = side, weight = 30) =>
  bodyBrace(body, `palm_${side}`, `thighFrontLow_${thigh}`, { weight, fingers: new Vector3(0, -1, 0) });

/** A palm on the top of the opposite shoulder. */
export const handOnShoulder = (body: Body, side: Side, weight = 30) =>
  bodyBrace(body, `palm_${side}`, `shoulderTop_${other(side)}`, { weight, fingers: new Vector3(0, 0, -1) });

/** A palm on the back of the head, a little to its own side so both hands fit there. */
export const handBehindHead = (body: Body, side: Side, weight = 30) =>
  bodyBrace(body, `palm_${side}`, "headBack", {
    weight,
    at: new Vector3(sideSign(side) * 0.035, 0, 0),
    fingers: new Vector3(-sideSign(side), 0.3, 0),
  });

/** Arms crossed on the chest: each palm on the opposite pectoral. */
export const armsCrossed = (body: Body, weight = 30): BodyBrace[] =>
  SIDES.map((side) =>
    bodyBrace(body, `palm_${side}`, `pec_${other(side)}`, { weight, fingers: new Vector3(-sideSign(side), 0.6, 0) }),
  );

/** A hand gripping the working arm to steady it, at one of that arm's skin anchors (`upperArmFront_R`, `forearmBack_R`). */
export const supportArm = (body: Body, side: Side, on: string, weight = 30) =>
  bodyBrace(body, `palm_${side}`, on, { kind: "hold", weight });

/** Hands clasped: `side`'s palm over the back of the other hand. */
export const clasp = (body: Body, side: Side, weight = 30) =>
  bodyBrace(body, `palm_${side}`, `handBack_${other(side)}`, { kind: "hold", weight, fingers: new Vector3(0, -1, 0) });

/**
 * A starting posture with what it implies: hint angles to start the solve from, the goals that put its contacts on
 * their surfaces, the contacts the load analysis stands it on, and the required contacts QA checks. Spread each into
 * the plan (`hints`, `goals`, `support.contacts`, `required`, `support.braces`) and add the exercise's own goals.
 */
export interface Posture {
  hints: PoseHints;
  goals: Goal[];
  contacts: Contact[];
  required: RequiredContact[];
  braces: Brace[];
  /** Finger poses for hands the posture lays on the floor; put it in the plan's `grips`. */
  grips: PerHandGrip;
}

const UP = new Vector3(0, 1, 0);
const FLOOR = new Vector3();

/** Anchors resting on the floor wherever the body lands: on it, carrying, and checked. */
function floorRest(body: Body, anchors: string[], weight = 40, sink = 0.004) {
  return {
    goals: anchors.map((anchor) => restOnPlane(body, anchor, FLOOR, UP, weight, sink)),
    contact: { kind: "rest" as const, anchors },
    required: anchors.map((anchor) => ({ label: anchor, anchor, surfaceY: 0 })),
  };
}

/** Anchors kept off the floor (arms by the sides of a lying body, a hovering knee). */
const offFloor = (body: Body, anchors: string[], height = 0, weight = 35) =>
  anchors.map((anchor) => keepAbove(body, anchor, height, weight));

const posture = (
  hints: PoseHints,
  parts: ReturnType<typeof floorRest>[],
  goals: Goal[] = [],
  braces: BodyBrace[] = [],
  grips: PerHandGrip = { L: "relaxed", R: "relaxed" },
): Posture => ({
  hints,
  goals: [...parts.flatMap((part) => part.goals), ...goals, ...braces.flatMap((brace) => brace.goals)],
  contacts: parts.map((part) => part.contact),
  required: parts.flatMap((part) => part.required),
  braces: braces.map((brace) => brace.brace),
  grips,
});

const FLAT: PerHandGrip = { L: "flat-floor", R: "flat-floor" };
/** A hand flat on the floor: the palm's three contact points, the palm facing down, the fingers along `fingers`. */
const handOnFloor = (body: Body, side: Side, fingers?: Vector3) => ({
  ...floorRest(body, ["palmHeel", "palm", "knuckles"].map((p) => `${p}_${side}`), 0),
  goals: palmFlatOn(body, side, 0, fingers, 30),
});

const both = (name: string) => SIDES.map((side) => `${name}_${side}`);
/** Both feet pointed back resting on their laces: the skin over the metatarsals and the tops of the toes down. */
const LACES = (body: Body) => floorRest(body, [...both("forefootTop"), ...both("toesTop")], 25);
const ARMS_OFF = ["knuckles", "fingertips", "elbowTip", "palmHeel"].flatMap(both);
/** Arms resting along a lying body, palms down: the back of the arm (or its front, face down) and the hand on the floor. */
const armsDown = (body: Body, face: "up" | "down") =>
  SIDES.flatMap((side) => [floorRest(body, [`${face === "up" ? "upperArmBack" : "upperArmFront"}_${side}`], 25), handOnFloor(body, side)]);
/**
 * Keeps arms lying on the floor by the sides rather than spread out to a T, which the floor alone would allow, with
 * the skin near the shoulder and round the elbow on the floor rather than sunk into it.
 */
const armsBySides = (body: Body, face: "up" | "down") => [
  ...SIDES.map((side) => angleWithin(body, `shoulder_${side}.elev`, 5, 25, 25)),
  ...offFloor(body, face === "up" ? [...both("upperArmBackHigh"), ...both("forearmProx")] : both("forearmFront"), -0.006, 60),
];
/** Keeps the knees (or the thighs of a kneeling body) apart: effort alone lets the legs fall together. */
const legsApart = (body: Body, min = 3, max = 12) => SIDES.map((side) => angleWithin(body, `hip_${side}.abd`, min, max, 25));
/** Keeps a lying spine flat: neither arched off the floor nor twisted. */
const spineFlat = (body: Body, range = 8) =>
  ["lumbar", "thoracic"].flatMap((level) => ["flex", "twist", "bend"].map((dof) => angleWithin(body, `${level}.${dof}`, -range, range, 25)));
/** On all fours: hands under the shoulders, knees under the hips, the back level. */
const fourPoint = (body: Body) => [
  ...SIDES.map((side) => angleWithin(body, `shoulder_${side}.elev`, 80, 100, 30)),
  ...SIDES.map((side) => angleWithin(body, `elbow_${side}.flex`, 0, 10, 30)),
  ...SIDES.map((side) => angleWithin(body, `hip_${side}.flex`, 80, 100, 30)),
  ...SIDES.map((side) => angleWithin(body, `knee_${side}.flex`, 80, 100, 30)),
  ...spineFlat(body, 12),
];
/** Holds the line from the pelvis to the base of the neck between `lo` and `hi` degrees off vertical, positive leaning forward. */
function trunkLean(body: Body, lo: number, hi: number, weight = 25): Goal {
  const pelvis = body.index.pelvis;
  const neck = body.index.neck;
  return withinGoal(
    ({ frame }) => {
      const a = frame.pos[pelvis];
      const b = frame.pos[neck];
      return Math.atan2(b.z - a.z, b.y - a.y);
    },
    (lo * Math.PI) / 180,
    (hi * Math.PI) / 180,
    weight,
  );
}
/** Holds the head in line with the trunk, which effort alone lets hang to the end of its range. */
const neckNeutral = (body: Body, min = -15, max = 10) => angleWithin(body, "neck.flex", min, max, 25);

/** On the back on the floor, head toward -Z: shoulder blades, buttocks and the back of the skull down, legs long or knees bent with the feet flat. */
export function lyingOnBack(body: Body, knees: "straight" | "bent" = "straight"): Posture {
  const bent = knees === "bent";
  return posture(
    {
      "root.y": 0.08,
      "root.pitch": -90,
      "hip.flex": bent ? 50 : 0,
      "hip.abd": 10,
      "knee.flex": bent ? 95 : 0,
      "ankle.dorsi": bent ? 8 : -25,
      "shoulder.elev": 12,
      "shoulder.plane": 0,
      "elbow.flex": 10,
      "forearm.pron": 85,
    },
    [
      floorRest(body, ["blade_L", "blade_R", "glute_L", "glute_R", "skullBack"]),
      ...armsDown(body, "up"),
      ...(bent ? SIDES.map((side) => floorRest(body, ["heel", "ballIn", "ballOut"].map((p) => `${p}_${side}`))) : [floorRest(body, both("heelBack"), 30)]),
    ],
    [...offFloor(body, bent ? [] : both("calf")), ...armsBySides(body, "up"), ...(bent ? legsApart(body) : []), ...spineFlat(body)],
    [],
    FLAT,
  );
}

/** Face down on the floor, head toward +Z: chest, belly, thighs and the tops of the feet down, the head held just off it. */
export function lyingOnFront(body: Body): Posture {
  return posture(
    {
      "root.y": 0.12,
      "root.pitch": 90,
      "neck.flex": -10,
      "hip.flex": 0,
      "hip.abd": 10,
      "knee.flex": 10,
      "ankle.dorsi": -45,
      "shoulder.elev": 12,
      "elbow.flex": 5,
      "forearm.pron": -85,
    },
    [floorRest(body, ["pec_L", "pec_R", "bellyLow"]), floorRest(body, both("thighFrontMid"), 30), floorRest(body, both("toesTop"), 25), ...armsDown(body, "down")],
    [
      ...offFloor(body, [...both("kneecap"), ...both("forefootTop"), "bellyFront"]),
      ...offFloor(body, ["brow", "nose"], 0.015),
      neckNeutral(body, -20, 5),
      ...SIDES.map((side) => angleWithin(body, `knee_${side}.flex`, 5, 25, 25)),
      ...armsBySides(body, "down"),
    ],
    [],
    FLAT,
  );
}

/** Sitting on the floor with the legs straight out in front (a long sit): on the sitting bones and the heels, hands on the thighs. */
export function longSit(body: Body): Posture {
  return posture(
    { "root.y": 0.075, "root.pitch": -8, "hip.flex": 78, "hip.abd": 5, "knee.flex": 0, "ankle.dorsi": -15, "lumbar.flex": 10, "thoracic.flex": 5, "shoulder.elev": 35, "elbow.flex": 15 },
    [floorRest(body, ["seat"]), floorRest(body, both("heelBack"), 30)],
    [...offFloor(body, [...both("calf"), ...both("thighBackMid")]), ...SIDES.map((side) => angleWithin(body, `hip_${side}.flex`, 68, 82, 30))],
    SIDES.map((side) => handOnThigh(body, side)),
  );
}

/** Sitting cross-legged on the floor: on the lower buttocks, the pelvis tipped back a little, knees out, each foot on its outside edge under the other shin, hands on the knees. */
export function crossLegged(body: Body): Posture {
  return posture(
    {
      "root.y": 0.075,
      "hip.flex": 60,
      "hip.abd": 40,
      "hip.rot": 40,
      "knee.flex": 135,
      "ankle.dorsi": 0,
      "shoulder.elev": 30,
      "elbow.flex": 20,
    },
    [floorRest(body, both("gluteLow")), floorRest(body, [...both("footOuter"), ...both("heelOuter")], 25)],
    [
      ...offFloor(body, [...both("kneeOuter"), "seat"]),
      ...SIDES.map((side) => angleWithin(body, `hip_${side}.abd`, 30, 50, 25)),
      ...SIDES.map((side) => angleWithin(body, `hip_${side}.flex`, 50, 75, 25)),
      trunkLean(body, -5, 15),
      angleWithin(body, "lumbar.flex", -5, 20, 25),
      ...SIDES.map((side) => angleWithin(body, `knee_${side}.flex`, 105, 125, 25)),
    ],
    SIDES.map((side) => handOnThigh(body, side)),
  );
}

/** Balanced on the lower buttocks with the trunk leaned back and the legs raised (a V-sit; `knees` bent for a boat hold). */
export function vSit(body: Body, knees: "straight" | "bent" = "bent"): Posture {
  const bent = knees === "bent";
  return posture(
    {
      "root.y": 0.09,
      "root.pitch": -40,
      "hip.flex": bent ? 88 : 92,
      "hip.abd": 8,
      "knee.flex": bent ? 80 : 0,
      "ankle.dorsi": -20,
      "shoulder.elev": 60,
      "shoulder.plane": 55,
    },
    [floorRest(body, both("gluteLow"), 80)],
    [
      ...offFloor(body, [...both("heel"), ...both("toe"), "beltBack", "seat", ...ARMS_OFF]),
      ...SIDES.map((side) => angleWithin(body, `hip_${side}.flex`, 75, 95, 30)),
      ...SIDES.map((side) => angleWithin(body, `knee_${side}.flex`, bent ? 70 : 0, bent ? 90 : 10, 30)),
      ...SIDES.map((side) => angleWithin(body, `shoulder_${side}.elev`, 50, 80, 25)),
      ...SIDES.map((side) => angleWithin(body, `shoulder_${side}.plane`, 25, 50, 25)),
      ...SIDES.map((side) => angleWithin(body, `elbow_${side}.flex`, 0, 20, 25)),
      ...legsApart(body, 6, 15),
      trunkLean(body, -50, -30),
      angleWithin(body, "lumbar.flex", 0, 25, 25),
      neckNeutral(body),
    ],
  );
}

/** Kneeling upright (tall kneeling): kneecaps and shins down, the feet on their laces, hips over the knees. */
export function tallKneel(body: Body): Posture {
  return posture(
    { ...POSTURE_HINTS.kneeling, "root.y": 0.52, "hip.abd": 3, "ankle.dorsi": -45, "shoulder.elev": 16, "shoulder.plane": 0, "elbow.flex": 10 },
    [floorRest(body, both("kneecap")), LACES(body)],
    [...offFloor(body, both("shin")), ...SIDES.map((side) => angleWithin(body, `hip_${side}.flex`, -5, 10, 20)), ...legsApart(body), neckNeutral(body)],
  );
}

/** Half-kneeling: `front` foot flat with the shin upright, the other knee down with its toes tucked. */
export function halfKneel(body: Body, front: Side): Posture {
  const back: Side = front === "L" ? "R" : "L";
  return posture(
    {
      "root.y": 0.53,
      [`hip_${front}.flex`]: 90,
      [`knee_${front}.flex`]: 90,
      [`ankle_${front}.dorsi`]: 0,
      [`hip_${back}.flex`]: -5,
      [`knee_${back}.flex`]: 105,
      [`ankle_${back}.dorsi`]: 15,
      [`toes_${back}.ext`]: 60,
      "hip.abd": 6,
      "shoulder.elev": 16,
      "shoulder.plane": 0,
      "elbow.flex": 10,
    },
    [
      floorRest(body, ["heel", "ballIn", "ballOut"].map((p) => `${p}_${front}`)),
      floorRest(body, [`kneecap_${back}`]),
      floorRest(body, [`forefoot_${back}`, `toe_${back}`], 30),
    ],
    [
      angleWithin(body, `knee_${front}.flex`, 80, 100, 20),
      angleWithin(body, `hip_${back}.flex`, -15, 10, 20),
      ...offFloor(body, [`shin_${back}`]),
      ...legsApart(body, 2, 12),
      neckNeutral(body),
    ],
  );
}

/** On hands and knees (quadruped): hands under the shoulders, knees under the hips, the feet on their laces. */
export function quadruped(body: Body): Posture {
  return posture(
    {
      "root.y": 0.5,
      "root.pitch": 90,
      "hip.flex": 90,
      "hip.abd": 4,
      "knee.flex": 90,
      "ankle.dorsi": -40,
      "shoulder.elev": 90,
      "shoulder.plane": 90,
      "elbow.flex": 0,
      "neck.flex": 0,
    },
    [...SIDES.map((side) => handOnFloor(body, side, new Vector3(0, 0, 1))), floorRest(body, both("kneecap")), LACES(body)],
    [...offFloor(body, both("shin")), ...legsApart(body), ...fourPoint(body), neckNeutral(body)],
    [],
    FLAT,
  );
}

/** A bear hold: quadruped with the knees hovering `hover` metres off the floor, on the hands and the toes. */
export function bear(body: Body, hover = 0.06): Posture {
  return posture(
    {
      "root.y": 0.55,
      "root.pitch": 90,
      "hip.flex": 90,
      "hip.abd": 4,
      "knee.flex": 90,
      "ankle.dorsi": 25,
      "toes.ext": 60,
      "shoulder.elev": 90,
      "shoulder.plane": 90,
      "elbow.flex": 0,
      "neck.flex": 0,
    },
    [
      ...SIDES.map((side) => handOnFloor(body, side, new Vector3(0, 0, 1))),
      ...SIDES.map((side) => floorRest(body, [`forefoot_${side}`, `toe_${side}`, `toeTip_${side}`])),
    ],
    [...offFloor(body, both("kneecap"), hover, 40), ...offFloor(body, ["heel", "ballIn", "ballOut"].flatMap(both)), ...fourPoint(body), neckNeutral(body)],
    [],
    FLAT,
  );
}

/**
 * A side plank on the `down` side, on the forearm with the palm flat or on the hand, body straight, the outside edge of the bottom
 * foot down and the top foot a little ahead on its inside edge (a staggered stance), the top hand on the hip.
 */
export function sidePlank(body: Body, down: Side, on: "forearm" | "hand"): Posture {
  const up: Side = down === "L" ? "R" : "L";
  const s = sideSign(down);
  const forearm = on === "forearm";
  return posture(
    {
      "root.y": forearm ? 0.3 : 0.55,
      "root.roll": -s * (forearm ? 75 : 62),
      [`shoulder_${down}.elev`]: forearm ? 75 : 62,
      [`shoulder_${down}.plane`]: forearm ? 10 : 0,
      [`elbow_${down}.flex`]: forearm ? 90 : 0,
      [`forearm_${down}.pron`]: forearm ? 80 : 0,
      [`shoulder_${up}.elev`]: 20,
      [`elbow_${up}.flex`]: 90,
      "hip.flex": 0,
      [`hip_${up}.flex`]: 15,
      "knee.flex": 0,
      [`ankle_${down}.dorsi`]: 5,
    },
    [
      ...(forearm ? [floorRest(body, [`forearmProx_${down}`], 60)] : []),
      handOnFloor(body, down, new Vector3(0, 0, 1)),
      floorRest(body, [`footOuter_${down}`, `heelOuter_${down}`], 60),
      floorRest(body, [`heel_${up}`, `ballIn_${up}`], 30),
    ],
    [
      angleWithin(body, `hip_${down}.flex`, -5, 10, 30),
      angleWithin(body, `hip_${up}.flex`, 10, 25, 30),
      ...SIDES.map((side) => angleWithin(body, `knee_${side}.flex`, 0, 10, 30)),
      angleWithin(body, "lumbar.bend", -8, 8, 20),
      angleWithin(body, `hip_${up}.abd`, 0, 10, 30),
      ...(forearm ? offFloor(body, [`forearmFront_${down}`, `forearmBack_${down}`], -0.006, 60) : []),
      angleWithin(body, "neck.bend", -5, 5, 30),
      neckNeutral(body),
    ],
    [handOnHip(body, up)],
    { L: "open", R: "open", [down]: "flat-floor" },
  );
}

/**
 * Hanging from a bar at `barY` with the hands `halfWidth` either side of the midline: the grasps, the goals that keep
 * the hands on it, and the hint. Use with `support: { kind: "hanging" }`.
 */
export function hangFromBar(body: Body, barY: number, halfWidth = 0.25, grip: "hang" | "false" | "hook" = "hang") {
  const grasps = SIDES.map((side) =>
    graspWorld(side, {
      pos: [sideSign(side) * halfWidth, barY, 0],
      axis: [1, 0, 0],
      palmNormal: [0, 0, 1],
      radius: 0.016,
      length: 0.3,
      grip,
    }),
  );
  return {
    grasps,
    hints: { ...POSTURE_HINTS.hanging, "root.y": barY - 1.27 } as PoseHints,
    goals: grasps.flatMap((grasp) => holdGrasp(body, grasp, undefined, { style: "overhand" })),
  };
}

/**
 * The back against a wall whose face is the plane z = `wallZ` (facing +Z): shoulder blades, buttocks and the back of
 * the head on it. `part` is the wall's equipment part id, which the required contacts are checked against.
 */
export function backAgainstWall(body: Body, wallZ: number, options: { head?: boolean; part?: string } = {}) {
  const { head = true, part } = options;
  const origin = new Vector3(0, 0, wallZ);
  const normal = new Vector3(0, 0, 1);
  const anchors = ["blade_L", "blade_R", "glute_L", "glute_R", ...(head ? ["skullBack"] : [])];
  return {
    goals: anchors.map((anchor) => restOnPlane(body, anchor, origin, normal, 40, 0.004)),
    contact: { kind: "rest" as const, anchors, normal: [0, 0, 1] as Vec3 },
    required: part ? anchors.map((anchor) => ({ label: anchor, anchor, part })) : [],
  };
}

/** Lying back on a flat bench with the head off its end: the shoulders near the end, the neck held neutral. */
export function lieOnBenchHeadOff(body: Body, back: PadSurface, endAlong: number, weight = 38): Goal[] {
  return [
    ...restBackOnPad(body, back, { occiputAlong: null, upperBackAlong: endAlong - 0.1, weight }),
    angleWithin(body, "neck.flex", -10, 10, 20),
  ];
}

/** Sitting on a stability ball of `radius` centred at `center`: the sitting bones on its top, the feet flat in front, knees apart. */
export function sitOnBall(body: Body, center: Vector3, radius: number) {
  const c: Vec3 = [center.x, center.y, center.z];
  return {
    hints: { ...POSTURE_HINTS.seated, "root.y": center.y + radius + 0.07, "root.z": center.z } as PoseHints,
    goals: [
      restOnBall(body, "seat", center, radius),
      pin(body, "seat", () => center, 20, "xz"),
      ...SIDES.flatMap((side) => footFlatOn(body, side, 0)),
      ...legsApart(body, 8, 20),
    ],
    contacts: [
      { kind: "rest" as const, anchors: ["seat", "glute_L", "glute_R"], curve: { center: c, radius } },
      ...SIDES.map((side) => ({ kind: "rest" as const, anchors: ["heel", "ballIn", "ballOut", "toe"].map((p) => `${p}_${side}`) })),
    ],
  };
}

/** Reusable form checks quoting catalog cues. */

export function checkFlatBack(cue: string, maxChangeDeg = 10): FormCheck {
  return {
    id: "flat-back",
    label: "Spine stays neutral",
    cue,
    evaluate: (context) =>
      everyFrame(
        context,
        (_, a) =>
          deg(
            Math.abs(a["lumbar.flex"] - context.angles[context.top]["lumbar.flex"]) +
              Math.abs(a["thoracic.flex"] - context.angles[context.top]["thoracic.flex"]),
          ),
        maxChangeDeg,
        "° of spinal flexion change",
      ),
  };
}

export function checkNeutralNeck(cue: string, maxDeg = 18): FormCheck {
  return {
    id: "neutral-neck",
    label: "Neck stays near neutral",
    cue,
    evaluate: (context) =>
      everyFrame(context, (_, a) => Math.abs(deg(a["neck.flex"])), maxDeg, "° from neutral"),
  };
}

export function checkJointRange(
  id: string,
  label: string,
  cue: string,
  angleKey: string,
  minDeltaDeg: number,
): FormCheck {
  return {
    id,
    label,
    cue,
    evaluate: ({ angles }) => {
      let lo = Infinity;
      let hi = -Infinity;
      for (const a of angles) {
        const d = deg(a[angleKey]);
        if (d < lo) lo = d;
        if (d > hi) hi = d;
      }
      const span = hi - lo;
      return {
        pass: span >= minDeltaDeg,
        measured: `${angleKey} moves ${span.toFixed(0)}° (${lo.toFixed(0)}° to ${hi.toFixed(0)}°)`,
      };
    },
  };
}

export function checkJointWithinAt(
  id: string,
  label: string,
  cue: string,
  angleKey: string,
  /** `start` is frame 0; `peak` is the end of the first movement phase, whichever of lockout or stretch that is. */
  phase: "start" | "peak",
  loDeg: number,
  hiDeg: number,
): FormCheck {
  const isStart = phase === "start";
  return {
    id,
    label,
    cue,
    evaluate: ({ angles, top, bottom }) => {
      const val = deg(angles[isStart ? top : bottom][angleKey]);
      return {
        pass: within(val, loDeg, hiDeg),
        measured: `${angleKey} is ${val.toFixed(0)}° at ${phase} (target ${loDeg}°–${hiDeg}°)`,
      };
    },
  };
}

export function checkAnchorTravel(
  id: string,
  label: string,
  cue: string,
  anchor: string,
  axis: "x" | "y" | "z",
  minTravelM: number,
): FormCheck {
  return {
    id,
    label,
    cue,
    evaluate: ({ body, frames }) => {
      let lo = Infinity;
      let hi = -Infinity;
      for (const f of frames) {
        const v = anchorPoint(body, f, anchor)[axis];
        if (v < lo) lo = v;
        if (v > hi) hi = v;
      }
      const span = hi - lo;
      return {
        pass: span >= minTravelM,
        measured: `${anchor} moves ${(span * 100).toFixed(1)} cm along ${axis.toUpperCase()}`,
      };
    },
  };
}

export function checkFeetPlanted(cue: string, sides: Side[] = SIDES, surfaceY = 0): FormCheck {
  return {
    id: "feet-planted",
    label: "Feet stay planted",
    cue,
    evaluate: (context) =>
      everyFrame(
        context,
        (frame: Frame) =>
          Math.max(
            ...sides.flatMap((side) => [
              Math.abs(anchorPoint(context.body, frame, `heel_${side}`).y - surfaceY),
              Math.abs(anchorPoint(context.body, frame, `ballIn_${side}`).y - surfaceY),
            ]),
          ) * 1000,
        12,
        " mm off surface",
      ),
  };
}
