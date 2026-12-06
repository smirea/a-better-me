import { Vector3 } from "three";
import { anchorPoint, angles, centerOfMass, continuousTurns, fk, interpolatePose, makePose, newFrame, type Body, type Frame, type PoseHints } from "./body";
import { pathCourse } from "./effort";
import type { Built, Contact, Ease, ExerciseSpec, Phase, ScheduledTouch, Touch } from "./exercise";
import { lerp, minJerk } from "./math";
import { limbOf } from "./schedule";
import { solve, solvePath, type Goal, type Obstacle, type PathOptions, type SolveOptions } from "./solver";

/** Gravity, in m/s², for the fall of a flight. */
const G = 9.81;
/** A part of the rep is posed at one knot for about every this many seconds of it. */
const KNOT_SPACING = 0.15;
/** The fewest knots between two keys, and the most. */
const MIN_KNOTS = 2;
const MAX_KNOTS = 9;
/** A flight is posed at no fewer knots than this, so its arc is drawn and not cut across. */
const FLIGHT_KNOTS = 4;
/** Less change than this in a part's progress, in its own units, and the part follows the blend of its keys instead. */
const PROGRESS_SPAN = 0.015;
/** What a radian off the blend of its two keys costs a knot whose part has no progress to follow. */
const BLEND = 2;
/** How many times the knots between keys are relaxed toward their neighbours at most. */
const RELAXATIONS = 14;
const SETTLED = 0.01;
/**
 * What a metre off its path through the air costs a lifted foot or hand. At 60 a lunge's rear foot lagged 36 cm behind
 * its path two-thirds through the step and was snapped down onto its landing in the last frames.
 */
const SWING = 300;
/** What a metre off where it landed costs a foot or hand that stays down. */
const STAY = 400;
/** What a metre off its fall costs the centre of mass in flight: the fall is physics, not a preference. */
const FALL = 400;
/**
 * What a radian past the farther of its part's two keys costs a joint between them, beyond a margin of a couple of
 * degrees: least effort otherwise lifts a resting shoulder or tips a wrist mid-part and sets it back by the key, which
 * reads as the joint changing its mind. A foot or hand on its way through the air is exempt: its leg or arm folds
 * past both ends to clear the floor.
 */
const BETWEEN = 100;
const BETWEEN_MARGIN = 0.035;
/** More angles than a body has, so a bound's residual count never changes. */
/** How far past both its keys the pelvis may move across the floor in a part, in metres. */
const ROOT_MARGIN = 0.01;
const MAX_BOUNDED = 256;
/** Below this elevation, in radians, a shoulder's plane says little and is not bounded. */
const PLANE_DEFINED = 0.6;
/** A foot clears the higher of its two rests by this much halfway through a step, unless its touch says otherwise. */
const LIFT = 0.06;
/** The travel to a key and the pause at it, unless the waypoint gives them. */
const DURATION = 1.2;
const HOLD = 0.15;

const EASES: Record<Ease, (u: number) => number> = {
  smooth: minJerk,
  linear: (u) => u,
  in: (u) => u * u,
  out: (u) => 1 - (1 - u) * (1 - u),
};

/** The time, as a share of the part, at which its ease reaches `x` of the way. */
function easeInverse(ease: (u: number) => number, x: number) {
  let lo = 0;
  let hi = 1;
  for (let step = 0; step < 40; step++) {
    const mid = (lo + hi) / 2;
    if (ease(mid) < x) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

const catmullRom = (p0: number, p1: number, p2: number, p3: number, t: number) =>
  0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);

/**
 * Writes each ball joint's rotation as the shortest rotation vector, in place. A joint nothing loads, such as the
 * neck's turn, winds its vector through whole turns from one solve to the next, which is the same pose but blends
 * and splines between knots into a head that spins.
 */
function shortest(body: Body, pose: Float64Array) {
  for (const joint of body.joints) {
    if (joint.kind !== "ball") continue;
    const d = joint.dofStart;
    const angle = Math.hypot(pose[d], pose[d + 1], pose[d + 2]);
    if (angle <= Math.PI) continue;
    let wrapped = angle % (2 * Math.PI);
    if (wrapped > Math.PI) wrapped -= 2 * Math.PI;
    const scale = wrapped / angle;
    pose[d] *= scale;
    pose[d + 1] *= scale;
    pose[d + 2] *= scale;
  }
  return pose;
}

/** What the timeline needs from the solve set up in `generate`. */
export interface TimelineKit {
  body: Body;
  spec: ExerciseSpec;
  built: Built;
  /** Body degrees of freedom; the extras follow. */
  n: number;
  laterality: string;
  selfPairs: [number, number, number][];
  obstacles: Obstacle[];
  movingObstacles?: SolveOptions["movingObstacles"];
  /** Solves a key pose from its hints with the given goals and the goals every pose of this contact set answers to. */
  solveKey: (hints: PoseHints, goals: Goal[], extras: number[], label: string, seed: Float64Array | undefined, pose: Goal[]) => Float64Array;
  /** `solve`, started again until it stops finding anything, and tried from the other seeds too. */
  settle: (seed: Float64Array, options: SolveOptions, others?: Float64Array[]) => Float64Array;
  /**
   * What every pose answers to while `contacts` carry the lifter, or in the air (`null`): balance and effort among
   * them. Without contacts (`undefined`), what every pose of the spec answers to.
   */
  poseGoals: (contacts: Contact[] | null | undefined) => Goal[];
  /** The joint-solve's neutral posture over these keys, two-sided or not. */
  neutral: (keys: Float64Array[], bilateral: boolean) => Goal;
  /** What the finished path holds at one value: the spec's `steady` reads and each hand's place along a bar. */
  held: (probe: Float64Array) => NonNullable<PathOptions["held"]>;
  /** `reads` as the path holds steady ones, weighted by how fast each moves with the joints near `probe`. */
  steadyHeld: (probe: Float64Array, reads: ((frame: Frame) => number)[]) => NonNullable<PathOptions["held"]>;
  /** The stiffness-weighted pull toward a prior, for a rep not posed by effort. */
  driven: Float64Array;
  /** The path-solve weights: bend at a knot, hold at a knot, hold at a key. */
  bend: Float64Array;
  anchored: Float64Array;
  anchoredKey: Float64Array;
  /** The relaxing's pull toward the neighbours' midpoint, and a growing knot's toward the one before it. */
  smooth: Float64Array;
  loose: Float64Array;
  /** What the spec holds steady (`Built.steady`), and what a unit off it costs while the path relaxes. */
  steady: ((frame: Frame) => number)[];
  steadyWeight: number;
  /** What a unit off its share of a part's progress costs a knot. */
  taskWeight: number;
  effort: boolean;
}

export interface TimelineRep {
  poses: Float64Array[];
  s: number[];
  phases: Phase[];
  start: Float64Array;
  end: Float64Array;
  touches?: ScheduledTouch[];
  flight?: [number, number][];
}

interface Part {
  from: number;
  to: number;
  duration: number;
  hold: number;
  ease: (u: number) => number;
  flight: boolean;
  /** Touches down all the way through. */
  down: Set<string>;
  knots: number;
  /** Index of its first key in the knot list. */
  first: number;
}

/**
 * Poses and times a rep of several keys (`Built.waypoints`): each key from its hints and goals, with the contacts it
 * names, then the knots between keys by least effort with the contacts down through that part, then the whole path
 * in one solve, so a rep of several parts is as finished as one of two. Feet and hands in the air follow a path from
 * where they left to where they land, and a flight's centre of mass falls freely.
 */
export function waypointRep(kit: TimelineKit): TimelineRep {
  const { body, built, spec, n } = kit;
  const solveKey: TimelineKit["solveKey"] = (...args) => shortest(body, kit.solveKey(...args));
  const settle: TimelineKit["settle"] = (...args) => shortest(body, kit.settle(...args));
  const waypoints = built.waypoints!;
  const touches = built.touches ?? [];
  const byName = new Map(touches.map((touch) => [touch.name, touch]));
  if (byName.size !== touches.length) throw new Error(`${spec.id}: two touches share a name`);
  const loopMode = built.loopMode ?? "cycle";
  if (built.travel && loopMode !== "cycle") throw new Error(`${spec.id}: a rep that travels has to cycle`);
  const keyCount = waypoints.length;
  const downAt = waypoints.map((wp, k) => {
    for (const name of wp.touching ?? []) if (!byName.has(name)) throw new Error(`${spec.id}: waypoint ${k} touches unknown "${name}"`);
    return new Set(wp.touching ?? touches.map((touch) => touch.name));
  });
  for (const touch of touches)
    if (!downAt.some((down) => down.has(touch.name))) throw new Error(`${spec.id}: touch "${touch.name}" is never down`);
  if (waypoints[0].flight && loopMode !== "cycle") throw new Error(`${spec.id}: waypoint 0 has nothing to fly from`);

  const partCount = loopMode === "cycle" ? keyCount : keyCount - 1;
  const parts: Part[] = [];
  let knotIndex = 0;
  for (let p = 0; p < partCount; p++) {
    const to = (p + 1) % keyCount;
    const wp = waypoints[to];
    const duration = wp.duration ?? DURATION;
    if (!(duration > 0)) throw new Error(`${spec.id}: waypoint ${to} needs a positive duration`);
    const flight = wp.flight ?? false;
    if (flight && wp.ease && wp.ease !== "linear") throw new Error(`${spec.id}: waypoint ${to} is a flight, which keeps one pace`);
    const knots = Math.min(MAX_KNOTS, Math.max(flight ? FLIGHT_KNOTS : MIN_KNOTS, Math.round(duration / KNOT_SPACING)));
    parts.push({
      from: p,
      to,
      duration,
      hold: wp.hold ?? HOLD,
      ease: EASES[flight ? "linear" : (wp.ease ?? "smooth")],
      flight,
      down: flight ? new Set() : new Set([...downAt[p]].filter((name) => downAt[to].has(name))),
      knots,
      first: knotIndex,
    });
    knotIndex += knots + 1;
  }
  // Knot list: each key followed by its part's inner knots, and for a pingpong the last key closing it.
  const keyKnot = waypoints.map((_, k) => (k < partCount ? parts[k].first : knotIndex));
  const knotTotal = loopMode === "cycle" ? knotIndex : knotIndex + 1;
  const partOfKnot = (i: number) => parts.find((part) => i > part.first && i <= part.first + part.knots)!;

  // Touches on the same anchors belong to one foot or hand, which is in the air only while none of them is down: a
  // foot rolling from flat onto its toes never leaves the floor.
  const anchorsOf = (touch: Touch) => touch.required.map((contact) => contact.anchor);
  const kin = new Map(
    touches.map((touch) => [
      touch.name,
      touches.filter((other) => anchorsOf(other).some((anchor) => anchorsOf(touch).includes(anchor))).map((other) => other.name),
    ]),
  );
  const anyDown = (names: string[], down: Set<string>) => names.some((name) => down.has(name));
  // What carries the lifter at a key: the feet and hands that stay down both arriving and leaving, and the spec's own
  // contacts, so a step's weight shifts onto the standing foot before the other lifts. Where none of those is down, the
  // key's own contacts.
  const arriving = (k: number) => (k === 0 ? (loopMode === "cycle" ? parts[partCount - 1] : null) : parts[k - 1]);
  const leaving = (k: number) => (k < partCount ? parts[k] : null);
  const baseAt = (k: number) => {
    const sides = [arriving(k), leaving(k)].filter((part): part is Part => part !== null);
    const shared = [...downAt[k]].filter((name) => sides.every((part) => anyDown(kin.get(name)!, part.down)));
    return shared.length || built.support.contacts?.length ? shared : [...downAt[k]];
  };
  // A rep without touches keeps the spec's own contacts all through, as a two-key rep does.
  const contactsOf = (names: Iterable<string>) => {
    if (!touches.length) return undefined;
    const contacts = [...(built.support.contacts ?? []), ...[...names].flatMap((name) => byName.get(name)!.contacts)];
    return contacts.length ? contacts : null;
  };
  const touchGoals = (names: Iterable<string>) => [...names].flatMap((name) => byName.get(name)!.goals);

  // When each key and knot plays, in seconds from the start of the loop.
  const keyTime = new Float64Array(keyCount + 1);
  for (let p = 0; p < partCount; p++) keyTime[p + 1] = keyTime[p] + parts[p].duration + parts[p].hold;
  const loopTime = keyTime[partCount];
  const timeOfKnot = (i: number) => {
    if (i >= knotTotal) return loopTime;
    const key = keyKnot.indexOf(i);
    if (key >= 0) return keyTime[key];
    const part = partOfKnot(i);
    return keyTime[part.from] + part.duration * easeInverse(part.ease, (i - part.first) / (part.knots + 1));
  };
  const travel = new Vector3(...(built.travel ?? [0, 0, 0]));
  /** A pose moved along the floor by `loops` of the rep's travel. */
  const moved = (pose: Float64Array, loops: number) => {
    const out = Float64Array.from(pose);
    out[0] += travel.x * loops;
    out[1] += travel.y * loops;
    out[2] += travel.z * loops;
    return out;
  };

  const scratch = newFrame(body);
  const point = new Vector3();

  /** What holds through `part`, and so at the keys on either end of it. */
  const alongOf = (part: Part | null) => (part ? (waypoints[part.to].along ?? []) : []);
  /** Key `k`'s own goals, what holds through the parts either side of it, and the touches it rests on. */
  const ownGoals = (k: number): Goal[] => [
    ...(waypoints[k].goals ?? []),
    ...alongOf(arriving(k)),
    ...alongOf(leaving(k)),
    ...touchGoals(downAt[k]),
  ];

  // Keys first, each with the contacts it names and balanced over what carries it.
  const keys: Float64Array[] = waypoints.map((wp, k) =>
    solveKey(
      wp.hints,
      ownGoals(k),
      wp.extras ?? built.extraStart,
      `waypoint[${k}]`,
      undefined,
      kit.poseGoals(contactsOf(baseAt(k))),
    ),
  );

  // A touch that stays down from one key to the next stays where it landed: each later key of the stay, and every
  // knot between, has its anchors pinned to where the stay's first key put them.
  const stayStart = (touch: Touch, k: number) => {
    if (!downAt[k].has(touch.name)) return -1;
    for (let at = k, step = 0; step < keyCount; step++) {
      const into = arriving(at);
      if (!into || !into.down.has(touch.name)) return at;
      at = into.from;
    }
    return 0;
  };
  const pinsOf = new Map<string, Vector3[]>();
  const pinned = (touch: Touch, start: number) => {
    const key = `${touch.name}@${start}`;
    let at = pinsOf.get(key);
    if (!at) {
      const frame = fk(body, keys[start], scratch);
      pinsOf.set(key, (at = anchorsOf(touch).map((anchor) => anchorPoint(body, frame, anchor).clone())));
    }
    return at;
  };
  /**
   * Holds each touch down at key `k` where its stay began, a loop of travel back if the stay began in the loop
   * before. A key that begins the stay is left free, but the knots after it are held too (`after`).
   */
  const stayGoals = (k: number, names: Iterable<string>, after = false): Goal[] =>
    [...names].flatMap((name) => {
      const touch = byName.get(name)!;
      const start = stayStart(touch, k);
      if (start < 0 || (start === k && !after)) return [];
      const shift = start > k ? -1 : 0;
      return anchorsOf(touch).map((anchor, i) => {
        const target = pinned(touch, start)[i].clone().addScaledVector(travel, shift);
        const { joint, local } = body.anchors[anchor];
        return ({ frame, push }) => {
          point.copy(local).applyQuaternion(frame.rot[joint]).add(frame.pos[joint]).sub(target);
          push(STAY * point.x);
          push(STAY * point.y);
          push(STAY * point.z);
        };
      });
    });
  waypoints.forEach((wp, k) => {
    const stay = stayGoals(k, downAt[k]);
    if (!stay.length) return;
    keys[k] = solveKey(
      wp.hints,
      [...ownGoals(k), ...stay],
      wp.extras ?? built.extraStart,
      `waypoint[${k}]`,
      keys[k],
      kit.poseGoals(contactsOf(baseAt(k))),
    );
  });

  // A touch in the air travels from where it left to where it lands, clear of both rests. A touch shares the air with
  // those on the same anchors: a foot that rolls from flat onto its toes is never in the air, and a foot lifting off
  // its toes lands when it is flat again.
  interface Air {
    touch: Touch;
    leave: number;
    land: number;
    from: Vector3[];
    to: Vector3[];
    /**
     * How far the whole hand or foot rises off the straight line halfway through: enough that its lowest point clears
     * the higher of the two rests by the touch's `lift`. Each point raised by its own rests lifted a heel that left
     * from its toes 6 cm over where it started, 29 cm up, and hiked the hip to get it there.
     */
    raise: number;
  }
  const airs: Air[] = [];
  for (const touch of touches) {
    const family = kin.get(touch.name)!;
    for (let p = 0; p < partCount; p++) {
      // It leaves where a part starts with it down and keeps nothing on its anchors down.
      if (anyDown(family, parts[p].down) || !downAt[parts[p].from].has(touch.name)) continue;
      let landed = -1;
      for (let q = p, step = 0; step < partCount; step++) {
        if (anyDown(family, downAt[parts[q].to])) {
          landed = parts[q].to;
          break;
        }
        q = (q + 1) % partCount;
        if (q === 0 && loopMode !== "cycle") break;
      }
      if (landed < 0) throw new Error(`${spec.id}: touch "${touch.name}" lifts at waypoint ${parts[p].from} and never lands`);
      const leave = keyTime[parts[p].from];
      // It lands when the part arrives at the key, before the pause there.
      let land = keyTime[landed] - (arriving(landed)?.hold ?? 0);
      const wraps = land <= leave;
      if (wraps) land += loopTime;
      const at = (pose: Float64Array) => anchorsOf(touch).map((anchor) => anchorPoint(body, fk(body, pose, scratch), anchor).clone());
      const from = at(keys[parts[p].from]);
      const to = at(wraps ? moved(keys[landed], 1) : keys[landed]);
      const lowest = (points: Vector3[]) => Math.min(...points.map((point) => point.y));
      const clear = Math.max(lowest(from), lowest(to)) + (touch.lift ?? LIFT);
      const middle = lowest(from.map((point, i) => point.clone().lerp(to[i], 0.5)));
      airs.push({ touch, leave, land, from, to, raise: Math.max(0, clear - middle) });
    }
  }
  /** The touches in the air at time `t`. */
  const airborneAt = (t: number) =>
    airs.filter((air) => {
      const time = t < air.leave ? t + loopTime : t;
      return time > air.leave && time < air.land;
    });
  /** Goals that carry each touch in the air along its path at time `t`. */
  const swingGoals = (t: number): Goal[] =>
    airs.flatMap((air) => {
      const time = t < air.leave ? t + loopTime : t;
      if (time <= air.leave || time >= air.land) return [];
      const u = (time - air.leave) / (air.land - air.leave);
      const along = minJerk(u);
      return anchorsOf(air.touch).map((anchor, i) => {
        const target = new Vector3().lerpVectors(air.from[i], air.to[i], along);
        // One curve through the air, travelled at the part's pace: a rise timed apart from the travel left a step-down's
        // foot 8 cm up with the travel done, and it dropped the rest in a fifth of the part, snapping the knee through
        // 11° a frame. A parabola also landed at speed.
        target.y += air.raise * 16 * along * along * (1 - along) * (1 - along);
        const { joint, local } = body.anchors[anchor];
        return ({ frame, push }) => {
          point.copy(local).applyQuaternion(frame.rot[joint]).add(frame.pos[joint]).sub(target);
          push(SWING * point.x);
          push(SWING * point.y);
          push(SWING * point.z);
        };
      });
    });
  // Keys with a touch in the air are posed again with it on its path.
  if (airs.length)
    waypoints.forEach((wp, k) => {
      const swing = swingGoals(keyTime[k]);
      if (!swing.length) return;
      keys[k] = solveKey(
        wp.hints,
        [...ownGoals(k), ...stayGoals(k, downAt[k]), ...swing],
        wp.extras ?? built.extraStart,
        `waypoint[${k}]`,
        keys[k],
        kit.poseGoals(contactsOf(baseAt(k))),
      );
    });

  const comOf = (pose: Float64Array) => centerOfMass(body, fk(body, pose, scratch)).clone();
  /** Holds the centre of mass on its free fall between the two keys of a flight, at time `t` into it. */
  const fallGoal = (part: Part, t: number): Goal => {
    const from = comOf(keys[part.from]);
    const to = comOf(part.to === 0 ? moved(keys[0], 1) : keys[part.to]);
    const T = part.duration;
    const v = to.clone().sub(from).multiplyScalar(1 / T);
    v.y += 0.5 * G * T;
    const target = from.clone().addScaledVector(v, t);
    target.y -= 0.5 * G * t * t;
    const com = new Vector3();
    return ({ frame, push }) => {
      centerOfMass(body, frame, com).sub(target);
      push(FALL * com.x);
      push(FALL * com.y);
      push(FALL * com.z);
    };
  };

  const progressOf = (part: Part) => waypoints[part.to].progress ?? built.progress;
  const progressAt = (part: Part, pose: Float64Array) => progressOf(part)(fk(body, pose, scratch));
  const bilateralPart = (part: Part) => kit.laterality === "bilateral" && !waypoints[part.to].side;
  const arrival = (part: Part, poses: Float64Array[]) => (part.to === 0 && loopMode === "cycle" ? moved(poses[0], 1) : poses[part.to]);
  /** Whether a part moves what it says it moves: one that barely does follows the blend of its keys instead. */
  const tasked = parts.map((part) => Math.abs(progressAt(part, arrival(part, keys)) - progressAt(part, keys[part.from])) > PROGRESS_SPAN);

  /** What key `k` answers to once every contact is placed: its goals, its touches where they rest, and its swings. */
  const keyGoals = (k: number): Goal[] => [
    ...ownGoals(k),
    ...stayGoals(k, downAt[k], true),
    ...swingGoals(keyTime[k]),
  ];
  // Bounded in the angles a joint is read in, not its rotation vector: a box on the vector's parts lets a shoulder
  // rise 8° past both ends while every part stays inside. The shoulder's derived angles, and its plane where the arm
  // hangs, are ill-defined and left out, and so is a limb that steps through the air, which folds past both its rests.
  // The bounds follow the keys as they relax (`bound`).
  const swinging = parts.map(
    (part) =>
      new Set(airborneAt(keyTime[part.from] + part.duration / 2).flatMap((air) => anchorsOf(air.touch).flatMap((anchor) => limbOf(body, anchor)))),
  );
  // The pelvis is bounded in where it is across the floor, which a step-down's doubled back 3.5 cm; its height is not,
  // since a part may dip below both keys, and its turn is not, which bounded made a curl's obliques flicker.
  const ROOT_AT = (q: ArrayLike<number>): Record<string, number> => ({ "root.x": q[0], "root.z": q[2] });
  const bounds = parts.map(() => ({ keys: [] as string[], lo: [] as number[], hi: [] as number[] }));
  const bound = (poses: Float64Array[]) =>
    parts.forEach((part, p) => {
      const start = poses[part.from];
      const end = arrival(part, poses);
      const from = { ...angles(body, start), ...ROOT_AT(start) };
      const to = { ...angles(body, end), ...ROOT_AT(end) };
      const keys = Object.keys(from).filter(
        (key) =>
          !/^shoulder_[LR]\.(flex|abd)$/.test(key) &&
          !swinging[p].has(key.split(".")[0]) &&
          !(key.endsWith(".plane") && Math.min(from[key.replace(".plane", ".elev")], to[key.replace(".plane", ".elev")]) < PLANE_DEFINED) &&
          Math.abs(from[key] - to[key]) < Math.PI,
      );
      bounds[p] = {
        keys,
        lo: keys.map((key) => Math.min(from[key], to[key]) - (key in ROOT_AT(start) ? ROOT_MARGIN : BETWEEN_MARGIN)),
        hi: keys.map((key) => Math.max(from[key], to[key]) + (key in ROOT_AT(start) ? ROOT_MARGIN : BETWEEN_MARGIN)),
      };
    });
  const between =
    (p: number): Goal =>
    ({ q, angles: at, push }) => {
      const { keys, lo, hi } = bounds[p];
      const root = ROOT_AT(q);
      // The same count of residuals whatever the bounds hold, as a goal must push.
      for (let j = 0; j < MAX_BOUNDED; j++) {
        const key = keys[j];
        const value = key === undefined ? 0 : (root[key] ?? at[key]);
        push(key === undefined ? 0 : BETWEEN * (value < lo[j] ? value - lo[j] : value > hi[j] ? value - hi[j] : 0));
      }
    };
  /** Everything a knot between keys answers to, but for its pull toward its neighbours, with the task read off `ends`. */
  const knotGoals = (i: number, ends: Float64Array[]): Goal[] => {
    const part = partOfKnot(i);
    const p = parts.indexOf(part);
    const u = (i - part.first) / (part.knots + 1);
    const t = timeOfKnot(i);
    const goals: Goal[] = [
      ...kit.poseGoals(part.flight ? null : contactsOf(part.down)),
      ...alongOf(part),
      ...touchGoals(part.down),
      ...stayGoals(part.from, part.down, true),
      ...swingGoals(t),
    ];
    if (part.flight) goals.push(fallGoal(part, t - keyTime[part.from]));
    if (kit.effort && tasked[p] && !part.flight) goals.push(between(p));
    if (tasked[p]) {
      const read = progressOf(part);
      const target = lerp(progressAt(part, ends[part.from]), progressAt(part, arrival(part, ends)), u);
      goals.push(({ frame, push }) => push(kit.taskWeight * (read(frame) - target)));
    }
    return goals;
  };

  const width = n + built.extras;
  const knots: Float64Array[] = Array.from({ length: knotTotal });
  const goalsOf: Goal[][] = Array.from({ length: knotTotal });
  const blendOf: Float64Array[] = Array.from({ length: knotTotal });
  const options = (goals: Goal[], prior: Float64Array, priorWeights: ArrayLike<number>): SolveOptions => ({
    goals,
    prior,
    priorWeights,
    selfPairs: kit.selfPairs,
    obstacles: kit.obstacles,
    movingObstacles: kit.movingObstacles,
  });
  const blendWeights = new Float64Array(width).fill(BLEND);
  blendWeights.fill(200, n);
  const blendFor = (part: Part, i: number) =>
    interpolatePose(body, keys[part.from], arrival(part, keys), (i - part.first) / (part.knots + 1), new Float64Array(width));
  const neighbour = (i: number) => {
    if (loopMode !== "cycle") return knots[Math.min(Math.max(i, 0), knotTotal - 1)];
    if (i < 0) return moved(knots[i + knotTotal], -1);
    if (i >= knotTotal) return moved(knots[i - knotTotal], 1);
    return knots[i];
  };

  if (!kit.effort) {
    waypoints.forEach((_, k) => (knots[keyKnot[k]] = keys[k]));
    for (const part of parts)
      for (let i = part.first + 1; i <= part.first + part.knots; i++) {
        const blend = blendFor(part, i);
        knots[i] = shortest(body, solve(body, blend, options(knotGoals(i, keys), blend, kit.driven)).q);
      }
  } else {
    // As in a rep of two keys: each part grows out of the key before it, every knot held to the one before only
    // loosely, and the key it arrives at is solved again from where the path arrives, so the path and its keys are
    // one posture. A part with nothing to follow stays near the blend of its keys instead.
    knots[keyKnot[0]] = keys[0];
    bound(keys);
    parts.forEach((part, p) => {
      let previous = knots[part.first];
      for (let i = part.first + 1; i <= part.first + part.knots; i++) {
        blendOf[i] = blendFor(part, i);
        const goals = knotGoals(i, keys);
        knots[i] = tasked[p]
          ? settle(previous, options(goals, previous, kit.loose))
          : settle(blendOf[i], options(goals, blendOf[i], blendWeights));
        previous = knots[i];
      }
      if (part.to === 0 && loopMode === "cycle") return;
      const wp = waypoints[part.to];
      keys[part.to] = solveKey(
        wp.hints,
        keyGoals(part.to),
        wp.extras ?? built.extraStart,
        `waypoint[${part.to}]`,
        previous,
        kit.poseGoals(contactsOf(baseAt(part.to))),
      );
      knots[keyKnot[part.to]] = keys[part.to];
    });
    for (let i = 0; i < knotTotal; i++) if (!keyKnot.includes(i)) goalsOf[i] = knotGoals(i, keys);

    // Then every knot relaxes toward the middle of its neighbours, forward then back, keys too, with what the spec
    // holds steady held at its average over the path so far.
    // A part's `still` reads are held the same way over its own knots and the keys at its ends.
    const everyKnot = [...Array(knotTotal).keys()];
    const holding = [
      ...kit.steady.map((read) => ({ read, knots: everyKnot })),
      ...parts.flatMap((part) =>
        (waypoints[part.to].still ?? []).map((read) => ({
          read,
          knots: [...Array(part.knots + 1).keys()].map((j) => part.first + j).concat(keyKnot[part.to]),
        })),
      ),
    ];
    const held = holding.map(() => 0);
    const holdAt = everyKnot.map((i): Goal => {
      const mine = holding.flatMap((entry, h) => (entry.knots.includes(i) ? [h] : []));
      return ({ frame, push }) => mine.forEach((h) => push(kit.steadyWeight * (holding[h].read(frame) - held[h])));
    });
    const keyOptions = keyKnot.map((i, k) => [...kit.poseGoals(contactsOf(baseAt(k))), ...keyGoals(k)]);
    let change = [Infinity, Infinity];
    for (let pass = 0; pass < RELAXATIONS && Math.max(...change) > SETTLED; pass++) {
      bound(keyKnot.map((i) => knots[i]));
      holding.forEach(({ read, knots: over }, h) => {
        held[h] = over.reduce((sum, i) => sum + read(fk(body, knots[i], scratch)), 0) / over.length;
      });
      let most = 0;
      for (let step = 0; step < knotTotal; step++) {
        const i = pass % 2 === 0 ? step : knotTotal - 1 - step;
        const came = neighbour(pass % 2 === 0 ? i - 1 : i + 1);
        const was = knots[i];
        const key = keyKnot.indexOf(i);
        if (key >= 0) {
          knots[i] = settle(was, options([...keyOptions[key], holdAt[i]], Float64Array.from(was), kit.loose), pass < 2 ? [came] : []);
        } else {
          const part = partOfKnot(i);
          const before = neighbour(i - 1);
          const after = neighbour(i + 1);
          const middle = Float64Array.from(before, (value, d) => (value + after[d]) / 2);
          if (!tasked[parts.indexOf(part)] && !part.flight) middle.forEach((value, d) => (middle[d] = (value + blendOf[i][d]) / 2));
          knots[i] = settle(was, options([...goalsOf[i], holdAt[i]], middle, kit.smooth), pass < 2 ? [came] : []);
        }
        knots[i].forEach((value, d) => (most = Math.max(most, Math.abs(value - was[d]))));
      }
      change = [change[1], most];
    }

    // The whole path at once: neutral joins here, steady reads and grips along bars are held at one value, and each
    // knot answers to its neighbours exactly.
    // What the exercise works is what its keys' hints move: a joint nothing loads, such as the neck's turn, lands
    // wherever each key's solve leaves it, so the solved keys of a rep that alternates sides disagree on it.
    bound(keyKnot.map((i) => knots[i]));
    const hinted = waypoints.map((wp) => makePose(body, wp.hints));
    const twoSided = kit.neutral(hinted, true);
    const oneSided = kit.neutral(hinted, false);
    continuousTurns(body, knots);
    // Each part keeps every reading on the way it goes from its key to the next, and holds what no key's hints move.
    const course = pathCourse(
      body,
      knots,
      { start: waypoints[0].hints, end: waypoints[keyCount - 1].hints, waypoints: waypoints.map((wp) => wp.hints) },
      parts.map((part) => [...Array(part.knots + 1).keys()].map((j) => part.first + j).concat(keyKnot[part.to])),
    );
    const anchoredKey = Float64Array.from(kit.anchoredKey);
    for (const d of course.heldDofs) anchoredKey[d] = kit.anchored[d];
    const solved = solvePath(body, knots, {
      knots: knots.map((relaxed, i) => {
        const key = keyKnot.indexOf(i);
        const part = key >= 0 ? (leaving(key) ?? arriving(key)!) : partOfKnot(i);
        const goals = key >= 0 ? keyOptions[key] : goalsOf[i];
        return options([...goals, bilateralPart(part) ? twoSided : oneSided], Float64Array.from(relaxed), key >= 0 ? anchoredKey : kit.anchored);
      }),
      smoothness: kit.bend,
      course,
      held: [
        ...kit.held(Float64Array.from(knots[0])),
        ...holding.slice(kit.steady.length).flatMap(({ read, knots: over }) =>
          kit.steadyHeld(Float64Array.from(knots[over[0]]), [read]).map((entry) => ({ ...entry, knots: over })),
        ),
      ],
      iterations: 80,
    });
    solved.knots.forEach((pose, i) => (knots[i] = pose));
  }

  // Timing: each part eased over its duration along the knots, the pause at its arrival key, and the floor's travel
  // taken out at a steady pace.
  // Splined between knots, a turn written a whole turn apart at two of them spins the joint round.
  continuousTurns(body, knots);
  const knotAt = (x: number) => {
    const i = Math.floor(x);
    const t = x - i;
    const p0 = neighbour(i - 1);
    const p1 = neighbour(i);
    const p2 = neighbour(i + 1);
    const p3 = neighbour(i + 2);
    return Float64Array.from(p1, (_, d) => catmullRom(p0[d], p1[d], p2[d], p3[d], t));
  };
  const poses: Float64Array[] = [];
  const s: number[] = [];
  const phases: Phase[] = [];
  const downFrames = new Map<string, boolean[]>(touches.map((touch) => [touch.name, []]));
  const flightFrames: boolean[] = [];
  const mark = (down: Set<string>, airborne: boolean) => {
    for (const touch of touches) downFrames.get(touch.name)!.push(down.has(touch.name));
    flightFrames.push(airborne);
  };
  const sequenceOf = (forward: Part[], backward: boolean) => {
    for (const part of forward) {
      const count = Math.max(2, Math.round(part.duration * 30));
      const from = backward ? part.to : part.from;
      const to = backward ? part.from : part.to;
      const startIdx = poses.length;
      for (let f = 0; f < count; f++) {
        const u = part.ease(f / count);
        const x = part.first + (backward ? 1 - u : u) * (part.knots + 1);
        poses.push(knotAt(x));
        s.push(lerp(from / Math.max(1, keyCount - 1), to / Math.max(1, keyCount - 1), u));
        mark(f === 0 ? downAt[from] : part.down, part.flight && f > 0);
      }
      const half = backward || parts.indexOf(part) >= Math.ceil(partCount / 2);
      phases.push({ name: half ? "raise" : "lower", label: waypoints[to].label, from: startIdx, to: poses.length - 1 });
      const hold = backward ? (waypoints[to].hold ?? HOLD) : part.hold;
      const holdFrames = Math.round(hold * 30);
      if (holdFrames > 0) {
        const holdStart = poses.length;
        const at = to === 0 && !backward && loopMode === "cycle" ? moved(knots[keyKnot[0]], 1) : knots[keyKnot[to]];
        for (let f = 0; f < holdFrames; f++) {
          poses.push(Float64Array.from(at));
          s.push(to / Math.max(1, keyCount - 1));
          mark(downAt[to], false);
        }
        phases.push({ name: to === 0 ? "top" : "bottom", from: holdStart, to: poses.length - 1 });
      }
    }
  };
  sequenceOf(parts, false);
  if (loopMode === "pingpong") sequenceOf([...parts].reverse(), true);
  if (built.travel) {
    const total = poses.length;
    poses.forEach((pose, f) => {
      const loops = f / total;
      pose[0] -= travel.x * loops;
      pose[1] -= travel.y * loops;
      pose[2] -= travel.z * loops;
    });
  }

  const ranges = (flags: boolean[]) => {
    const out: [number, number][] = [];
    flags.forEach((flag, f) => {
      if (!flag) return;
      const last = out[out.length - 1];
      if (last && last[1] === f - 1) last[1] = f;
      else out.push([f, f]);
    });
    return out;
  };
  const flight = ranges(flightFrames);
  return {
    poses,
    s,
    phases,
    start: knots[keyKnot[0]],
    end: knots[keyKnot[Math.min(1, keyCount - 1)]],
    ...(touches.length
      ? {
          touches: touches.map((touch) => ({
            name: touch.name,
            contacts: touch.contacts,
            required: touch.required,
            down: ranges(downFrames.get(touch.name)!),
          })),
        }
      : {}),
    ...(flight.length ? { flight } : {}),
  };
}
