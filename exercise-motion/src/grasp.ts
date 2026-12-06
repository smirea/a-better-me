import { Matrix4, Quaternion, Vector3 } from "three";
import { anchorPoint, GRIP_RADIUS, RACK_SHAFT, sideSign, worldPoint, type Body, type Frame, type Side } from "./body";
import type { HandGrip, HandGripConfig, HandleSpec, PerHandGrip } from "./contracts";
import { rad, type Vec3 } from "./math";
import type { PropDef, PropState } from "./equipment";
import { canonicalSpec } from "./machines/core";
import type { Goal } from "./solver";

/**
 * One hand holding one handle for the whole rep. The handle is the single source for where the fingers close, how
 * wide they open (its radius) and what QA measures the hand against, so the rendered grip can't drift off the object.
 */
export interface Grasp {
  side: Side;
  /** Prop whose frame `handle` is given in (it moves with the prop); omitted for a handle fixed in the world. */
  prop?: string;
  handle: HandleSpec;
  grip: HandGrip;
  /** True when `handle.palmNormal` is a real facing (a machine handle); a free bar or dumbbell rolls in the hand. */
  orient?: boolean;
  /** Where along the handle the spec asked the hand to sit, recorded by `holdGrasp` for QA to hold it to. */
  at?: number;
}

/** Grips that close the fingers around something or press the palm on it, so the hand needs a grasp to hold. */
export const CLOSING_GRIPS = new Set<HandGrip>([
  "bar",
  "hang",
  "press",
  "neutral",
  "hook",
  "ball-stop",
  "pinch",
  "rack",
  "false",
  "fingers",
  "cup",
  "ball",
  "palm",
]);
/** Grips whose fingers wrap a cylinder centred on the hand's grip anchor, running along `gripShaft`. */
export const CYLINDER_GRIPS = new Set<HandGrip>(["bar", "hang", "press", "neutral", "hook", "rack", "false", "fingers"]);
/**
 * Grips where the palm lies on a surface rather than closing round a shaft: a dumbbell head cupped from below, a
 * ball between the palms, a palm flat on a plate. Their handle's `pos` is the point the palm's centre touches,
 * `palmNormal` points into the object, `axis` is the way the thumb points, and `radius` the object's size.
 */
export const SURFACE_GRIPS = new Set<HandGrip>(["cup", "ball", "palm"]);

export function graspProp(side: Side, prop: string, handle: HandleSpec, grip: HandGrip = handle.grip): Grasp {
  return { side, prop, handle, grip };
}

export function graspWorld(side: Side, handle: HandleSpec, grip: HandGrip = handle.grip): Grasp {
  return { side, handle, grip, orient: true };
}

/** Which way the thumb points along a bar for a grip style: overhand turns the thumbs toward each other, underhand away. */
export function thumbAlong(axis: Vector3, style: "overhand" | "underhand", side: Side, out = new Vector3(), check = true) {
  out.copy(axis).normalize();
  if (check && Math.abs(out.x) < 0.5) {
    throw new Error(`${style} grip needs a bar running side to side; this handle runs (${out.toArray().map((v) => v.toFixed(2)).join(", ")}), so use "neutral"`);
  }
  if (out.x < 0) out.negate();
  return out.multiplyScalar(style === "overhand" ? -sideSign(side) : sideSign(side));
}

const OWN_ANCHOR = new Set<HandGrip>(["press", "rack", "false", "fingers"]);
export const gripAnchor = (grip: HandGrip, side: Side) =>
  `${SURFACE_GRIPS.has(grip) ? "palm" : OWN_ANCHOR.has(grip) ? grip : "grip"}_${side}`;

/**
 * The way a gripped shaft runs through the closed hand, in the wrist's frame: along Z, thumb side first, except in a
 * kettlebell rack, where the handle lies diagonally from the heel of the hand to the web of the thumb.
 */
export function gripShaft(grip: HandGrip, out = new Vector3()) {
  return grip === "rack" ? out.set(...RACK_SHAFT) : out.set(0, 0, 1);
}

const palmOut = new Vector3();
/**
 * Where the axis of a handle of `radius` sits in a closed hand: the grip anchor, pushed out of the palm for thick
 * handles. For a surface grip it is the palm's centre, which touches the handle's `pos`.
 */
export function gripCenter(body: Body, frame: Frame, side: Side, grip: HandGrip, radius: number, out = new Vector3()) {
  const { joint, local } = body.anchors[gripAnchor(grip, side)];
  worldPoint(frame, joint, local, out);
  if (SURFACE_GRIPS.has(grip)) return out;
  palmOut.set(-sideSign(side), 0, 0).applyQuaternion(frame.rot[body.index[`wrist_${side}`]]);
  return out.addScaledVector(palmOut, radius - GRIP_RADIUS);
}

export interface WorldHandle {
  pos: Vector3;
  axis: Vector3;
  palmNormal: Vector3;
}

const innerOf = (prop: PropDef) => ({
  quat: prop.kind === "glb" && prop.quat ? new Quaternion(...prop.quat) : new Quaternion(),
  scale: prop.kind === "glb" ? (prop.scale ?? 1) : 1,
  offset: prop.kind === "glb" && prop.offset ? new Vector3(...prop.offset) : new Vector3(),
});

/** A point given in a prop's GLB frame (a cable eye), in world space, the way the renderer places the GLB. */
export function propPointWorld(prop: PropDef, state: PropState, point: readonly number[]): Vector3 {
  const inner = innerOf(prop);
  return new Vector3(point[0], point[1], point[2])
    .multiplyScalar(inner.scale)
    .applyQuaternion(inner.quat)
    .add(inner.offset)
    .applyQuaternion(new Quaternion(...state.quat))
    .add(new Vector3(...state.pos));
}

/** A prop handle in world space, through the same offset/rotation/scale the renderer applies to the prop's GLB. */
export function propHandleWorld(prop: PropDef, state: PropState, handle: HandleSpec): WorldHandle {
  const local = (v: readonly number[]) => new Vector3(v[0], v[1], v[2]);
  const turn = innerOf(prop).quat.premultiply(new Quaternion(...state.quat));
  return {
    pos: propPointWorld(prop, state, handle.pos),
    axis: local(handle.axis).applyQuaternion(turn).normalize(),
    palmNormal: local(handle.palmNormal).applyQuaternion(turn).normalize(),
  };
}

export function worldHandle(handle: HandleSpec): WorldHandle {
  return {
    pos: new Vector3(...handle.pos),
    axis: new Vector3(...handle.axis).normalize(),
    palmNormal: new Vector3(...handle.palmNormal).normalize(),
  };
}

/** Resolves a grasp's handle for one frame from the props and their states. */
export function graspHandleAt(grasp: Grasp, props: PropDef[], states: PropState[]): WorldHandle {
  if (!grasp.prop) return worldHandle(grasp.handle);
  const i = props.findIndex((p) => p.id === grasp.prop);
  if (i < 0) throw new Error(`grasp ${grasp.side}: unknown prop "${grasp.prop}"`);
  return propHandleWorld(props[i], states[i], grasp.handle);
}

const handleInPropFrame = (prop: PropDef, handle: HandleSpec) =>
  propHandleWorld(prop, { pos: [0, 0, 0], quat: [0, 0, 0, 1] }, handle);

const basis = (x: Vector3, up: Vector3) => {
  const ax = x.clone().normalize();
  const ay = up.clone().addScaledVector(ax, -up.dot(ax));
  if (ay.lengthSq() < 1e-8) ay.set(0, 1, 0).addScaledVector(ax, -ax.y);
  ay.normalize();
  return new Matrix4().makeBasis(ax, ay, ax.clone().cross(ay));
};

/** Where a cable attachment's eye sits in its prop frame, or null for a prop with no eye. */
export function propEye(prop: PropDef): Vector3 | null {
  if (prop.kind !== "glb") return null;
  const eye = canonicalSpec(prop.glbId)?.anchors.points?.eye;
  return eye ? propPointWorld(prop, { pos: [0, 0, 0], quat: [0, 0, 0, 1] }, eye.pos) : null;
}

/**
 * Where a hand-carried prop sits for this frame so each grasped handle lies exactly in its closed hand: one hand sets the
 * prop's whole pose (a dumbbell), two hands set it from their grip centres (a barbell, a lat bar's angled ends). What's
 * left free is the roll about the handle line, which a cable decides when there is one: pass `toward` (the pulley
 * outlet) and the attachment's eye turns to face it. Otherwise the palms decide it, or for palms facing each other the
 * thumbs. Use it as the prop's `propState`; the prop then can't drift out of the fingers.
 */
export function carryProp(
  body: Body,
  frame: Frame,
  prop: PropDef,
  grasps: Grasp[],
  options: {
    toward?: Vector3 | readonly [number, number, number];
    /**
     * Where a kettlebell's bell sits: hanging under the handle (default), straight up over it (a bottoms-up goblet
     * by the horns), up over the fist along the forearm (a bottoms-up press), or on the back of the forearm (rack).
     */
    bell?: KettlebellBell;
  } = {},
): PropState {
  const held = grasps.filter((g) => g.prop === prop.id);
  if (held.length === 0 || held.length > 2) throw new Error(`carryProp ${prop.id}: needs one or two grasps on it, got ${held.length}`);
  const wrist = (g: Grasp) => frame.rot[body.index[`wrist_${g.side}`]];
  const centres = held.map((g) => gripCenter(body, frame, g.side, g.grip, g.handle.radius));
  const palms = held.map((g) => new Vector3(-sideSign(g.side), 0, 0).applyQuaternion(wrist(g)));
  const thumbs = held.map((g) => gripShaft(g.grip).applyQuaternion(wrist(g)));
  const local = held.map((g) => handleInPropFrame(prop, g.handle));
  let worldX: Vector3;
  let worldAt: Vector3;
  let localX: Vector3;
  let localAt: Vector3;
  let worldUp: Vector3;
  let localUp: Vector3;
  if (held.length === 1) {
    worldX = thumbs[0];
    worldAt = centres[0];
    localX = local[0].axis;
    localAt = local[0].pos;
    worldUp = palms[0];
    localUp = local[0].palmNormal;
  } else {
    const [a, b] = held[0].side === "L" ? [0, 1] : [1, 0];
    const span = centres[a].distanceTo(centres[b]);
    if (span < 1e-4) throw new Error(`carryProp ${prop.id}: both hands hold it at one point; give each its own handle`);
    // One straight handle under both hands: place them symmetrically about its centre, left hand toward +axis.
    const same = held[0].handle === held[1].handle || local[a].pos.distanceTo(local[b].pos) < 1e-6;
    const la = same ? local[a].pos.clone().addScaledVector(local[a].axis, span / 2) : local[a].pos;
    const lb = same ? local[b].pos.clone().addScaledVector(local[b].axis, -span / 2) : local[b].pos;
    worldX = centres[a].clone().sub(centres[b]).normalize();
    worldAt = centres[a].clone().add(centres[b]).multiplyScalar(0.5);
    localX = la.clone().sub(lb).normalize();
    localAt = la.clone().add(lb).multiplyScalar(0.5);
    worldUp = palms[0].clone().add(palms[1]);
    localUp = local[0].palmNormal.clone().add(local[1].palmNormal);
    const across = (v: Vector3, x: Vector3) => v.clone().addScaledVector(x, -v.dot(x)).length();
    if (across(worldUp, worldX) < 0.5 || across(localUp, localX) < 0.5) {
      // Palms facing each other say nothing about roll; the thumbs, running along the handles, do.
      worldUp = thumbs[0].clone().add(thumbs[1]);
      localUp = local[0].axis.clone().add(local[1].axis);
    }
  }
  const kind = prop.kind === "glb" ? prop.glbId.replace(/^machines\//, "") : "";
  if (!options.toward && propEye(prop)) {
    throw new Error(`carryProp ${prop.id}: a cable attachment hangs from its cable; pass toward (the pulley outlet)`);
  }
  if (options.bell && kind !== "prop-kettlebell") throw new Error(`carryProp ${prop.id}: bell is for a kettlebell`);
  if (kind === "prop-kettlebell") {
    // The bell sits where the hold puts it, whatever the palm does: below the handle unless told otherwise.
    const bell = options.bell ?? "hangs";
    const hand = wrist(held[0]);
    const s = sideSign(held[0].side);
    if (bell !== "hangs" && bell !== "inverted" && held.length !== 1) {
      throw new Error(`carryProp ${prop.id}: a ${bell} kettlebell sits in one hand`);
    }
    worldUp =
      bell === "hangs"
        ? new Vector3(0, 1, 0)
        : bell === "inverted"
          ? new Vector3(0, -1, 0)
          : bell === "fist"
            ? new Vector3(0, 1, 0).applyQuaternion(hand)
            : new Vector3(-s, -0.35, 0).normalize().applyQuaternion(hand);
    localUp = new Vector3(0, 1, 0);
  }
  if (options.toward) {
    const eye = propEye(prop);
    if (!eye) throw new Error(`carryProp ${prop.id}: toward needs a prop with a cable eye`);
    const target = options.toward instanceof Vector3 ? options.toward : new Vector3(...options.toward);
    worldUp = target.clone().sub(worldAt);
    localUp = eye.clone().sub(localAt);
  }
  const world = basis(worldX, worldUp).setPosition(worldAt);
  const inner = basis(localX, localUp).setPosition(localAt);
  const m = world.multiply(inner.invert());
  const pos = new Vector3();
  const quat = new Quaternion();
  m.decompose(pos, quat, new Vector3());
  return { pos: [pos.x, pos.y, pos.z], quat: [quat.x, quat.y, quat.z, quat.w] };
}

export type KettlebellBell = "hangs" | "inverted" | "fist" | "rack";

/**
 * Handles for props that have none of their own, in the prop's frame. Each needs the prop's own anchor to replace it
 * once the prop agents add one; until then these place it from the prop's measurements.
 */
export const handles = {
  /**
   * A plate pinched at its rim, fingers on one face and the thumb on the other, `angle` degrees round from the
   * plate's +Z toward +Y (a plate's disc axis is its local X). `face` is the face the fingers lie on (+1 is +X).
   * Expects `rim_*` handles on `prop-plate-*`: 0.85 r out, axis tangent to the rim, radius half the thickness.
   */
  plateRim(radius: number, thickness: number, angle: number, face: 1 | -1 = 1): HandleSpec {
    const a = (angle * Math.PI) / 180;
    return {
      pos: [0, 0.85 * radius * Math.sin(a), 0.85 * radius * Math.cos(a)],
      axis: [0, Math.cos(a), -Math.sin(a)],
      palmNormal: [-face, 0, 0],
      radius: thickness / 2,
      length: 0,
      grip: "pinch",
    };
  },
  /** A palm flat on a plate's face at `(y, z)`, thumb along `thumb`: a plate hugged to the chest or pressed out. */
  plateFace(thickness: number, at: [number, number], face: 1 | -1, thumb: Vec3): HandleSpec {
    return { pos: [(face * thickness) / 2, at[0], at[1]], axis: thumb, palmNormal: [-face, 0, 0], radius: 0, length: 0, grip: "palm" };
  },
  /**
   * A kettlebell's horn, the upright side of its handle, held from outside (`side` +1 is the +X horn). Expects
   * `horn_L/R` on `prop-kettlebell` at (±0.063, -0.025, 0), axis +Y, radius 0.016.
   */
  kettlebellHorn(side: 1 | -1): HandleSpec {
    return { pos: [side * 0.063, -0.025, 0], axis: [0, 1, 0], palmNormal: [-side, 0, 0], radius: 0.016, length: 0.05, grip: "neutral" };
  },
  /**
   * A palm cupped under a dumbbell head, on the face toward the handle, `z` either side of it (a goblet hold, or
   * both hands under one head overhead). `head` picks the +X or -X head. Expects `head_*` on `prop-dumbbell` at
   * (±handleLength / 2, 0, 0), palm normal ±X, radius the head's.
   */
  dumbbellHead(handleLength: number, headRadius: number, head: 1 | -1, z: number): HandleSpec {
    return { pos: [(head * handleLength) / 2, 0, z], axis: [0, 1, 0], palmNormal: [head, 0, 0], radius: headRadius, length: 0, grip: "cup" };
  },
  /** A palm on a ball of `radius` about the prop's origin, at unit direction `at`, thumb along `thumb`. */
  ball(radius: number, at: Vec3, thumb: Vec3): HandleSpec {
    const n = new Vector3(...at).normalize();
    return {
      pos: [n.x * radius, n.y * radius, n.z * radius],
      axis: thumb,
      palmNormal: [-n.x, -n.y, -n.z],
      radius,
      length: 0,
      grip: "ball",
    };
  },
  /** The same handle thickened by a fat-grip sleeve (2.25 in across by default). */
  fat(handle: HandleSpec, radius = 0.0286): HandleSpec {
    return { ...handle, radius };
  },
  /** A towel slung over a bar at `over`, its end hanging `drop` below to a neutral grip, as a rolled towel is thick. */
  towel(over: Vec3, drop = 0.22, radius = 0.02, palmNormal: Vec3 = [0, 0, -1]): HandleSpec {
    return { pos: [over[0], over[1] - drop, over[2]], axis: [0, 1, 0], palmNormal, radius, length: 0.2, grip: "neutral" };
  },
};

/**
 * Keeps two hands on one carried prop as far apart as its two handles are (a lat bar's angled ends, a trap bar), so
 * `carryProp` can seat both exactly.
 */
export function keepGraspSpan(body: Body, a: Grasp, b: Grasp, prop: PropDef, weight = 30): Goal {
  const span = handleInPropFrame(prop, a.handle).pos.distanceTo(handleInPropFrame(prop, b.handle).pos);
  const pa = new Vector3();
  const pb = new Vector3();
  return ({ frame, push }) => {
    gripCenter(body, frame, a.side, a.grip, a.handle.radius, pa);
    gripCenter(body, frame, b.side, b.grip, b.handle.radius, pb);
    push(weight * (pa.distanceTo(pb) - span));
  };
}

/** A moving machine node, as the hidden prop that stands in for it, and where it was when the anchors were read. */
export interface Carrier {
  prop: string;
  bind: PropState;
}

const stateMatrix = (s: PropState, out = new Matrix4()) =>
  out.compose(new Vector3(...s.pos), new Quaternion(...s.quat), new Vector3(1, 1, 1));

/**
 * How far a carrier has moved from its bind state, as a world transform, for a candidate pose: apply it to anything
 * read off the machine (a footplate target) to keep it on the moving part.
 */
export function carried(carrier: Carrier, live: LiveProps): (frame: Frame, q: Float64Array) => Matrix4 {
  const inverseBind = stateMatrix(carrier.bind).invert();
  const out = new Matrix4();
  return (frame, q) => {
    const { props, states } = live(frame, q);
    const i = props.findIndex((p) => p.id === carrier.prop);
    if (i < 0) throw new Error(`carried: no prop "${carrier.prop}"; is the machine driven?`);
    return stateMatrix(states[i], out).multiply(inverseBind);
  };
}

/** Live prop states for a candidate pose, so goals can track equipment that moves with the solve (a sled, a lever). */
export type LiveProps = (frame: Frame, q: Float64Array) => { props: PropDef[]; states: PropState[] };

/** A handle shorter than this, in metres, has one place for the hand, its centre unless `at` says otherwise; a longer one is a bar. */
export const SHORT_HANDLE = 0.3;

/**
 * Puts the hand on its grasped handle: the handle's axis through the grip centre, the wrist's Z along the shaft and
 * the palm facing `palmNormal`. A handle on a moving prop is tracked through `live`.
 */
export function holdGrasp(
  body: Body,
  grasp: Grasp,
  live?: LiveProps,
  options: {
    weight?: number;
    align?: number;
    palm?: number;
    /** Where along the handle the hand sits, from its centre toward `axis`; free when omitted on a long bar. */
    at?: number;
    /**
     * Overhand or underhand sets which way the thumb points along a bar. A neutral grip's thumb follows from the palm
     * and the arm: a world rule ("toward the forward or upper end") pointed it at the feet of a lifter lying on a
     * sled and away from the face of one racking a log, and a straight wrist then moved the whole body to obey.
     */
    style?: "overhand" | "underhand" | "neutral";
  } = {},
): Goal[] {
  const { weight = 40, align = 6 } = options;
  const style = options.style === "neutral" ? undefined : options.style;
  const neutral = options.style === "neutral";
  // A surface grip's palm faces the surface whatever holds it; a free bar rolls in the hand.
  const palm = grasp.orient || SURFACE_GRIPS.has(grasp.grip) ? (options.palm ?? 3) : 0;
  const surface = SURFACE_GRIPS.has(grasp.grip);
  const thumb = new Vector3();
  const elToH = new Vector3();
  // Checked once on the handle as it is built; a carried bar can swing end-on in a trial step of the solve.
  if (style && !grasp.prop) thumbAlong(new Vector3(...grasp.handle.axis), style, grasp.side);
  const at = options.at ?? (grasp.handle.length < SHORT_HANDLE ? 0 : undefined);
  if (at !== undefined) grasp.at = at;
  // A hand on a bar finds its own spot near the mark the spec gives; a short handle has room for the hand and no more.
  const placeGives = grasp.handle.length < SHORT_HANDLE ? ON_HANDLE : ON_BAR;
  if (grasp.prop && !live) throw new Error(`holdGrasp ${grasp.side}: grasp on prop "${grasp.prop}" needs live prop states`);
  const side = grasp.side;
  const s = sideSign(side);
  const j = body.index[`wrist_${side}`];
  const elbowIdx = body.index[`elbow_${side}`];
  const centre = new Vector3();
  const shaft = new Vector3();
  const along0 = gripShaft(grasp.grip);
  const facing = new Vector3();
  const fixed = grasp.prop ? null : worldHandle(grasp.handle);
  const resolve = (frame: Frame, q: Float64Array) => {
    if (fixed) return fixed;
    const { props, states } = live!(frame, q);
    return graspHandleAt(grasp, props, states);
  };
  return [
    ({ frame, q, posed, push }) => {
      const h = resolve(frame, q);
      gripCenter(body, frame, side, grasp.grip, grasp.handle.radius, centre).sub(h.pos);
      const along = centre.dot(h.axis);
      centre.addScaledVector(h.axis, -along);
      push(weight * centre.x);
      push(weight * centre.y);
      push(weight * centre.z);
      // In effort-posed reps the fingers stay closed on the handle whatever else the pose wants: off it by more than
      // soft tissue gives, the grasp outweighs any wrist, roll or effort the miss would save. Hand-posed reps (sled
      // machines) balance pads at weight 30–40 and solve each frame independently, so a 1000/m radial cliff stalls LM
      // and lifts the body off its pads; their own linear `weight` already holds the hand on its handle.
      push(posed ? 0 : ON_HANDLE_STIFF * Math.max(0, centre.length() - ON_HANDLE));
      if (at === undefined) return push(0), push(0);
      push(weight * 0.5 * (along - at));
      push(posed ? 0 : (ON_HANDLE_STIFF / 2) * Math.sign(along - at) * Math.max(0, Math.abs(along - at) - placeGives));
    },
    ({ frame, q, push }) => {
      const h = resolve(frame, q);
      shaft.copy(along0).applyQuaternion(frame.rot[j]);
      // A fist holds its handle a little across the palm at no cost; further, the handle leaves the fingers' crease. The
      // first 10° past that cost twice the wrist's slope: where the arm can't line the forearm up with a handle, a real
      // wrist deviates and the handle stays in the crease. As stiff as the wrist, hands turned 27° across chest-press
      // handles instead. Beyond, the slope eases so a hand tried the wrong way round its bar still turns back.
      let across: number;
      if (style) {
        across = Math.acos(Math.max(-1, Math.min(1, shaft.dot(thumbAlong(h.axis, style, side, thumb, false)))));
      } else if (neutral && palm > 0 && !surface) {
        // With thumb along t (±axis) and palm facing palmNormal, the forearm-to-hand direction is s * (t × palmNormal).
        // Pick the sign of h.axis that points from elbow to handle so a prone/supine seed cannot lock the hand upside-down.
        thumb.copy(h.axis).cross(h.palmNormal).multiplyScalar(s);
        const dir = elToH.subVectors(h.pos, frame.pos[elbowIdx]).dot(thumb);
        thumb.copy(h.axis).multiplyScalar(dir < 0 ? -1 : 1);
        across = Math.acos(Math.max(-1, Math.min(1, shaft.dot(thumb))));
      } else {
        across = Math.asin(Math.min(1, shaft.cross(h.axis).length()));
      }
      push(align * 0.2 * across);
      const past = Math.max(0, across - rad(HANDLE_ACROSS));
      push(GRASP_STEEP * past + GRASP_STEEP * Math.min(past, rad(10)));
      facing.set(-s, 0, 0).applyQuaternion(frame.rot[j]);
      if (surface) {
        push(palm * (facing.x - h.palmNormal.x));
        push(palm * (facing.y - h.palmNormal.y));
        push(palm * (facing.z - h.palmNormal.z));
        return;
      }
      if (!palm) return;
      // Fingers wrap a fixed handle at any roll inside a band about the way it is held, which leaves the arm its say.
      const roll = rollAbout(h.axis, h.palmNormal, facing);
      push(palm * 0.2 * roll);
      push(GRASP_STEEP * Math.sign(roll) * Math.max(0, Math.abs(roll) - rad(HANDLE_ROLL)));
    },
  ];
}

/** How far a hand may hold its handle across the fist's crease, in degrees, before it costs: fists grip obliquely. */
export const HANDLE_ACROSS = 8;
/** How far a hand may roll round a fixed handle from the way it is held, in degrees, before it costs. */
export const HANDLE_ROLL = 35;
/** How far, in metres, a closed hand gives on its handle before the grasp stiffens, and what a metre past it costs. */
const ON_HANDLE = 0.003;
const ON_HANDLE_STIFF = 1000;
/** How far, in metres, a hand on a bar may sit from the spec's `at` before that stiffens (QA's `gripPlace` allows 2 cm). */
const ON_BAR = 0.015;
/**
 * What a radian past a grasp's free band costs (a handle across the fist, a hand rolled round a fixed handle). Kept
 * under the solver's joint-limit weight: steeper, a trial pose with a hand turned the wrong way round its bar got out
 * by bending the elbow 98° backward rather than through the grasp.
 */
const GRASP_STEEP = 20;


const rollA = new Vector3();
const rollB = new Vector3();
/** The signed angle about `axis` from `from` to `to`, both taken square to the axis. */
function rollAbout(axis: Vector3, from: Vector3, to: Vector3) {
  rollA.copy(from).addScaledVector(axis, -from.dot(axis));
  rollB.copy(to).addScaledVector(axis, -to.dot(axis));
  return Math.atan2(rollA.clone().cross(rollB).dot(axis), rollA.dot(rollB));
}

/**
 * How far a wrist holding a loaded handle bends before it costs, in degrees: inside this a lifter's wrist is straight.
 * Past it the cost climbs steeply, so the arm behind the hand turns until the forearm lines up with the handle and
 * the load, as a lifter puts the elbows under a pressed bar and the forearms along a cable. `QUALITY_LIMITS` allows
 * 25° and 15°; the free band sits well inside them so a rep that answers to other goals as well still passes.
 */
export const WRIST_FREE = { flex: 10, dev: 8 };
/** What a radian of wrist bend past `WRIST_FREE` costs, against muscle effort (3 for a muscle flat out). */
const WRIST_STEEP = 20;
/** Grips that set the wrist themselves: over the bar (a false grip), or a palm laid on a surface the hold bends it to. */
const WRIST_SET_BY_GRIP = new Set<HandGrip>(["false", "cup", "palm", "ball"]);

/**
 * Every grasped hand keeps its wrist straight under the load: free inside `WRIST_FREE`, steep past it. Added for each
 * grasp by the solve itself, so a spec states only an exception: a grip that bends the wrist by design is skipped,
 * and a cue that asks for a bent wrist is a range that outweighs this. `posed` is a rep posed from hints rather than by
 * least effort (the sled machines), whose goals weigh a centimetre off a pad about as `WRIST_STEEP` weighs a degree:
 * there the slope is `POSED_WRIST_STEEP`, and a hand on a fixed handle with nothing loaded on it only steadies the
 * lifter, as QA judges it, so it gets `BRACING_WRIST_FREE`. In a least-effort rep the same hand hangs or pushes the
 * body (a pull-up, a dip) and keeps `WRIST_FREE`.
 */
export function straightWrists(
  body: Body,
  grasps: Grasp[],
  grips: PerHandGrip | undefined,
  { loadAnchors, posed }: { loadAnchors: string[]; posed: boolean },
): Goal[] {
  const handLoaded = (side: Side) => loadAnchors.some((anchor) => HAND_ANCHOR.test(anchor) && anchor.endsWith(`_${side}`));
  const held = grasps
    .filter((grasp) => !WRIST_SET_BY_GRIP.has(grasp.grip))
    .map((grasp) => ({ side: grasp.side, free: posed && !grasp.prop && !handLoaded(grasp.side) ? BRACING_WRIST_FREE : WRIST_FREE }));
  // A hand left hanging sits straight too, with the slack a relaxed wrist has; least effort alone let one flop 68°.
  const relaxed = (["L", "R"] as const).filter((side) => grips?.[side] === "relaxed").map((side) => ({ side, free: RELAXED_WRIST_FREE }));
  const steep = posed ? POSED_WRIST_STEEP : WRIST_STEEP;
  const gentle = steep / WRIST_STEEP;
  return [...held, ...relaxed].map(({ side, free }) => {
    const flex = `wrist_${side}.flex`;
    const dev = `wrist_${side}.dev`;
    const pron = `forearm_${side}.pron`;
    const relaxedHand = free === RELAXED_WRIST_FREE;
    return ({ angles: a, push }) => {
      push(gentle * a[flex]);
      push(gentle * a[dev]);
      push(steep * outside(a[flex], free.flex));
      push(steep * outside(a[dev], free.dev));
      // Nothing turns an empty hand's forearm, so least effort let it wander 60° through a calf raise.
      push(relaxedHand ? gentle * RELAXED_PRON * outside(a[pron], RELAXED_PRON_FREE) : 0);
    };
  });
}

const HAND_ANCHOR = /^(grip|press|rack|false|fingers|palm)_[LR]$/;
/** How far a wrist that only steadies the lifter on a fixed handle bends before it costs (QA allows 45° and 30°). */
const BRACING_WRIST_FREE = { flex: 35, dev: 22 };
/**
 * `WRIST_STEEP` for a hand-posed rep. At 20 a 45° leg press lifted the pelvis 7 cm off its seat and locked the elbows
 * to straighten a wrist the hints had bent 20° on a handle that only steadies it.
 */
const POSED_WRIST_STEEP = 3;

/** How far an empty hand's forearm turns from palm-in before it costs, in degrees, and what a radian past it costs. */
const RELAXED_PRON_FREE = 30;
const RELAXED_PRON = 5;

/** How far a relaxed, empty hand's wrist hangs off straight before it costs, in degrees (QA allows 45° and 30°). */
const RELAXED_WRIST_FREE = { flex: 20, dev: 12 };

/** How far `value` (radians) lies outside ±`free` degrees, signed. */
export const outside = (value: number, free: number) => Math.sign(value) * Math.max(0, Math.abs(value) - rad(free));

/**
 * The finger pose for each hand: the grasped handle's grip and radius, or the author's grip for a free hand. Throws on
 * a closed hand that holds nothing, or a grasped hand given a different grip than its grasp.
 */
export function resolveGrips(id: string, grasps: Grasp[], authored?: HandGripConfig): PerHandGrip {
  const sides: Side[] = ["L", "R"];
  const authoredFor = (side: Side): HandGrip | undefined =>
    authored === undefined ? undefined : typeof authored === "string" ? authored : authored[side];
  const out = { L: "relaxed", R: "relaxed" } as PerHandGrip;
  for (const side of sides) {
    const held = grasps.filter((g) => g.side === side);
    if (held.length > 1) throw new Error(`${id}: hand ${side} has ${held.length} grasps; one hand holds one handle`);
    const want = authoredFor(side);
    const grasp = held[0];
    if (grasp && !CLOSING_GRIPS.has(grasp.grip)) {
      throw new Error(`${id}: hand ${side} grasps a handle with "${grasp.grip}", which doesn't close; use ${[...CLOSING_GRIPS].join(", ")}`);
    }
    if (grasp) {
      if (want && want !== grasp.grip) {
        throw new Error(`${id}: hand ${side} grips "${want}" but its grasp uses "${grasp.grip}"; set the grip on the grasp`);
      }
      out[side] = grasp.grip;
      out[side === "L" ? "radiusL" : "radiusR"] = grasp.handle.radius;
    } else if (want) {
      if (CLOSING_GRIPS.has(want)) {
        throw new Error(
          `${id}: hand ${side} closes into "${want}" around nothing; declare what it holds with a grasp (machine.grasp / graspProp)`,
        );
      }
      out[side] = want;
    }
  }
  return out;
}

/** Shared by QA: the hand anchor a contact report names for a grasp. */
export function graspAnchorPoint(body: Body, frame: Frame, grasp: Grasp) {
  return anchorPoint(body, frame, gripAnchor(grasp.grip, grasp.side));
}
