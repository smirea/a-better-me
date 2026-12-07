import { Euler, Quaternion, Vector3 } from "three";
import * as skinFit from "./body-fit";
import { CONTACTS } from "./body-contact";
import type { FittedCapsule } from "./body-fit";
import type { HandGrip, PerHandGrip } from "./contracts";
import { clamp, deg, quatFromRotVec, rad, rotVecFromQuat, type Vec3 } from "./math";

export type Side = "L" | "R";
export const SIDES: Side[] = ["L", "R"];
/** +1 on the figure's left, which is +X: the figure stands on the floor (Y up) and faces +Z. */
export const sideSign = (side: Side) => (side === "L" ? 1 : -1);
export const otherSide = (side: Side): Side => (side === "L" ? "R" : "L");

type JointKind = "root" | "ball" | "hinge" | "universal";

interface DofDef {
  name: string;
  axis: Vec3;
  /** Multiplies the anatomical angle, so a positive value always means the named motion on both sides. */
  sign: number;
  limit: [number, number];
}

export interface Joint {
  name: string;
  index: number;
  parent: number;
  offset: Vector3;
  kind: JointKind;
  dofs: DofDef[];
  dofStart: number;
  side: Side | null;
}

export interface MassSegment {
  name: string;
  joint: number;
  com: Vector3;
  mass: number;
}

export interface Collider {
  id: string;
  joint: number;
  a: Vector3;
  b: Vector3;
  ra: number;
  rb: number;
  /** False for a collision-only stand-in, such as the part of the thigh that can reach the belly. */
  visible: boolean;
  /** Another collider whose equipment contact allowances this one shares: the toes press into a footplate as the foot does. */
  contactAs?: string;
  /** The part of the drawn body it stands for, with its side: `thigh_L`, `chest`. The mesh checks name the same parts. */
  region: string;
  /**
   * How far in from its surface the skin it bounds lies, on the median. Equipment is held to the skin, not the bound:
   * the solver and the capsule checks add this to what a surface gives.
   */
  slack: number;
  /**
   * What it is kept out of, when not both the body and the equipment. The deltoid is kept off the hand and the head
   * only: it bounds the shoulder's cap, which presses into a back pad as the upper back does, and the upper arm's
   * capsule keeps the arm out of the equipment. Fingers closed round a handle collide with nothing: their capsules bound
   * the curl and so the handle inside it, and a calibration made on an open hand doesn't fit a fist. The palm of a hand
   * that holds a handle is kept off the body only: its capsules reach round to where the handle lies in the fingers.
   */
  collides?: "body" | "nothing";
}

/** Points on the skin round one joint, in its frame: the lowest of them is the lowest skin that joint carries. */
export interface Probe {
  joint: number;
  region: string;
  /** True for the fingers', which follow the hand's grip. */
  fingers?: boolean;
  points: Vector3[];
}

export interface Anchor {
  joint: number;
  local: Vector3;
  /** The skin's outward normal at the anchor, in the joint's frame, for anchors measured on the lifter's skin. */
  normal?: Vector3;
}

export interface Body {
  height: number;
  mass: number;
  joints: Joint[];
  index: Record<string, number>;
  dofCount: number;
  segments: MassSegment[];
  colliders: Collider[];
  colliderIndex: Record<string, number>;
  /** The skin's outermost points round each joint, which keep the drawn body off the floor. */
  probes: Probe[];
  anchors: Record<string, Anchor>;
  lengths: {
    thigh: number;
    shank: number;
    upperArm: number;
    forearm: number;
    ankleHeight: number;
    hipHeight: number;
  };
}

export interface Frame {
  pos: Vector3[];
  rot: Quaternion[];
}

const X: Vec3 = [1, 0, 0];
const Y: Vec3 = [0, 1, 0];
const Z: Vec3 = [0, 0, 1];
const limit = (lo: number, hi: number): [number, number] => [rad(lo), rad(hi)];

/**
 * Anatomical ranges of motion in degrees for the ball joints, read through `angles`. Hinge and universal joints
 * carry theirs on the degree of freedom. Shoulder elevation is limited per plane by `shoulderElevationLimit`.
 */
export const BALL_LIMITS: Record<string, [number, number]> = {
  "hip.flex": [-20, 125],
  "hip.abd": [-25, 45],
  "hip.rot": [-35, 45],
  "lumbar.flex": [-25, 50],
  "lumbar.bend": [-25, 25],
  "lumbar.twist": [-10, 10],
  "thoracic.flex": [-20, 35],
  "thoracic.bend": [-25, 25],
  "thoracic.twist": [-35, 35],
  "neck.flex": [-60, 50],
  "neck.bend": [-40, 40],
  "neck.twist": [-75, 75],
  "shoulder.twist": [-100, 100],
};

const ELEVATION_BY_PLANE: [number, number][] = [
  [-180, 30],
  [-135, 45],
  // McKenzie et al. 2022 measured 89° (SD 9) of maximal shoulder extension in resistance-trained lifters, with the
  // shoulder girdle free; the clavicle carries part of that here, so the glenohumeral share stays a little under it.
  [-90, 80],
  [-45, 115],
  [0, 180],
  [90, 180],
  [135, 140],
  [180, 30],
];

/** The farthest the upper arm lifts away from hanging, by direction: 0 is out to the side, 90 straight ahead, -90 straight behind. */
export function shoulderElevationLimit(planeDegrees: number) {
  for (let i = 1; i < ELEVATION_BY_PLANE.length; i++) {
    const [p0, e0] = ELEVATION_BY_PLANE[i - 1];
    const [p1, e1] = ELEVATION_BY_PLANE[i];
    if (planeDegrees <= p1) return e0 + ((e1 - e0) * (planeDegrees - p0)) / (p1 - p0);
  }
  return 30;
}

/** How far the sole sits under the ankle joint, measured on MakeHuman's foot. */
const SOLE = 0.0735;
/** Toe anchors in the ankle's frame on the left foot, on the sole: the toe pads, the big toe's tip, the second toe. */
const TOE_ANCHORS: Record<string, Vec3> = {
  toe: [-0.012, -0.071, 0.185],
  toeTip: [-0.02, -0.068, 0.212],
  secondToe: [-0.018, -0.071, 0.195],
};
/** The palm's contact plane, out from the wrist joint along the palm normal, measured on MakeHuman's hand. */
export const PALM_PLANE = 0.029;
/** The bar radius the grip anchors are placed for: a 29 mm bar. */
export const GRIP_RADIUS = 0.0145;
/** The way a kettlebell handle runs through a racked hand, in the wrist's frame: from the heel of the hand to the web of the thumb. */
export const RACK_SHAFT: Vec3 = [0, -Math.SQRT1_2, Math.SQRT1_2];

/** Which part of the drawn body each rig joint's skin belongs to, as the mesh checks name them. Limbs add their side. */
const REGION_OF_JOINT: Record<string, string> = {
  pelvis: "pelvis",
  lumbar: "abdomen",
  thoracic: "chest",
  neck: "head",
  clavicle: "girdle",
  shoulder: "upperarm",
  elbow: "forearm",
  forearm: "forearm",
  wrist: "hand",
  hip: "thigh",
  knee: "shank",
  ankle: "foot",
  toes: "foot",
};

export function skinRegion(jointName: string) {
  const side = /_([LR])$/.exec(jointName)?.[1];
  const base = REGION_OF_JOINT[side ? jointName.slice(0, -2) : jointName];
  if (!base) throw new Error(`No skin region for joint ${jointName}`);
  return side ? `${base}_${side}` : base;
}

/**
 * How far each part's flesh gives against something rigid, in metres: glutes and thighs most, a skull hardly at all.
 * The solver keeps the body to these and the mesh checks (`skin-collision.ts`) measure against them, so a pose the
 * solver accepts is one the checks pass.
 */
export const FLESH_GIVE: Record<string, number> = {
  pelvis: 0.02,
  abdomen: 0.015,
  chest: 0.015,
  girdle: 0.015,
  head: 0.004,
  upperarm: 0.012,
  forearm: 0.008,
  hand: 0.006,
  thigh: 0.015,
  shank: 0.008,
  foot: 0.008,
};

export const fleshGive = (region: string) => FLESH_GIVE[region.replace(/_[LR]$/, "")] ?? 0.008;

/** A pad's foam gives this much more than the flesh pressed into it. */
export const PAD_GIVE = 0.025;

/** How far a part's skin may press into equipment: what its flesh gives, and a pad's foam on top. */
export const equipmentGive = (region: string, padded: boolean) => fleshGive(region) + (padded ? PAD_GIVE : 0);

/**
 * How deep the solver lets a capsule into a piece of equipment: what the machine or spec declares for it, raised to
 * what the flesh and a pad's foam give when the part is one declared to rest on that pad, plus how far the capsule
 * reaches past the skin. Machine allowances were written for capsules that sat inside the skin, and taken alone they
 * kept the fitted ones further off a pad than the mesh check asks, so a back pad pushed a pec deck's arms and a shrug's
 * trunk off the path the mesh had passed. A part nothing declares stays off: given the foam's give too, a chest-pad
 * crunch's arms sank through the pad on its arm and crossed through the head. Hard equipment gets no flesh give: the solver
 * keeps the skin on its surface and the checks allow the give on top (`clipAllowance`); given it, a log press's
 * forearms took their path through the log.
 */
export function equipmentAllowance(collider: Collider, declared: number | undefined, padded: boolean) {
  if (declared === undefined) return collider.slack;
  return Math.max(declared, padded ? equipmentGive(collider.region, true) : 0) + collider.slack;
}

/** How deep the capsule checks let a capsule into equipment: the solver's allowance, with the flesh's give on hard equipment. */
export function clipAllowance(collider: Collider, declared: number | undefined, padded: boolean) {
  return Math.max(declared ?? 0, equipmentGive(collider.region, padded)) + collider.slack;
}

/**
 * How far two parts that fold against each other at a joint overlap on a mesh whose flesh can't squash: a calf
 * against its hamstring, an arm against the ribs. The rig reads about a centimetre under these in the deepest
 * positions a lifter reaches, so past them a limb has gone through the part, not folded against it.
 */
export const CREASE_GIVE: Record<string, number> = {
  "chest upperarm": 0.045,
  "forearm upperarm": 0.035,
  "shank thigh": 0.045,
  "pelvis thigh": 0.045,
  "abdomen thigh": 0.05,
  "abdomen pelvis": 0.05,
  "abdomen chest": 0.05,
  "chest head": 0.03,
  "chest girdle": 0.03,
  "girdle upperarm": 0.03,
  "girdle head": 0.03,
  "forearm hand": 0.02,
  "foot shank": 0.02,
};

/**
 * Two parts of the body pressed together give what both fleshes give, but never enough to bury the smaller. A fold
 * at a joint is only one between a limb's own segments, or between a limb and the trunk.
 */
export function selfGive(regionA: string, regionB: string) {
  const a = regionA.replace(/_[LR]$/, "");
  const b = regionB.replace(/_[LR]$/, "");
  const sideA = /_([LR])$/.exec(regionA)?.[1];
  const sideB = /_([LR])$/.exec(regionB)?.[1];
  const crease = !sideA || !sideB || sideA === sideB ? CREASE_GIVE[a < b ? `${a} ${b}` : `${b} ${a}`] : undefined;
  if (crease !== undefined) return crease;
  const ga = fleshGive(a);
  const gb = fleshGive(b);
  return Math.min(ga + gb, 2 * Math.min(ga, gb) + 0.005);
}

/** The finger capsules every hand carries, shaped by its grip. */
const PALM_COLLIDERS = ["hand", "metacarpals"];
const FINGER_COLLIDERS = ["fingers", "fingersOuter", "thumb"] as const;

/** Reads a table fitted at some handle radii at another radius, straight between the two nearest. */
function atRadius<T extends { at: number }>(fits: T[] | undefined, grip: HandGrip, radius: number | undefined, blend: (a: T, b: T, t: number) => T): T {
  if (!fits?.length) throw new Error(`No fitted fingers for grip ${grip}: run scripts/fit-colliders.ts`);
  if (fits.length === 1) return fits[0];
  const [a, b] = fits;
  return blend(a, b, ((radius ?? GRIP_RADIUS) - a.at) / (b.at - a.at));
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: Vec3, b: Vec3, t: number): Vec3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

function fingerCapsule(grip: HandGrip, radius: number | undefined, n: number, side: Side): FittedCapsule {
  const table = atRadius(skinFit.FINGERS[grip], grip, radius, (a, b, t) => ({
    at: lerp(a.at, b.at, t),
    capsules: a.capsules.map((c, i) => {
      const d = b.capsules[i];
      return { a: lerp3(c.a, d.a, t), b: lerp3(c.b, d.b, t), ra: lerp(c.ra, d.ra, t), rb: lerp(c.rb, d.rb, t), slack: lerp(c.slack, d.slack, t) };
    }),
  }));
  const c = table.capsules[n];
  const s = sideSign(side);
  return { a: [s * c.a[0], c.a[1], c.a[2]], b: [s * c.b[0], c.b[1], c.b[2]], ra: c.ra, rb: c.rb, slack: c.slack };
}

function fingerProbe(index: Record<string, number>, side: Side, grip: HandGrip, radius: number | undefined, k: number): Probe {
  const table = atRadius(skinFit.FINGER_PROBES[grip], grip, radius, (a, b, t) => (t < 0.5 ? a : b));
  const s = sideSign(side);
  return {
    joint: index[`wrist_${side}`],
    region: `hand_${side}`,
    fingers: true,
    points: table.points.map(([x, y, z]) => new Vector3(s * x * k, y * k, z * k)),
  };
}

/**
 * The body with each hand's finger capsules and floor points shaped for its grip: a hand closed round a bar, flat on
 * the floor, or hanging relaxed. The rest of the body is shared with the one given.
 */
export function withGrips(body: Body, grips: PerHandGrip): Body {
  const k = body.height / 1.78;
  const colliders = body.colliders.slice();
  const probes = body.probes.filter((probe) => !probe.fingers);
  for (const side of SIDES) {
    const grip = grips[side];
    const radius = side === "L" ? grips.radiusL : grips.radiusR;
    // A grip fitted at handle radii is one that closes round a handle.
    const wraps = skinFit.FINGERS[grip]?.some((fit) => fit.at > 0) ?? false;
    FINGER_COLLIDERS.forEach((finger, n) => {
      const i = body.colliderIndex[`${finger}_${side}`];
      const c = fingerCapsule(grip, radius, n, side);
      colliders[i] = {
        ...colliders[i],
        a: new Vector3(c.a[0] * k, c.a[1] * k, c.a[2] * k),
        b: new Vector3(c.b[0] * k, c.b[1] * k, c.b[2] * k),
        ra: c.ra * k,
        rb: c.rb * k,
        slack: c.slack * k,
        collides: wraps ? "nothing" : undefined,
      };
    });
    // The palm's capsules reach round to where the handle lies in the fingers, so a hand that holds one is kept off the
    // body by them but leaves the handle to the grasp.
    for (const palm of PALM_COLLIDERS) {
      const i = body.colliderIndex[`${palm}_${side}`];
      colliders[i] = { ...colliders[i], collides: wraps ? "body" : undefined };
    }
    probes.push(fingerProbe(body.index, side, grip, radius, k));
  }
  return { ...body, colliders, probes };
}

/** The 1.78 m, 80 kg lifter: the rig, its masses, its anchors, and the capsules and skin points fitted to its mesh. */
export function createBody(height = 1.78, mass = 80): Body {
  return fitToSkin(createSkeleton(height, mass));
}

/**
 * The rig, its masses and its anchors as the rig defines them, with nothing fitted to the mesh: what
 * `scripts/fit-colliders.ts` fits the capsules and skin anchors from.
 */
export function createSkeleton(height = 1.78, mass = 80): Body {
  const k = height / 1.78;
  const joints: Joint[] = [];
  const index: Record<string, number> = {};
  let dofCount = 0;
  const add = (
    name: string,
    parent: string | null,
    offset: Vec3,
    kind: JointKind,
    dofs: DofDef[] = [],
  ) => {
    const joint: Joint = {
      name,
      index: joints.length,
      parent: parent === null ? -1 : index[parent],
      offset: new Vector3(offset[0] * k, offset[1] * k, offset[2] * k),
      kind,
      dofs,
      dofStart: dofCount,
      side: name.endsWith("_L") ? "L" : name.endsWith("_R") ? "R" : null,
    };
    index[name] = joint.index;
    joints.push(joint);
    dofCount += kind === "root" ? 6 : kind === "ball" ? 3 : dofs.length;
  };

  add("pelvis", null, [0, 0, 0], "root");
  add("lumbar", "pelvis", [0, 0.09, -0.02], "ball");
  add("thoracic", "lumbar", [0, 0.14, 0], "ball");
  add("neck", "thoracic", [0, 0.33, 0], "ball");
  for (const side of SIDES) {
    const s = sideSign(side);
    add(`clavicle_${side}`, "thoracic", [s * 0.025, 0.285, 0.04], "universal", [
      { name: "prot", axis: Y, sign: -s, limit: limit(-28, 25) },
      { name: "elev", axis: Z, sign: s, limit: limit(-10, 35) },
    ]);
    // The glenohumeral joint sits below the sternoclavicular joint, so a hanging arm doesn't read as a shrug.
    add(`shoulder_${side}`, `clavicle_${side}`, [s * 0.165, -0.026, -0.03], "ball");
    add(`elbow_${side}`, `shoulder_${side}`, [0, -0.331, 0], "hinge", [
      { name: "flex", axis: X, sign: -1, limit: limit(0, 150) },
    ]);
    add(`forearm_${side}`, `elbow_${side}`, [0, 0, 0], "hinge", [
      { name: "pron", axis: Y, sign: -s, limit: limit(-85, 85) },
    ]);
    add(`wrist_${side}`, `forearm_${side}`, [0, -0.26, 0], "universal", [
      { name: "flex", axis: Z, sign: -s, limit: limit(-85, 80) },
      { name: "dev", axis: X, sign: -1, limit: limit(-30, 20) },
    ]);
  }
  for (const side of SIDES) {
    const s = sideSign(side);
    add(`hip_${side}`, "pelvis", [s * 0.088, 0, 0], "ball");
    add(`knee_${side}`, `hip_${side}`, [0, -0.436, 0], "hinge", [
      { name: "flex", axis: X, sign: 1, limit: limit(0, 150) },
    ]);
    add(`ankle_${side}`, `knee_${side}`, [0, -0.438, 0], "universal", [
      { name: "dorsi", axis: X, sign: -1, limit: limit(-45, 35) },
      { name: "inv", axis: Z, sign: -s, limit: limit(-20, 30) },
    ]);
  }
  // The toes come after every other joint so adding them left the earlier joints' degrees of freedom where they were.
  for (const side of SIDES) {
    const s = sideSign(side);
    // The metatarsophalangeal break, at the midpoint of MakeHuman's first and fifth toe heads. Its axis runs through
    // both heads, medial to lateral: the fifth sits 5 mm further back and 10 mm lower, so a heel rise rolls the foot
    // slightly outward as it does on a real forefoot. Positive extension lifts the heel off toes that stay flat.
    add(`toes_${side}`, `ankle_${side}`, [-s * 0.0055, -0.0438, 0.1393], "hinge", [
      { name: "ext", axis: [s * 0.9883, -0.1303, -0.0703], sign: -s, limit: limit(-35, 75) },
    ]);
  }

  // Winter's segment mass fractions and centre-of-mass positions, with the trunk split into three.
  const segments: MassSegment[] = [];
  const seg = (name: string, joint: string, com: Vec3, fraction: number) =>
    segments.push({
      name,
      joint: index[joint],
      com: new Vector3(com[0] * k, com[1] * k, com[2] * k),
      mass: fraction * mass,
    });
  seg("pelvis", "pelvis", [0, 0.03, -0.01], 0.142);
  seg("abdomen", "lumbar", [0, 0.07, 0.01], 0.139);
  seg("thorax", "thoracic", [0, 0.16, 0.02], 0.216);
  seg("head", "neck", [0, 0.13, 0.02], 0.081);
  for (const side of SIDES) {
    seg(`upperarm_${side}`, `shoulder_${side}`, [0, -0.331 * 0.436, 0], 0.028);
    seg(`forearm_${side}`, `elbow_${side}`, [0, -0.26 * 0.43, 0], 0.016);
    seg(`hand_${side}`, `wrist_${side}`, [0, -0.07, 0], 0.006);
    seg(`thigh_${side}`, `hip_${side}`, [0, -0.436 * 0.433, 0], 0.1);
    seg(`shank_${side}`, `knee_${side}`, [0, -0.438 * 0.433, 0], 0.0465);
    seg(`foot_${side}`, `ankle_${side}`, [0, -0.038, 0.05], 0.0125);
    seg(`toes_${side}`, `toes_${side}`, [-sideSign(side) * 0.01, -0.012, 0.035], 0.002);
  }

  const anchors: Record<string, Anchor> = {};
  const anchor = (name: string, joint: string, local: Vec3) => {
    anchors[name] = {
      joint: index[joint],
      local: new Vector3(local[0] * k, local[1] * k, local[2] * k),
    };
  };
  // Points cast onto MakeHuman's bind mesh from inside the segment, with the skin's outward normal: what a brace,
  // a strap or a resting contact presses on.
  const skin = (name: string, joint: string, local: Vec3, normal: Vec3) => {
    anchor(name, joint, local);
    anchors[name].normal = new Vector3(...normal).normalize();
  };
  anchor("traps", "thoracic", [0, 0.3, -0.068]);
  anchor("upperBack", "thoracic", [0, 0.21, -0.085]);
  anchor("sternum", "thoracic", [0, 0.12, 0.143]);
  anchor("chestFront", "thoracic", [0, 0.16, 0.145]);
  anchor("belly", "lumbar", [0, 0.07, 0.12]);
  anchor("sacrum", "pelvis", [0, 0.02, -0.115]);
  anchor("pelvisBottom", "pelvis", [0, -0.085, -0.01]);
  anchor("pelvisFront", "pelvis", [0, 0.02, 0.11]);
  anchor("occiput", "neck", [0, 0.165, -0.075]);
  anchor("mouth", "neck", [0, 0.115, 0.105]);
  anchor("forehead", "neck", [0, 0.18, 0.11]);
  anchor("headTop", "neck", [0, 0.27, 0.02]);
  for (const side of SIDES) {
    const s = sideSign(side);
    anchor(`headSide_${side}`, "neck", [s * 0.095, 0.165, 0.02]);
    anchor(`frontRack_${side}`, "thoracic", [s * 0.155, 0.265, 0.095]);
    anchor(`shoulderTop_${side}`, "thoracic", [s * 0.17, 0.31, 0.01]);
    // Measured on MakeHuman's hand: the palm faces the thigh in the neutral pose (local -sX), the fingers run down
    // (-Y), and a bar held across the palm runs along Z, thumb side first. The palm's contact plane, which the heel
    // of the hand and the pads under the knuckles both touch, sits `PALM_PLANE` out from the wrist joint.
    // grip: the middle of a 29 mm bar closed in the fingers across the distal palm, pressing 2 mm into the skin.
    anchor(`grip_${side}`, `wrist_${side}`, [-s * (PALM_PLANE + GRIP_RADIUS - 0.002), -0.092, 0]);
    // press: the same bar seated low in the heel of the hand, as a bench press holds it: as near the wrist as the
    // fingers still close around it, since MakeHuman's palm is rigid where a real one cups.
    anchor(`press_${side}`, `wrist_${side}`, [-s * (PALM_PLANE + GRIP_RADIUS - 0.003), -0.066, 0]);
    // palm: the centre of the flat palm's contact patch. knuckles: the pads under the knuckles. fingertips: the
    // middle finger's pad when the fingers lie flat on the palm plane.
    anchor(`palm_${side}`, `wrist_${side}`, [-s * PALM_PLANE, -0.07, 0]);
    anchor(`palmHeel_${side}`, `wrist_${side}`, [-s * PALM_PLANE, -0.025, 0]);
    anchor(`knuckles_${side}`, `wrist_${side}`, [-s * PALM_PLANE, -0.108, 0]);
    anchor(`fingertips_${side}`, `wrist_${side}`, [-s * PALM_PLANE, -0.2, 0.005]);
    anchor(`palmFlat_${side}`, `wrist_${side}`, [-s * PALM_PLANE, -0.07, 0]);
    anchor(`elbowTip_${side}`, `elbow_${side}`, [0, 0, -0.044]);
    anchor(`forearmMid_${side}`, `elbow_${side}`, [0, -0.135, -0.036]);
    anchor(`upperArmBack_${side}`, `shoulder_${side}`, [0, -0.2, -0.048]);
    anchor(`thighBack_${side}`, `hip_${side}`, [0, -0.22, -0.08]);
    anchor(`thighFront_${side}`, `hip_${side}`, [0, -0.22, 0.08]);
    anchor(`thighOuter_${side}`, `hip_${side}`, [s * 0.082, -0.24, 0]);
    anchor(`thighInner_${side}`, `hip_${side}`, [-s * 0.075, -0.24, 0]);
    anchor(`kneeFront_${side}`, `knee_${side}`, [0, -0.01, 0.06]);
    anchor(`kneeBack_${side}`, `knee_${side}`, [0, -0.01, -0.056]);
    anchor(`shinFront_${side}`, `knee_${side}`, [0, -0.34, 0.046]);
    anchor(`shinBack_${side}`, `knee_${side}`, [0, -0.34, -0.046]);
    // Strapped round the shin just above the ankle: its pull loads the knee and hip, not the ankle.
    anchor(`ankleCuff_${side}`, `knee_${side}`, [0, -0.398, 0]);
    // The top of the foot, on the hindfoot capsule's upper surface: the instep and the skin over the metatarsal heads,
    // which rest on a bench or roller when the rear foot is elevated.
    anchor(`instep_${side}`, `ankle_${side}`, [0, -0.012, 0.06]);
    anchor(`forefootTop_${side}`, `ankle_${side}`, [-s * 0.003, -0.019, 0.12]);
    // The sole, from MakeHuman's foot: the heel pad and the skin under the first and fifth metatarsal heads ride the
    // hindfoot; the toe pads and the tip of the second toe ride the toes.
    anchor(`heel_${side}`, `ankle_${side}`, [0, -SOLE, -0.05]);
    anchor(`ballIn_${side}`, `ankle_${side}`, [-s * 0.04, -SOLE, 0.14]);
    anchor(`ballOut_${side}`, `ankle_${side}`, [s * 0.034, -SOLE, 0.134]);
    const toes = joints[index[`toes_${side}`]].offset;
    // forefoot: the sole straight under the toe joint, which is where the forefoot meets the floor whatever the toe break,
    // as the metatarsal heads roll on it.
    anchor(`forefoot_${side}`, `toes_${side}`, [0, -SOLE - toes.y / k, 0]);
    for (const [name, [x, y, z]] of Object.entries(TOE_ANCHORS))
      anchor(`${name}_${side}`, `toes_${side}`, [s * x - toes.x / k, y - toes.y / k, z - toes.z / k]);
    // The top of the toes, on their capsule, for a foot resting on its laces.
    anchor(`toesTop_${side}`, `toes_${side}`, [-s * 0.01, 0.006, 0.036]);

    // The diagonal of a kettlebell rack: the handle runs from the heel of the hand to the web of the thumb, deep in
    // the palm, with the bell on the back of the forearm.
    anchor(`rack_${side}`, `wrist_${side}`, [-s * (PALM_PLANE + GRIP_RADIUS - 0.004), -0.055, 0.004]);
    // A false grip: the bar on the heel of the hand, the wrist flexed over it, the thumb alongside the fingers.
    anchor(`false_${side}`, `wrist_${side}`, [-s * (PALM_PLANE + GRIP_RADIUS - 0.004), -0.04, 0]);
    // Finger roll: the bar in the last finger joints, the fingers opened round it.
    anchor(`fingers_${side}`, `wrist_${side}`, [-s * (PALM_PLANE + GRIP_RADIUS - 0.006), -0.15, 0]);
    // The flat face of a closed fist's first knuckles, for a fist on the floor; measured on the hand in its `fist` grip.
    skin(`fistKnuckles_${side}`, `wrist_${side}`, [-s * 0.029, -0.132, 0.02], [0, -1, 0]);
    skin(`handBack_${side}`, `wrist_${side}`, [s * 0.0126, -0.07, 0], [s, 0, 0]);
    // Arm: the outside and inside of the upper arm, the crook of the elbow (a Zercher bar), the ulnar border near the
    // elbow (a forearm plank), the forearm's flexor and extensor faces, and a cuff round the wrist.
    skin(`upperArmOuter_${side}`, `shoulder_${side}`, [s * 0.044, -0.15, 0], [s, 0, 0]);
    skin(`upperArmInner_${side}`, `shoulder_${side}`, [-s * 0.0515, -0.15, 0], [-s, 0, 0]);
    skin(`upperArmFront_${side}`, `shoulder_${side}`, [0, -0.15, 0.05], [0, 0, 1]);
    skin(`upperArmBackLow_${side}`, `shoulder_${side}`, [0, -0.28, -0.0315], [0, 0, -1]);
    skin(`elbowCrook_${side}`, `elbow_${side}`, [0, -0.03, 0.0415], [0, 0, 1]);
    skin(`forearmProx_${side}`, `elbow_${side}`, [-s * 0.011, -0.06, -0.038], [-s * 0.3, 0, -1]);
    skin(`forearmFront_${side}`, `forearm_${side}`, [-s * 0.037, -0.13, 0], [-s, 0, 0]);
    skin(`forearmBack_${side}`, `forearm_${side}`, [s * 0.028, -0.13, 0], [s, 0, 0]);
    anchor(`wristCuff_${side}`, `forearm_${side}`, [0, -0.21, 0]);
    // Trunk: the iliac crest a hand sets on, the side of the hips a belt or band crosses, the flank over the ribs,
    // the pectoral a crossed hand lies on.
    skin(`iliac_${side}`, "pelvis", [s * 0.143, 0.06, 0], [s, 0, 0]);
    skin(`beltSide_${side}`, "pelvis", [s * 0.138, 0, 0], [s, 0, 0]);
    skin(`flank_${side}`, "thoracic", [s * 0.185, 0.1, 0.02], [s, 0, 0]);
    skin(`pec_${side}`, "thoracic", [s * 0.09, 0.17, 0.16], [0, 0, 1]);
    // Leg: the greater trochanter, the buttock, the thigh's four faces just above the knee, both sides of the knee,
    // the top of the calf, both malleoli, the back of the heel and the middle of the sole.
    skin(`hipOuter_${side}`, `hip_${side}`, [s * 0.057, -0.06, 0], [s, 0, 0]);
    skin(`glute_${side}`, "pelvis", [s * 0.07, -0.03, -0.075], [0, 0, -1]);
    skin(`thighFrontLow_${side}`, `hip_${side}`, [0, -0.37, 0.075], [0, 0, 1]);
    skin(`thighBackLow_${side}`, `hip_${side}`, [0, -0.37, -0.049], [0, 0, -1]);
    skin(`thighOuterLow_${side}`, `hip_${side}`, [s * 0.047, -0.37, 0], [s, 0, 0]);
    skin(`thighInnerLow_${side}`, `hip_${side}`, [-s * 0.0665, -0.37, 0], [-s, 0, 0]);
    skin(`thighInnerMid_${side}`, `hip_${side}`, [-s * 0.0855, -0.3, 0], [-s, 0, 0]);
    skin(`kneeOuter_${side}`, `knee_${side}`, [s * 0.0496, 0.01, 0], [s, 0, 0]);
    skin(`kneeInner_${side}`, `knee_${side}`, [-s * 0.053, 0.01, 0], [-s, 0, 0]);
    skin(`calfTop_${side}`, `knee_${side}`, [0, -0.08, -0.097], [0, 0, -1]);
    skin(`ankleInner_${side}`, `knee_${side}`, [-s * 0.023, -0.42, 0], [-s, 0, 0]);
    skin(`ankleOuter_${side}`, `knee_${side}`, [s * 0.0365, -0.43, 0], [s, 0, 0]);
    skin(`heelBack_${side}`, `ankle_${side}`, [0, -0.04, -0.061], [0, 0, -1]);
    skin(`soleMid_${side}`, `ankle_${side}`, [0, -0.0637, 0.05], [0, -1, 0]);
    // What the body lies, sits and kneels on: the shoulder blades, the side of the shoulder and the head, the kneecap,
    // the shin, the back of the thigh and calf, and the outside edge of the foot.
    skin(`blade_${side}`, "thoracic", [s * 0.08, 0.22, -0.0874], [0, 0, -1]);
    skin(`shoulderSide_${side}`, `shoulder_${side}`, [s * 0.0586, -0.03, 0], [s, 0, 0]);
    skin(`temple_${side}`, "neck", [s * 0.0738, 0.165, 0.02], [s, 0, 0]);
    skin(`kneecap_${side}`, `knee_${side}`, [0, -0.01, 0.0539], [0, 0, 1]);
    skin(`shin_${side}`, `knee_${side}`, [0, -0.2, 0.029], [0, 0, 1]);
    skin(`thighBackMid_${side}`, `hip_${side}`, [0, -0.25, -0.06], [0, 0, -1]);
    skin(`thighOuterMid_${side}`, `hip_${side}`, [s * 0.0646, -0.2, 0], [s, 0, 0]);
    skin(`calf_${side}`, `knee_${side}`, [0, -0.2, -0.0813], [0, 0, -1]);
    skin(`heelOuter_${side}`, `ankle_${side}`, [s * 0.0302, -0.05, -0.03], [s, 0, 0]);
    skin(`footOuter_${side}`, `ankle_${side}`, [s * 0.0394, -0.06, 0.07], [s, -0.4, 0]);
    skin(`thighFrontMid_${side}`, `hip_${side}`, [0, -0.22, 0.1207], [0, 0, 1]);
    // The outside of the calf at its widest, 3 cm prouder than the line from the outer knee to the outer ankle.
    skin(`calfOuter_${side}`, `knee_${side}`, [s * 0.0716, -0.15, -0.02], [s, 0, 0]);
    // The back of the upper arm near the shoulder, 2 cm prouder than lower down: a supine arm's top rests on it.
    skin(`upperArmBackHigh_${side}`, `shoulder_${side}`, [0, -0.1, -0.0667], [0, 0, -1]);
    // The lower curve of the buttock, which a body reclined on the floor (a V-sit, a hollow hold) sits on.
    skin(`gluteLow_${side}`, "pelvis", [s * 0.07, -0.087, -0.057], [0, -0.62, -0.78]);
  }
  skin("lowBack", "lumbar", [0, 0.04, -0.013], [0, 0, -1]);
  skin("skullBack", "neck", [0, 0.15, -0.06], [0, 0, -1]);
  skin("chest", "thoracic", [0, 0.16, 0.1532], [0, 0, 1]);
  skin("seat", "pelvis", [0, -0.0743, -0.01], [0, -1, 0]);
  skin("neckBack", "neck", [0, 0.05, -0.037], [0, 0, -1]);
  skin("headBack", "neck", [0, 0.2, -0.051], [0, 0, -1]);
  skin("bellyFront", "lumbar", [0, 0.07, 0.137], [0, 0, 1]);
  skin("bellyLow", "lumbar", [0, -0.05, 0.1509], [0, 0, 1]);
  skin("beltFront", "pelvis", [0, 0.02, 0.1256], [0, 0, 1]);
  skin("beltBack", "pelvis", [0, 0.02, -0.052], [0, 0, -1]);
  // The brow and the tip of the nose, a face-down body's lowest points: the `forehead` anchor sits 3 cm inside the skin.
  skin("brow", "neck", [0, 0.18, 0.1411], [0, 0.24, 0.97]);
  skin("nose", "neck", [0, 0.14, 0.1412], [0, 0, 1]);
  for (const [name, normal] of [
    ["sternum", [0, 0, 1]],
    ["chestFront", [0, 0, 1]],
  ] as const)
    anchors[name].normal = new Vector3(...normal);
  for (const side of SIDES) {
    const s = sideSign(side);
    anchors[`shoulderTop_${side}`].normal = new Vector3(s * 0.35, 0.82, -0.45).normalize();
    anchors[`frontRack_${side}`].normal = new Vector3(0, 0.46, 0.88).normalize();
    anchors[`upperArmBack_${side}`].normal = new Vector3(0, 0, -1);
    anchors[`palm_${side}`].normal = new Vector3(-s, 0, 0);
  }
  return {
    height,
    mass,
    joints,
    index,
    dofCount,
    segments,
    colliders: [],
    colliderIndex: {},
    probes: [],
    anchors,
    lengths: {
      thigh: 0.436 * k,
      shank: 0.438 * k,
      upperArm: 0.331 * k,
      forearm: 0.26 * k,
      ankleHeight: SOLE * k,
      hipHeight: (0.436 + 0.438 + SOLE) * k,
    },
  };
}

/** Adds what is fitted to the drawn mesh: the capsules the solver keeps apart, the skin's floor points, skin anchors. */
function fitToSkin(skeleton: Body): Body {
  const body = skeleton;
  const k = body.height / 1.78;
  const { index, joints } = body;
  const colliders: Collider[] = [];
  const colliderIndex: Record<string, number> = {};
  const cap = (
    id: string,
    joint: string,
    a: Vec3,
    b: Vec3,
    ra: number,
    rb = ra,
    options: { visible?: boolean; contactAs?: string; region?: string; slack?: number; collides?: Collider["collides"] } = {},
  ) => {
    if (colliderIndex[id] !== undefined) throw new Error(`Collider ${id} is defined twice`);
    colliderIndex[id] = colliders.length;
    colliders.push({
      id,
      joint: index[joint],
      a: new Vector3(a[0] * k, a[1] * k, a[2] * k),
      b: new Vector3(b[0] * k, b[1] * k, b[2] * k),
      ra: ra * k,
      rb: rb * k,
      visible: options.visible ?? true,
      region: options.region ?? id,
      slack: (options.slack ?? 0) * k,
      ...(options.collides ? { collides: options.collides } : {}),
      ...(options.contactAs ? { contactAs: options.contactAs } : {}),
    });
  };
  /** A capsule fitted to the skin by `scripts/fit-colliders.ts`; `from`..`to` takes part of its length. */
  const fitted = (
    id: string,
    joint: string,
    options: { visible?: boolean; contactAs?: string; region?: string; of?: string; from?: number; to?: number; collides?: Collider["collides"] } = {},
  ) => {
    const c = skinFit.FITTED[options.of ?? id];
    if (!c) throw new Error(`No fitted capsule for ${options.of ?? id}: run scripts/fit-colliders.ts`);
    const { from = 0, to = 1 } = options;
    const at = (t: number): Vec3 => [0, 1, 2].map((i) => c.a[i] + (c.b[i] - c.a[i]) * t) as Vec3;
    const r = (t: number) => c.ra + (c.rb - c.ra) * t;
    cap(id, joint, at(from), at(to), r(from), r(to), { ...options, slack: c.slack });
  };
  fitted("pelvis", "pelvis");
  fitted("glutes", "pelvis", { contactAs: "pelvis", region: "pelvis" });
  fitted("abdomen", "lumbar");
  fitted("belly", "lumbar", { contactAs: "abdomen", region: "abdomen" });
  fitted("chest", "thoracic");
  fitted("pecs", "thoracic", { contactAs: "chest", region: "chest" });
  fitted("back", "thoracic", { contactAs: "chest", region: "chest" });
  fitted("girdle", "thoracic");
  fitted("neck", "neck", { region: "head" });
  fitted("head", "neck");
  fitted("face", "neck", { contactAs: "head", region: "head" });
  for (const side of SIDES) {
    fitted(`upperarm_${side}`, `shoulder_${side}`);
    fitted(`deltoid_${side}`, `shoulder_${side}`, { contactAs: `upperarm_${side}`, region: `upperarm_${side}`, collides: "body" });
    // The upper arm past its root, for the arm against the ribs: the root always overlaps the chest it hangs from.
    fitted(`armShaft_${side}`, `shoulder_${side}`, {
      of: `upperarm_${side}`,
      from: 0.35,
      visible: false,
      contactAs: `upperarm_${side}`,
      region: `upperarm_${side}`,
    });
    fitted(`forearm_${side}`, `elbow_${side}`);
    // The palm, fitted no further out than its contact plane, so a hand flat on the floor or a bench sits on it.
    fitted(`hand_${side}`, `wrist_${side}`);
    fitted(`metacarpals_${side}`, `wrist_${side}`, { contactAs: `hand_${side}`, region: `hand_${side}` });
    // The fingers and thumb take their shape from what the hand holds (`withGrips`); a relaxed hand until then.
    for (const [n, finger] of FINGER_COLLIDERS.entries()) {
      const c = fingerCapsule("relaxed", undefined, n, side);
      cap(`${finger}_${side}`, `wrist_${side}`, c.a, c.b, c.ra, c.rb, { contactAs: `hand_${side}`, region: `hand_${side}` });
    }
    fitted(`thigh_${side}`, `hip_${side}`);
    // The thigh past its root, for the folds at the hip: the root always overlaps the belly and pelvis it hangs from.
    fitted(`thighShaft_${side}`, `hip_${side}`, { of: `thigh_${side}`, from: 0.37, visible: false, region: `thigh_${side}` });
    fitted(`shank_${side}`, `knee_${side}`);
    // The hindfoot and the toes, fitted no lower than the sole, so a planted foot stands on what is drawn.
    fitted(`foot_${side}`, `ankle_${side}`);
    fitted(`toes_${side}`, `toes_${side}`, { contactAs: `foot_${side}`, region: `foot_${side}` });
    // Collision-only stand-ins for the two folds a limb makes on itself: the forearm past its root against the upper
    // arm, and the calf against the hamstrings. Their tolerances are calibrated against the mesh's folds.
    fitted(`foreFold_${side}`, `elbow_${side}`, { of: `forearm_${side}`, from: 0.3, visible: false, region: `forearm_${side}` });
    fitted(`calfFold_${side}`, `knee_${side}`, { of: `shank_${side}`, from: 0.15, to: 0.75, visible: false, region: `shank_${side}` });
  }

  const probes: Probe[] = [];
  for (const joint of joints) {
    const points = skinFit.PROBES[joint.side === "R" ? `${joint.name.slice(0, -2)}_L` : joint.name];
    if (!points) continue;
    const s = joint.side === "R" ? -1 : 1;
    probes.push({
      joint: joint.index,
      region: skinRegion(joint.name),
      points: points.map(([x, y, z]) => new Vector3(s * x * k, y * k, z * k)),
    });
  }
  for (const side of SIDES) probes.push(fingerProbe(body.index, side, "relaxed", undefined, k));

  const anchors: Record<string, Anchor> = { ...body.anchors };
  const anchor = (name: string, joint: string, local: Vec3) => {
    if (index[joint] === undefined) throw new Error(`Skin anchor ${name} names unknown joint ${joint}`);
    anchors[name] = { joint: index[joint], local: new Vector3(local[0] * k, local[1] * k, local[2] * k) };
  };
  // The anchors that name a place on the skin sit where `scripts/fit-colliders.ts` found that skin, so a bar held to
  // the front of the thigh or a pad pressed to the sacrum meets what is drawn. The chin and the nose are only there.
  for (const [name, { joint, at: [x, y, z] }] of Object.entries(skinFit.SKIN_ANCHORS)) {
    if (!name.endsWith("_L")) {
      anchor(name, joint, [x, y, z]);
      continue;
    }
    for (const side of SIDES) anchor(name.replace(/_L$/, `_${side}`), joint.replace(/_L$/, `_${side}`), [sideSign(side) * x, y, z]);
  }

  return { ...body, colliders, colliderIndex, probes, anchors };
}

export const newFrame = (body: Body): Frame => ({
  pos: body.joints.map(() => new Vector3()),
  rot: body.joints.map(() => new Quaternion()),
});

const axisVec = new Vector3();
const local = new Quaternion();
const second = new Quaternion();

function localRotation(joint: Joint, q: ArrayLike<number>, out: Quaternion) {
  const i = joint.dofStart;
  if (joint.kind === "root") return quatFromRotVec(q[i + 3], q[i + 4], q[i + 5], out);
  if (joint.kind === "ball") return quatFromRotVec(q[i], q[i + 1], q[i + 2], out);
  const first = joint.dofs[0];
  out.setFromAxisAngle(axisVec.set(first.axis[0], first.axis[1], first.axis[2]), first.sign * q[i]);
  if (joint.dofs.length > 1) {
    const next = joint.dofs[1];
    second.setFromAxisAngle(
      axisVec.set(next.axis[0], next.axis[1], next.axis[2]),
      next.sign * q[i + 1],
    );
    out.multiply(second);
  }
  return out;
}

export function fk(body: Body, q: ArrayLike<number>, out = newFrame(body)): Frame {
  for (const joint of body.joints) {
    localRotation(joint, q, local);
    if (joint.parent < 0) {
      out.pos[0].set(q[0], q[1], q[2]);
      out.rot[0].copy(local);
      continue;
    }
    const parentRot = out.rot[joint.parent];
    out.pos[joint.index].copy(joint.offset).applyQuaternion(parentRot).add(out.pos[joint.parent]);
    out.rot[joint.index].multiplyQuaternions(parentRot, local);
  }
  return out;
}

export const worldPoint = (frame: Frame, joint: number, localPoint: Vector3, out = new Vector3()) =>
  out.copy(localPoint).applyQuaternion(frame.rot[joint]).add(frame.pos[joint]);

export const anchorPoint = (body: Body, frame: Frame, name: string, out = new Vector3()) => {
  const anchor = body.anchors[name];
  if (!anchor) throw new Error(`Unknown anchor ${name}`);
  return worldPoint(frame, anchor.joint, anchor.local, out);
};

export function centerOfMass(body: Body, frame: Frame, out = new Vector3()) {
  const p = new Vector3();
  out.set(0, 0, 0);
  for (const segment of body.segments)
    out.addScaledVector(worldPoint(frame, segment.joint, segment.com, p), segment.mass);
  return out.divideScalar(body.mass);
}

const euler = new Euler();
const qa = new Quaternion();
const qb = new Quaternion();
const swing = new Quaternion();
const dir = new Vector3();
const DOWN = new Vector3(0, -1, 0);

export type Angles = Record<string, number>;

/**
 * Every joint as named anatomical angles in radians, keyed `joint.motion` (`hip_L.flex`, `shoulder_R.elev`).
 * Positive is the named motion on both sides: flexion, abduction, external hip rotation, internal shoulder
 * twist, pronation, dorsiflexion, a left bend or left twist of the spine.
 */
export function angles(body: Body, q: ArrayLike<number>, out: Angles = {}): Angles {
  for (const joint of body.joints) {
    const i = joint.dofStart;
    if (joint.kind === "hinge" || joint.kind === "universal") {
      joint.dofs.forEach((dof, n) => (out[`${joint.name}.${dof.name}`] = q[i + n]));
      continue;
    }
    if (joint.kind === "root") continue;
    quatFromRotVec(q[i], q[i + 1], q[i + 2], qa);
    if (joint.name.startsWith("shoulder")) {
      const s = sideSign(joint.side!);
      // Read against the thorax, not the moving collarbone, so shrugging doesn't change the arm's reading.
      localRotation(body.joints[joint.parent], q, qb);
      qb.multiply(qa);
      dir.copy(DOWN).applyQuaternion(qb);
      const lateral = s * dir.x;
      out[`${joint.name}.elev`] = Math.acos(clamp(-dir.y, -1, 1));
      out[`${joint.name}.plane`] = Math.atan2(dir.z, lateral);
      out[`${joint.name}.flex`] = Math.atan2(dir.z, -dir.y);
      out[`${joint.name}.abd`] = Math.atan2(lateral, -dir.y);
      swing.setFromUnitVectors(DOWN, dir).invert().multiply(qb);
      let twist = 2 * Math.atan2(swing.y, swing.w);
      if (twist > Math.PI) twist -= 2 * Math.PI;
      if (twist < -Math.PI) twist += 2 * Math.PI;
      out[`${joint.name}.twist`] = -s * twist;
      continue;
    }
    euler.setFromQuaternion(qa, "XZY");
    if (joint.name.startsWith("hip")) {
      const s = sideSign(joint.side!);
      out[`${joint.name}.flex`] = -euler.x;
      out[`${joint.name}.abd`] = s * euler.z;
      out[`${joint.name}.rot`] = s * euler.y;
    } else {
      out[`${joint.name}.flex`] = euler.x;
      out[`${joint.name}.bend`] = -euler.z;
      out[`${joint.name}.twist`] = euler.y;
    }
  }
  return out;
}

/** An upper arm's turn against the thorax, which a shrug doesn't change, or a thigh's against the pelvis. */
export function limbTurn(body: Body, q: ArrayLike<number>, joint: "shoulder" | "hip", side: Side, out: Quaternion) {
  const ball = body.joints[body.index[`${joint}_${side}`]];
  const i = ball.dofStart;
  quatFromRotVec(q[i], q[i + 1], q[i + 2], out);
  if (joint === "shoulder") out.premultiply(localRotation(body.joints[ball.parent], q, qb));
  return out;
}

export type PoseHints = Record<string, number>;

const hint = (hints: PoseHints, joint: Joint, motion: string) => {
  const exact = hints[`${joint.name}.${motion}`];
  if (exact !== undefined) return rad(exact);
  const base = joint.side ? joint.name.slice(0, -2) : joint.name;
  return rad(hints[`${base}.${motion}`] ?? 0);
};

const hinted = (hints: PoseHints, joint: Joint, motion: string) =>
  hints[`${joint.name}.${motion}`] !== undefined ||
  (joint.side !== null && hints[`${joint.name.slice(0, -2)}.${motion}`] !== undefined);

/**
 * The collarbone's share of an arm lifted overhead, in degrees, by scapulohumeral rhythm: the shoulder girdle starts
 * to rise past about 30° of arm elevation and has risen about 30° by the time the arm is overhead. Without it an arm
 * at 170° turns entirely at the glenohumeral joint, which no shoulder can do, and the armpit's skin crumples.
 */
export const clavicleRhythm = (armElevation: number) => clamp(0.22 * (armElevation - 30), 0, 30);

/**
 * A full pose from anatomical angles in degrees. A key without a side (`hip.flex`) applies to both sides. The root
 * takes `root.x`, `root.y`, `root.z` in metres and `root.pitch` in degrees, positive leaning forward. A collarbone
 * left unhinted follows its arm by `clavicleRhythm`.
 */
export function makePose(body: Body, hints: PoseHints = {}): Float64Array {
  const q = new Float64Array(body.dofCount);
  const clavicle: Partial<Record<Side, Quaternion>> = {};
  for (const joint of body.joints) {
    const i = joint.dofStart;
    if (joint.kind === "root") {
      q[0] = hints["root.x"] ?? 0;
      q[1] = hints["root.y"] ?? body.lengths.hipHeight;
      q[2] = hints["root.z"] ?? 0;
      const pitch = rad(hints["root.pitch"] ?? 0);
      const yaw = rad(hints["root.yaw"] ?? 0);
      const roll = rad(hints["root.roll"] ?? 0);
      if (yaw === 0 && roll === 0) {
        q[3] = pitch;
      } else {
        euler.set(pitch, yaw, roll, "YXZ");
        const v = rotVecFromQuat(qa.setFromEuler(euler));
        q[3] = v[0];
        q[4] = v[1];
        q[5] = v[2];
      }
      continue;
    }
    if (joint.kind === "hinge" || joint.kind === "universal") {
      joint.dofs.forEach((dof, n) => (q[i + n] = hint(hints, joint, dof.name)));
      if (joint.name.startsWith("clavicle") && !hinted(hints, joint, "elev")) {
        const arm = body.joints[body.index[`shoulder_${joint.side}`]];
        q[i + joint.dofs.findIndex((dof) => dof.name === "elev")] = rad(clavicleRhythm(deg(hint(hints, arm, "elev"))));
      }
      if (joint.name.startsWith("clavicle"))
        clavicle[joint.side!] = localRotation(joint, q, new Quaternion());
      continue;
    }
    const rotation = new Quaternion();
    if (joint.name.startsWith("shoulder")) {
      const s = sideSign(joint.side!);
      const elev = hint(hints, joint, "elev");
      const plane = hint(hints, joint, "plane");
      dir.set(
        s * Math.sin(elev) * Math.cos(plane),
        -Math.cos(elev),
        Math.sin(elev) * Math.sin(plane),
      );
      rotation.setFromUnitVectors(DOWN, dir);
      rotation.multiply(
        qa.setFromAxisAngle(axisVec.set(0, 1, 0), -s * hint(hints, joint, "twist")),
      );
      rotation.premultiply(qb.copy(clavicle[joint.side!]!).invert());
    } else if (joint.name.startsWith("hip")) {
      const s = sideSign(joint.side!);
      euler.set(
        -hint(hints, joint, "flex"),
        s * hint(hints, joint, "rot"),
        s * hint(hints, joint, "abd"),
        "XZY",
      );
      rotation.setFromEuler(euler);
    } else {
      euler.set(
        hint(hints, joint, "flex"),
        hint(hints, joint, "twist"),
        -hint(hints, joint, "bend"),
        "XZY",
      );
      rotation.setFromEuler(euler);
    }
    const v = rotVecFromQuat(rotation);
    q[i] = v[0];
    q[i + 1] = v[1];
    q[i + 2] = v[2];
  }
  return q;
}

export function interpolatePose(
  body: Body,
  a: ArrayLike<number>,
  b: ArrayLike<number>,
  t: number,
  out: Float64Array,
) {
  for (let i = body.dofCount; i < out.length; i++) out[i] = a[i] + (b[i] - a[i]) * t;
  for (const joint of body.joints) {
    const i = joint.dofStart;
    if (joint.kind === "hinge" || joint.kind === "universal") {
      for (let n = 0; n < joint.dofs.length; n++) out[i + n] = a[i + n] + (b[i + n] - a[i + n]) * t;
      continue;
    }
    const r = joint.kind === "root" ? i + 3 : i;
    if (joint.kind === "root") for (let n = 0; n < 3; n++) out[n] = a[n] + (b[n] - a[n]) * t;
    quatFromRotVec(a[r], a[r + 1], a[r + 2], qa);
    quatFromRotVec(b[r], b[r + 1], b[r + 2], qb);
    const v = nearestTurn(rotVecFromQuat(qa.slerp(qb, t)), a, b, r, t);
    out[r] = v[0];
    out[r + 1] = v[1];
    out[r + 2] = v[2];
  }
  return out;
}

/**
 * The same rotation as `v`, written as the rotation vector nearest the straight blend of the two ends' vectors. A
 * vector only reaches half a turn, so a root that pitches through a handstand would otherwise flip from +180° to
 * -180° midway and the solve would start each frame on the far side of the turn.
 */
function nearestTurn(v: Vec3, a: ArrayLike<number>, b: ArrayLike<number>, r: number, t: number): Vec3 {
  return nearestVector(v, [0, 1, 2].map((n) => a[r + n] + (b[r + n] - a[r + n]) * t));
}

/** Of the rotation vectors that write `v`'s rotation (its angle plus or minus whole turns), the one nearest `target`. */
function nearestVector(v: Vec3, target: ArrayLike<number>): Vec3 {
  const angle = Math.hypot(v[0], v[1], v[2]);
  if (angle < 1e-9) return v;
  let best = v;
  let bestDistance = Infinity;
  for (const turns of [0, -1, 1, -2, 2]) {
    const scale = (angle + turns * 2 * Math.PI) / angle;
    const candidate: Vec3 = [v[0] * scale, v[1] * scale, v[2] * scale];
    const distance = Math.hypot(candidate[0] - target[0], candidate[1] - target[1], candidate[2] - target[2]);
    if (distance < bestDistance - 1e-12) [best, bestDistance] = [candidate, distance];
  }
  return best;
}

const hipQuat = new Quaternion();
/** The line through the hips in the room, pointing left: the pelvis's own left axis, which pitching about it never moves. */
export function hipLine(q: ArrayLike<number>, out = new Vector3()) {
  return out.set(1, 0, 0).applyQuaternion(quatFromRotVec(q[3], q[4], q[5], hipQuat));
}

/**
 * Writes every ball joint's and the pelvis's turn along a path of poses on one branch, in place: the shortest vector at
 * the first pose, then at each pose the vector for its turn nearest the pose before. A turn stored near a whole turn
 * at one knot and near zero at the next is the same pose, but a spline through the two spins the joint all the way
 * round between them (a kickback's neck and hips turned 175° in two frames).
 */
export function continuousTurns(body: Body, poses: Float64Array[]) {
  const zero = [0, 0, 0];
  poses.forEach((pose, k) => {
    for (const joint of body.joints) {
      if (joint.kind !== "ball" && joint.kind !== "root") continue;
      const r = joint.kind === "root" ? joint.dofStart + 3 : joint.dofStart;
      const v: Vec3 = [pose[r], pose[r + 1], pose[r + 2]];
      const near = k === 0 ? zero : [poses[k - 1][r], poses[k - 1][r + 1], poses[k - 1][r + 2]];
      [pose[r], pose[r + 1], pose[r + 2]] = nearestVector(v, near);
    }
  });
  return poses;
}

/**
 * Capsule pairs that can physically meet, with how far each pair may overlap in metres: what `scripts/fit-colliders.ts`
 * measured the two parts' capsules overlap by when their meshes press in as far as their flesh gives (`selfGive`), or
 * that give itself for parts it has no measure of. A limb folding on itself is held by stand-in capsules measured the
 * same way at the fold. Parts that join at a joint always overlap
 * there and are left out; their folds are the stand-ins'. A part is every capsule drawn for it: a hand is the palm,
 * the fingers and the thumb.
 */
export function selfCollisionPairs(body: Body): [number, number, number][] {
  const pairs: [number, number, number][] = [];
  const seen = new Set<string>();
  const members = (part: string) => {
    const ids = PART_CAPSULES[part.replace(/_[LR]$/, "")];
    if (!ids) throw new Error(`No capsules for body part ${part}`);
    const side = /_([LR])$/.exec(part)?.[0] ?? "";
    return ids.map((id) => {
      const i = body.colliderIndex[id.endsWith("_") ? `${id.slice(0, -1)}${side}` : id];
      if (i === undefined) throw new Error(`No collider ${id} for body part ${part}`);
      return i;
    });
  };
  const pair = (a: string, b: string, tolerance?: number) => {
    for (const i of members(a))
      for (const j of members(b)) {
        const key = i < j ? `${i}:${j}` : `${j}:${i}`;
        if (seen.has(key) || body.colliders[i].collides === "nothing" || body.colliders[j].collides === "nothing") continue;
        seen.add(key);
        const [ci, cj] = [body.colliders[i], body.colliders[j]];
        pairs.push([i, j, tolerance ?? CONTACTS[contactKey(ci.id, cj.id)] ?? selfGive(ci.region, cj.region)]);
      }
  };
  const fold = (a: string, b: string, key: string) => {
    const tolerance = skinFit.FOLDS[key];
    if (tolerance === undefined) throw new Error(`No fold tolerance for ${key}: run scripts/fit-colliders.ts`);
    pairs.push([body.colliderIndex[a], body.colliderIndex[b], tolerance]);
  };
  for (const side of SIDES) {
    const other = otherSide(side);
    const arm = [`upperarm_${side}`, `forearm_${side}`, `hand_${side}`];
    for (const trunk of ["pelvis", "abdomen", "chest"]) pair(`armShaft_${side}`, trunk);
    pair(`upperarm_${side}`, "head");
    pair(`deltoid_${side}`, "head");
    for (const part of arm.slice(1)) for (const trunk of ["pelvis", "abdomen", "chest", "girdle", "head", "neck"]) pair(part, trunk);
    pair(`hand_${side}`, `upperarm_${side}`);
    pair(`hand_${side}`, `deltoid_${side}`);
    fold(`foreFold_${side}`, `upperarm_${side}`, "foreFold upperarm");
    for (const part of arm) {
      for (const limb of [`upperarm_${other}`, `deltoid_${other}`, `forearm_${other}`, `hand_${other}`]) pair(part, limb);
      for (const legSide of SIDES) for (const leg of ["thigh", "shank", "foot"]) pair(part, `${leg}_${legSide}`);
    }
    for (const trunk of ["abdomen", "chest", "girdle", "head"]) pair(`thighShaft_${side}`, trunk);
    for (const trunk of ["pelvis", "abdomen", "chest", "girdle", "head"]) {
      pair(`shank_${side}`, trunk);
      pair(`foot_${side}`, trunk);
    }
    fold(`calfFold_${side}`, `thigh_${side}`, "calfFold thigh");
    pair(`foot_${side}`, `thigh_${side}`);
    // The thighs' roots always meet at the crotch, so it is their shafts that are kept off the other leg.
    for (const leg of ["thighShaft", "shank", "foot"]) for (const otherLeg of ["thighShaft", "shank", "foot"]) pair(`${leg}_${side}`, `${otherLeg}_${other}`);
  }
  return pairs;
}

/** Names a pair of capsules without their sides, and says whether they are on opposite sides: `hand thigh crossed`. */
export function contactKey(idA: string, idB: string) {
  const a = idA.replace(/_[LR]$/, "");
  const b = idB.replace(/_[LR]$/, "");
  const sideA = /_([LR])$/.exec(idA)?.[1];
  const sideB = /_([LR])$/.exec(idB)?.[1];
  return `${a < b ? `${a} ${b}` : `${b} ${a}`}${sideA && sideB && sideA !== sideB ? " crossed" : ""}`;
}

/** The capsules each part of the body is drawn with, as `selfCollisionPairs` names parts; `_` takes the part's side. */
const PART_CAPSULES: Record<string, string[]> = {
  pelvis: ["pelvis", "glutes"],
  abdomen: ["abdomen", "belly"],
  chest: ["chest", "pecs", "back"],
  girdle: ["girdle"],
  head: ["head", "face"],
  neck: ["neck"],
  upperarm: ["upperarm_"],
  armShaft: ["armShaft_"],
  deltoid: ["deltoid_"],
  forearm: ["forearm_"],
  hand: ["hand_", "metacarpals_", "fingers_", "fingersOuter_", "thumb_"],
  thigh: ["thigh_"],
  thighShaft: ["thighShaft_"],
  shank: ["shank_"],
  foot: ["foot_", "toes_"],
};
