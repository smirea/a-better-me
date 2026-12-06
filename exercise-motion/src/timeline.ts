import { Vector3 } from "three";
import { contactsOf as everyContact, heldLoads, statics } from "./biomech";
import { anchorPoint, angles, centerOfMass, continuousTurns, fk, interpolatePose, makePose, newFrame, worldPoint, type Body, type Frame, type PoseHints } from "./body";
import { movingAccelerations, planBalance, type PlanFrame } from "./dynamics";
import { pathCourse } from "./effort";
import type { Built, Contact, Ease, ExerciseSpec, Phase, ScheduledTouch, Touch } from "./exercise";
import { lerp, minJerk } from "./math";
import { contactsDown, limbOf, loadScales } from "./schedule";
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
/**
 * The fewest frames between two knots of a rep whose weight moves. Its balance reads accelerations, and a knot a frame
 * from the next turns each knot's millimetres of solve noise into metres per second squared: a walk's 0.1 s parts,
 * posed at a knot a frame, threw where the floor pushes 40 cm from one frame to the next.
 */
const KNOT_GAP = 3;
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
/** Seconds a foot or hand takes to reach a via key's pose, or return from it, at least. */
export const RISE = 0.3;
/** The average pace, in radians a second, at which a limb in the air turns its joints to where a key it passes holds them. */
const REACH_RATE = 2;
/** What a radian off its path costs a joint of a limb a key poses in the air. */
const TURN = 200;
/** What a radian off its key's hint costs a joint of a limb that key poses in the air (`hintedLimb`). */
const HINTED = 60;
/** The travel to a key and the pause at it, unless the waypoint gives them. */
const DURATION = 1.2;
const HOLD = 0.15;
const FPS = 30;
/**
 * How far inside the base the balance plan keeps where the floor pushes, in metres: the gate's centimetre, and room
 * for what the solve misses its aims by.
 */
const PLAN_MARGIN = 0.03;
/** A rep whose every frame on the ground keeps this much is balanced, and planned no further. */
const PLANNED = 0.015;
/** What a metre off its planned place across the floor costs a knot's centre of mass. */
const AIM = 600;
/** Rounds of planning the balance and relaxing the knots toward it, the passes each relaxes, and path solves at most. */
const PLAN_ROUNDS = 3;
const PLAN_PASSES = 2;
const PATH_ROUNDS = 4;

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
   * them. Without contacts (`undefined`), what every pose of the spec answers to. With `motion`, the pose is one
   * moment of a rep whose weight moves: its effort counts each mass's acceleration there, and its balance is left to
   * the plan (`planBalance`). With `scale`, each load acts with that much of its share there (`loadScales`).
   */
  poseGoals: (contacts: Contact[] | null | undefined, motion?: KnotMotion, scale?: number[]) => Goal[];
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

/** Each mass's acceleration at one knot of a rep whose weight moves: the body's segments, then the loads. */
export interface KnotMotion {
  accel: Vector3[];
  spin: Vector3[];
}

export interface TimelineRep {
  poses: Float64Array[];
  s: number[];
  phases: Phase[];
  start: Float64Array;
  end: Float64Array;
  touches?: ScheduledTouch[];
  flight?: [number, number][];
  released?: { prop: string; load: number; frames: [number, number][] }[];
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
  // A plyometric push-up's hands leave while its toes stay down: the body would turn about them as one under its
  // weight, which keeps the floor's push on a toe base 4 cm long only if the turn is integrated, not posed.
  if (waypoints.some((wp) => wp.flight) && built.support.contacts?.length)
    throw new Error(`${spec.id}: a flight lifts everything; contacts that stay down through it aren't modelled`);

  const releases = built.releases ?? [];
  // A rep whose weight moves while what carries it changes is balanced on its path, not pose by pose. A touch that
  // carries nothing (a shin on a leg extension's pad, which pushes as a load) changes no base.
  const dynamic =
    touches.some((touch) => touch.contacts.length > 0) ||
    waypoints.some((wp) => wp.flight) ||
    Boolean(built.travel) ||
    built.loads.some((load) => load.momentum) ||
    releases.length > 0;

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
    const wanted = Math.min(MAX_KNOTS, Math.max(flight ? FLIGHT_KNOTS : MIN_KNOTS, Math.round(duration / KNOT_SPACING)));
    const knots = dynamic ? Math.min(wanted, Math.max(flight ? 1 : 0, Math.floor((duration * FPS) / KNOT_GAP) - 1)) : wanted;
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
  if (releases.length && loopMode !== "cycle") throw new Error(`${spec.id}: a rep that lets go of a prop has to cycle`);
  // The parts each prop is out of the hands through: from the one leaving the key that lets go to the one arriving at
  // the key that picks it up.
  const goneParts = releases.map((release) => {
    if (!built.props.some((prop) => prop.id === release.prop)) throw new Error(`${spec.id}: release of unknown prop "${release.prop}"`);
    if (!built.loads[release.load]) throw new Error(`${spec.id}: release of "${release.prop}" names no load ${release.load}`);
    if (release.from === release.to || !waypoints[release.from] || !waypoints[release.to])
      throw new Error(`${spec.id}: release of "${release.prop}" needs two different waypoints`);
    const gone = new Set<number>();
    for (let p = release.from; ; p = (p + 1) % partCount) {
      gone.add(p);
      if (parts[p].to === release.to) break;
    }
    return gone;
  });
  if (dynamic && !kit.effort) throw new Error(`${spec.id}: a rep whose weight moves is balanced by least effort; set effort`);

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
  // Where the weight moves, a key is first balanced over what it stands on, as its frame is read; the plan then moves
  // it over what carries it on either side as fast as it can get there.
  const keyBase = (k: number) => (dynamic ? [...downAt[k]] : baseAt(k));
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

  /** The knot `i` stands for, past either end of a cycle wrapping round and of a pingpong held. */
  const knotOf = (i: number) => (loopMode === "cycle" ? ((i % knotTotal) + knotTotal) % knotTotal : Math.min(Math.max(i, 0), knotTotal - 1));
  const neighbourIn = (list: Float64Array[], i: number) => {
    if (loopMode !== "cycle") return list[knotOf(i)];
    if (i < 0) return moved(list[i + knotTotal], -1);
    if (i >= knotTotal) return moved(list[i - knotTotal], 1);
    return list[i];
  };

  /**
   * The rep as it plays from `list`: each part eased over its duration along the knots, the pause at its arrival key,
   * in the frame of the floor. With each frame, which knots it blends and by how much, and where each knot plays.
   */
  const play = (list: Float64Array[]) => {
    // Splined between knots, a turn written a whole turn apart at two of them spins the joint round.
    continuousTurns(body, list);
    const poses: Float64Array[] = [];
    const s: number[] = [];
    const phases: Phase[] = [];
    const down = new Map<string, boolean[]>(touches.map((touch) => [touch.name, []]));
    const air: boolean[] = [];
    const gone: boolean[][] = releases.map(() => []);
    const blend: { knot: number; weight: number }[][] = [];
    const knotFrame = new Float64Array(knotTotal).fill(-1);
    const mark = (downNow: Set<string>, inAir: boolean) => {
      for (const touch of touches) down.get(touch.name)!.push(downNow.has(touch.name));
      air.push(inAir);
    };
    const at = (x: number) => {
      const i = Math.floor(x);
      const t = x - i;
      const p0 = neighbourIn(list, i - 1);
      const p1 = neighbourIn(list, i);
      const p2 = neighbourIn(list, i + 1);
      const p3 = neighbourIn(list, i + 2);
      const weights = [-t + 2 * t * t - t * t * t, 2 - 5 * t * t + 3 * t * t * t, t + 4 * t * t - 3 * t * t * t, -t * t + t * t * t];
      blend.push(weights.flatMap((weight, k) => (weight ? [{ knot: knotOf(i - 1 + k), weight: weight / 2 }] : [])));
      return Float64Array.from(p1, (_, d) => catmullRom(p0[d], p1[d], p2[d], p3[d], t));
    };
    const sequenceOf = (forward: Part[], backward: boolean) => {
      for (const part of forward) {
        const count = Math.max(2, Math.round(part.duration * FPS));
        const from = backward ? part.to : part.from;
        const to = backward ? part.from : part.to;
        const startIdx = poses.length;
        for (let f = 0; f < count; f++) {
          const u = part.ease(f / count);
          const x = part.first + (backward ? 1 - u : u) * (part.knots + 1);
          poses.push(at(x));
          s.push(lerp(from / Math.max(1, keyCount - 1), to / Math.max(1, keyCount - 1), u));
          mark(f === 0 ? downAt[from] : part.down, part.flight && f > 0);
          const p = parts.indexOf(part);
          releases.forEach((release, r) => gone[r].push(goneParts[r].has(p) && (f > 0 || from !== release.from)));
        }
        if (!backward)
          for (let j = 0; j <= part.knots; j++)
            if (knotFrame[part.first + j] < 0) knotFrame[part.first + j] = startIdx + count * easeInverse(part.ease, j / (part.knots + 1));
        if (!backward && knotFrame[knotOf(part.first + part.knots + 1)] < 0) knotFrame[knotOf(part.first + part.knots + 1)] = poses.length;
        const half = backward || parts.indexOf(part) >= Math.ceil(partCount / 2);
        phases.push({ name: half ? "raise" : "lower", label: waypoints[to].label, from: startIdx, to: poses.length - 1 });
        const hold = backward ? (waypoints[to].hold ?? HOLD) : part.hold;
        const holdFrames = Math.round(hold * FPS);
        if (holdFrames > 0) {
          const holdStart = poses.length;
          const wraps = to === 0 && !backward && loopMode === "cycle";
          const pose = wraps ? moved(list[keyKnot[0]], 1) : list[keyKnot[to]];
          for (let f = 0; f < holdFrames; f++) {
            poses.push(Float64Array.from(pose));
            blend.push([{ knot: keyKnot[to], weight: 1 }]);
            s.push(to / Math.max(1, keyCount - 1));
            mark(downAt[to], false);
            releases.forEach((release, r) => gone[r].push(goneParts[r].has(parts.indexOf(part)) && to !== release.to));
          }
          phases.push({ name: to === 0 ? "top" : "bottom", from: holdStart, to: poses.length - 1 });
        }
      }
    };
    sequenceOf(parts, false);
    if (loopMode === "pingpong") sequenceOf([...parts].reverse(), true);
    knotFrame.forEach((frame, i) => (knotFrame[i] = frame % poses.length));
    return { poses, s, phases, down, air, gone, blend, knotFrame };
  };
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
  // When each touch is down, the lifter in the air and each prop out of the hands, frame by frame: what the knots
  // pose doesn't change it.
  const timing = play(Array.from({ length: knotTotal }, () => new Float64Array(n + built.extras)));
  const frameCount = timing.poses.length;
  const scheduled = {
    touches: touches.map((touch) => ({ ...touch, down: ranges(timing.down.get(touch.name)!) })),
    flight: ranges(timing.air),
    released: releases.map((release, r) => ({ prop: release.prop, load: release.load, frames: ranges(timing.gone[r]) })),
  };
  const scales = loadScales({ loads: built.loads, ...scheduled }, frameCount, FPS);
  /** How much of its share each load acts with where knot `i` plays, or key `k` (`loadScales`). */
  const scaleOfKnot = (i: number) => scales?.[Math.round(timing.knotFrame[i]) % frameCount];
  const scaleOfKey = (k: number) => scaleOfKnot(keyKnot[k]);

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
      kit.poseGoals(contactsOf(keyBase(k)), undefined, scaleOfKey(k)),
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
      if (touch.riding || start < 0 || (start === k && !after)) return [];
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
      kit.poseGoals(contactsOf(keyBase(k)), undefined, scaleOfKey(k)),
    );
  });

  // A touch in the air travels from where it left to where it lands, clear of both rests. A touch shares the air with
  // those on the same anchors: a foot that rolls from flat onto its toes is never in the air, and a foot lifting off
  // its toes lands when it is flat again. A key it passes on the way poses it (`vias`).
  interface Air {
    touch: Touch;
    leave: number;
    land: number;
    from: Vector3[];
    to: Vector3[];
    /**
     * How far the whole hand or foot rises off the straight line through the air: enough that its lowest point
     * clears the higher of the two rests by the touch's `lift` halfway. Each point raised by its own rests lifted a
     * heel that left from its toes 6 cm over where it started, 29 cm up, and hiked the hip to get it there.
     */
    raise: number;
    /** The keys it passes in the air, in the order it passes them, each with when it leaves, a loop later if it wraps. */
    vias: { key: number; time: number }[];
    /** The keys it leaves from and lands at. */
    leaveKey: number;
    landKey: number;
    /** The joints of the limbs it is on, which a key it passes poses by its hints. */
    limb: Set<string>;
  }
  const airs: Air[] = [];
  /** When key `k` plays measured from `leave`: a loop later if it comes round again first. */
  const after = (k: number, leave: number) => (keyTime[k] <= leave ? keyTime[k] + loopTime : keyTime[k]);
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
      const vias = waypoints
        .map((_, k) => ({ key: k, time: after(k, leave) }))
        .filter((via) => via.time < land)
        .sort((a, b) => a.time - b.time);
      const limb = new Set(anchorsOf(touch).flatMap((anchor) => limbOf(body, anchor)));
      airs.push({ touch, leave, land, from, to, raise: Math.max(0, clear - middle), vias, limb, leaveKey: parts[p].from, landKey: landed });
    }
  }
  /** The touches in the air at time `t`. */
  const airborneAt = (t: number) =>
    airs.filter((air) => {
      const time = t < air.leave ? t + loopTime : t;
      return time > air.leave && time < air.land;
    });
  /** The degrees of freedom of the joints named, in the pose. */
  const dofsOf = (names: Set<string>) =>
    body.joints.filter((joint) => names.has(joint.name)).flatMap((joint) => Array.from({ length: joint.kind === "ball" ? 3 : joint.dofs.length }, (_, d) => joint.dofStart + d));
  /**
   * How long a limb takes to turn its joints from pose `a` to pose `b`: `RISE` at least, as long as `REACH_RATE` takes
   * over its largest turn, and at most the `span` it has.
   */
  const reachTime = (dofs: number[], a: Float64Array, b: Float64Array, span: number) =>
    Math.min(span, Math.max(RISE, Math.max(...dofs.map((d) => Math.abs(b[d] - a[d]))) / REACH_RATE));
  /**
   * Goals that carry each touch in the air along its path at time `t`. With no key on the way, its anchors follow one
   * lifted curve from where they left to where they land, travelled at the part's eased pace (`16 a²(1-a)²`). A key it
   * passes poses it, and its limb's joints turn from the rest it left to that key's as soon as they comfortably can,
   * hold there to the next such key or turn on to it, and turn to the landing's as late: the joints, not a point,
   * because a point carried on a straight line, even in the pelvis's frame, swung a leg extension's free shin round
   * its knee 9° in a frame where the line passed closest to it. Held in the joints, the limb moves with the body.
   */
  const swingGoals = (t: number): Goal[] =>
    airs.flatMap((air): Goal[] => {
      const time = t < air.leave ? t + loopTime : t;
      if (air.touch.free || time <= air.leave || time >= air.land) return [];
      if (air.vias.some((via) => Math.abs(via.time - time) < 1e-9)) return [];
      if (air.vias.length) {
        const dofs = dofsOf(air.limb);
        const next = air.vias.findIndex((via) => via.time > time);
        const before = next < 0 ? air.vias[air.vias.length - 1] : next === 0 ? null : air.vias[next - 1];
        const coming = next < 0 ? null : air.vias[next];
        let from: Float64Array;
        let to: Float64Array;
        let u: number;
        if (!before) {
          [from, to] = [keys[air.leaveKey], keys[coming!.key]];
          u = minJerk(Math.min(1, (time - air.leave) / reachTime(dofs, from, to, coming!.time - air.leave)));
        } else if (!coming) {
          [from, to] = [keys[before.key], keys[air.landKey]];
          u = 1 - minJerk(Math.min(1, (air.land - time) / reachTime(dofs, from, to, air.land - before.time)));
        } else {
          [from, to] = [keys[before.key], keys[coming.key]];
          u = minJerk((time - before.time) / (coming.time - before.time));
        }
        const target = dofs.map((d) => lerp(from[d], to[d], u));
        return [({ q, push }) => dofs.forEach((d, k) => push(TURN * (q[d] - target[k])))];
      }
      const along = minJerk((time - air.leave) / (air.land - air.leave));
      return anchorsOf(air.touch).map((anchor, i): Goal => {
        const { joint, local } = body.anchors[anchor];
        const target = new Vector3().lerpVectors(air.from[i], air.to[i], along);
        // One curve through the air, travelled at the part's pace: a rise timed apart from the travel left a step-down's
        // foot 8 cm up with the travel done, and it dropped the rest in a fifth of the part, snapping the knee through
        // 11° a frame. A parabola also landed at speed.
        target.y += air.raise * 16 * along * along * (1 - along) * (1 - along);
        return pull(joint, local, () => target);
      });
    });
  /** Pulls a body point toward where `target` says it goes in this frame, at `SWING` a metre. */
  const pull =
    (joint: number, local: Vector3, target: (frame: Frame) => Vector3): Goal =>
    ({ frame, push }) => {
      point.copy(local).applyQuaternion(frame.rot[joint]).add(frame.pos[joint]).sub(target(frame));
      push(SWING * point.x);
      push(SWING * point.y);
      push(SWING * point.z);
    };
  /**
   * A key a touch passes in the air poses its limb by the key's hints, as a key on the ground is posed by its goals:
   * least effort would otherwise hang it straight.
   */
  const hintedLimb = (k: number): Goal[] => {
    const joints = new Set(airs.filter((air) => air.vias.some((via) => via.key === k)).flatMap((air) => [...air.limb]));
    if (!joints.size) return [];
    const hinted = makePose(body, waypoints[k].hints);
    const dofs = dofsOf(joints);
    return [({ q, push }) => dofs.forEach((d) => push(HINTED * (q[d] - hinted[d])))];
  };

  // A key a touch passes in the air is posed again with that limb on its hints.
  waypoints.forEach((wp, k) => {
    const hinted = hintedLimb(k);
    if (!hinted.length) return;
    keys[k] = solveKey(
      wp.hints,
      [...ownGoals(k), ...stayGoals(k, downAt[k]), ...hinted],
      wp.extras ?? built.extraStart,
      `waypoint[${k}]`,
      keys[k],
      kit.poseGoals(contactsOf(keyBase(k)), undefined, scaleOfKey(k)),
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
    ...hintedLimb(k),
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
  // Once its balance is planned, each knot of a rep whose weight moves aims its centre of mass where the plan puts it
  // across the floor, and its effort counts the accelerations the plan leaves it with.
  let planned: { aims: Vector3[]; motions: KnotMotion[] } | null = null;
  const aimGoal = (i: number): Goal => {
    const com = new Vector3();
    return ({ frame, push }) => {
      const aim = planned!.aims[i];
      centerOfMass(body, frame, com);
      push(AIM * (com.x - aim.x));
      push(AIM * (com.z - aim.z));
    };
  };
  /** What a pose standing on `contacts` answers to at knot `i`: planned once the plan is made, balanced still before. */
  const standingGoals = (contacts: Contact[] | null | undefined, i: number): Goal[] =>
    planned ? [...kit.poseGoals(contacts, planned.motions[i], scaleOfKnot(i)), aimGoal(i)] : kit.poseGoals(contacts, undefined, scaleOfKnot(i));

  /** Everything a knot between keys answers to, but for its pull toward its neighbours, with the task read off `ends`. */
  const knotGoals = (i: number, ends: Float64Array[]): Goal[] => {
    const part = partOfKnot(i);
    const p = parts.indexOf(part);
    const u = (i - part.first) / (part.knots + 1);
    const t = timeOfKnot(i);
    const goals: Goal[] = [
      ...(part.flight ? kit.poseGoals(null) : standingGoals(contactsOf(part.down), i)),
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
    posed: !kit.effort,
  });
  const blendWeights = new Float64Array(width).fill(BLEND);
  blendWeights.fill(200, n);
  const blendFor = (part: Part, i: number) =>
    interpolatePose(body, keys[part.from], arrival(part, keys), (i - part.first) / (part.knots + 1), new Float64Array(width));
  const neighbour = (i: number) => neighbourIn(knots, i);
  /** The playback's poses with the floor's travel taken out at a steady pace, in place. */
  const onTheSpot = (poses: Float64Array[]) => {
    if (!built.travel) return poses;
    const total = poses.length;
    poses.forEach((pose, f) => {
      const loops = f / total;
      pose[0] -= travel.x * loops;
      pose[1] -= travel.y * loops;
      pose[2] -= travel.z * loops;
    });
    return poses;
  };

  // What the plan reads the rep with: the contacts as the load analysis takes them, and the knots a flight carries.
  const planSetup = { loads: built.loads, support: built.support, ...scheduled };
  const planKit = {
    own: everyContact(planSetup).length - touches.reduce((sum, touch) => sum + touch.contacts.length, 0),
    supportOf: statics(body, planSetup, spec.defaultLoadKg).supportOf,
    flying: parts.flatMap((part) =>
      part.flight
        ? Array.from({ length: part.knots }, (_, j) => ({
            knot: part.first + j + 1,
            from: part.first,
            to: knotOf(part.first + part.knots + 1),
            u: (j + 1) / (part.knots + 1),
          }))
        : [],
    ),
  };
  const loadAnchors = built.loads.map((load) => body.anchors[load.anchor]);
  const held = heldLoads(body, built.loads);
  /** The least margin left at any frame on the ground the last time the balance was planned, in metres. */
  let lastMargin = -Infinity;
  /**
   * Plans the balance of the rep the knots play now: where the floor pushes at each frame, read as the gate reads it,
   * and how far to move each knot across the floor to keep that inside the base (`planBalance`). Sets each knot's aim
   * and the accelerations its effort counts, and says whether the rep is balanced already.
   */
  const planOnce = (): boolean => {
    const playback = play(knots);
    onTheSpot(playback.poses);
    const count = playback.poses.length;
    const { own, supportOf, flying } = planKit;
    const frames = playback.poses.map((pose) => fk(body, pose, newFrame(body)));
    const points = frames.map((frame) => [
      ...body.segments.map((segment) => worldPoint(frame, segment.joint, segment.com)),
      ...loadAnchors.map((anchor) => worldPoint(frame, anchor.joint, anchor.local)),
    ]);
    const accel = movingAccelerations(points, FPS, playback.air, held);
    let now = Infinity;
    const planFrames = frames.map((frame, f): PlanFrame => {
      // A lifter leaning on rails has them take the push balance would need, as the gate reads it.
      const support = playback.air[f] || built.support.rail ? null : supportOf(frame, { accel: accel[f] }, contactsDown(own, scheduled, f), scales?.[f]);
      if (!support) return { shift: 0, lever: 0 };
      now = Math.min(now, support.margin);
      return { cop: support.cop, base: support.base, shift: support.shift, lever: support.lever };
    });
    const plan = planBalance({ frames: planFrames, blend: playback.blend, knots: knotTotal, fps: FPS, air: playback.air, flying, margin: PLAN_MARGIN });
    const state = (planned ??= {
      aims: knots.map(() => new Vector3()),
      motions: knots.map(() => ({
        accel: points[0].map(() => new Vector3()),
        spin: body.joints.map(() => new Vector3()),
      })),
    });
    const com = new Vector3();
    knots.forEach((knot, i) => {
      centerOfMass(body, fk(body, knot, scratch), com);
      state.aims[i].set(com.x + plan.shift[0][i], com.y, com.z + plan.shift[1][i]);
      const at = playback.knotFrame[i];
      const lo = Math.floor(at) % count;
      const hi = (lo + 1) % count;
      const t = at - Math.floor(at);
      const moving = new Vector3(lerp(plan.accel[0][lo], plan.accel[0][hi], t), 0, lerp(plan.accel[1][lo], plan.accel[1][hi], t));
      state.motions[i].accel.forEach((a, m) => a.lerpVectors(accel[lo][m], accel[hi][m], t).add(moving));
    });
    lastMargin = now;
    return now >= PLANNED;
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
        kit.poseGoals(contactsOf(keyBase(part.to)), undefined, scaleOfKey(part.to)),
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
    const keyPoseGoals = (k: number) => [...standingGoals(contactsOf(keyBase(k)), keyKnot[k]), ...keyGoals(k)];
    let keyOptions = keyKnot.map((_, k) => keyPoseGoals(k));
    const relax = (passes: number) => {
    let change = [Infinity, Infinity];
    for (let pass = 0; pass < passes && Math.max(...change) > SETTLED; pass++) {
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
    };
    relax(RELAXATIONS);

    // A rep whose weight moves is balanced on its path: the plan moves each knot across the floor until where the
    // floor pushes, read from the frames as the gate reads them, stays inside what carries the lifter at every frame,
    // and the knots relax toward it.
    if (dynamic) {
      for (let round = 0; round < PLAN_ROUNDS; round++) {
        const balanced = planOnce();
        if (round === 0) {
          for (let i = 0; i < knotTotal; i++) if (!keyKnot.includes(i)) goalsOf[i] = knotGoals(i, keys);
          keyOptions = keyKnot.map((_, k) => keyPoseGoals(k));
        }
        if (balanced) break;
        relax(PLAN_PASSES);
      }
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
    const pathSolve = () => {
      continuousTurns(body, knots);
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
    };
    pathSolve();
    if (dynamic) {
      // Each path solve moves the knots off the plan a little, so it is planned again and solved again from there,
      // and the best balanced of the paths is kept.
      let best: { margin: number; knots: Float64Array[] } = { margin: -Infinity, knots: knots.map((knot) => Float64Array.from(knot)) };
      for (let round = 0; round < PATH_ROUNDS; round++) {
        const balanced = planOnce();
        if (lastMargin > best.margin) best = { margin: lastMargin, knots: knots.map((knot) => Float64Array.from(knot)) };
        if (balanced) break;
        pathSolve();
      }
      if (planOnce() || lastMargin >= best.margin) best.knots = knots;
      best.knots.forEach((knot, i) => (knots[i] = knot));
    }
  }

  const { poses, s: progress, phases, down: downFrames, air: flightFrames, gone: goneFrames } = play(knots);
  onTheSpot(poses);
  const flight = ranges(flightFrames);
  return {
    poses,
    s: progress,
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
    ...(releases.length ? { released: releases.map((release, r) => ({ prop: release.prop, load: release.load, frames: ranges(goneFrames[r]) })) } : {}),
  };
}
