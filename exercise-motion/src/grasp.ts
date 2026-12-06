import { Matrix4, Quaternion, Vector3 } from "three";
import { anchorPoint, GRIP_RADIUS, RACK_SHAFT, sideSign, worldPoint, type Body, type Frame, type Side } from "./body";
import type { HandGrip, HandGripConfig, HandleSpec, PerHandGrip } from "./contracts";
import type { Vec3 } from "./math";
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

/**
 * Which way the thumb points along a shaft for a grip style: overhand turns the thumbs toward each other, underhand
 * away from each other, neutral toward the shaft's forward or upward end.
 */
export function thumbAlong(axis: Vector3, style: "overhand" | "underhand" | "neutral", side: Side, out = new Vector3()) {
  out.copy(axis).normalize();
  if (style === "neutral") return out.dot(new Vector3(0, 0.6, 1)) < 0 ? out.negate() : out;
  if (Math.abs(out.x) < 0.5) {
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
    wrist?: number;
    /** Where along the handle the hand sits, from its centre toward `axis`; free when omitted on a long bar. */
    at?: number;
    /** Overhand, underhand or neutral: sets which way the thumb points along the shaft. */
    style?: "overhand" | "underhand" | "neutral";
  } = {},
): Goal[] {
  const { weight = 40, align = 6, wrist = 0.6, style } = options;
  // A surface grip's palm faces the surface whatever holds it; a free bar rolls in the hand.
  const palm = grasp.orient || SURFACE_GRIPS.has(grasp.grip) ? (options.palm ?? 3) : 0;
  const thumb = new Vector3();
  const at = options.at ?? (grasp.handle.length < SHORT_HANDLE ? 0 : undefined);
  if (at !== undefined) grasp.at = at;
  if (grasp.prop && !live) throw new Error(`holdGrasp ${grasp.side}: grasp on prop "${grasp.prop}" needs live prop states`);
  const side = grasp.side;
  const s = sideSign(side);
  const j = body.index[`wrist_${side}`];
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
    ({ frame, q, push }) => {
      const h = resolve(frame, q);
      gripCenter(body, frame, side, grasp.grip, grasp.handle.radius, centre).sub(h.pos);
      const along = centre.dot(h.axis);
      centre.addScaledVector(h.axis, -along);
      push(weight * centre.x);
      push(weight * centre.y);
      push(weight * centre.z);
      push(at === undefined ? 0 : weight * 0.5 * (along - at));
    },
    ({ frame, q, push }) => {
      const h = resolve(frame, q);
      shaft.copy(along0).applyQuaternion(frame.rot[j]);
      if (style) {
        thumbAlong(h.axis, style, side, thumb);
        push(align * (shaft.x - thumb.x));
        push(align * (shaft.y - thumb.y));
        push(align * (shaft.z - thumb.z));
      } else {
        const c = shaft.cross(h.axis);
        push(align * c.x);
        push(align * c.y);
        push(align * c.z);
      }
      facing.set(-s, 0, 0).applyQuaternion(frame.rot[j]);
      push(palm * (facing.x - h.palmNormal.x));
      push(palm * (facing.y - h.palmNormal.y));
      push(palm * (facing.z - h.palmNormal.z));
    },
    ({ angles: a, push }) => {
      push(wrist * a[`wrist_${side}.flex`]);
      push(wrist * a[`wrist_${side}.dev`]);
    },
  ];
}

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
