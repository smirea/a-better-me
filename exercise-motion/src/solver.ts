import { Matrix4, Vector3 } from "three";
import {
  anchorPoint,
  angles,
  BALL_LIMITS,
  equipmentAllowance,
  fk,
  fleshGive,
  hipLine,
  newFrame,
  selfCollisionPairs,
  shoulderElevationLimit,
  sideSign,
  worldPoint,
  type Angles,
  type Body,
  type Frame,
  type Probe,
  type Side,
} from "./body";
import { signedDistance, type Shape } from "./equipment";
import type { PadSurface } from "./equipment";
import { closestSegments, deg, rad, solveCholesky } from "./math";

export interface GoalContext {
  body: Body;
  /** Body degrees of freedom first, then any extra unknowns the caller appended (a bar's free height, say). */
  q: Float64Array;
  frame: Frame;
  angles: Angles;
  /** True during a hand-posed solve (no least-effort term, softer pad weights). */
  posed?: boolean;
  push: (residual: number) => void;
}

/** Appends weighted residuals. It must push the same number of them on every call. */
export type Goal = (context: GoalContext) => void;

export interface Obstacle {
  shape: Shape;
  /** Collider ids allowed to touch this part, and how deep each may press in metres. */
  allow: Record<string, number>;
}

export interface SolveOptions {
  goals: Goal[];
  prior: ArrayLike<number>;
  priorWeights: ArrayLike<number>;
  selfPairs: [number, number, number][];
  obstacles?: Obstacle[];
  /** Equipment that moves with the pose (carried weights, a driven sled or lever), placed for each candidate pose. */
  movingObstacles?: (frame: Frame, q: Float64Array) => Obstacle[];
  /** True during a hand-posed solve (no least-effort term, softer pad weights). */
  posed?: boolean;
  iterations?: number;
}

export interface Solution {
  q: Float64Array;
  cost: number;
  iterations: number;
}

const LIMIT_WEIGHT = 25;
const COLLISION_WEIGHT = 40;
const COLLISION_MARGIN = 0.004;
const FLOOR_MARGIN = 0.002;
const SAMPLES = 5;

const over = (value: number, lo: number, hi: number) =>
  value > hi ? value - hi : value < lo ? value - lo : 0;

export function limitViolations(
  body: Body,
  q: ArrayLike<number>,
  a: Angles,
  visit: (key: string, excess: number) => void,
) {
  jointRanges(body, q, a, (key, value, lo, hi) => visit(key, over(value, lo, hi)));
}

/** Every limited motion with its current value and range, in radians: the joint limits as the solver enforces them. */
export function jointRanges(
  body: Body,
  q: ArrayLike<number>,
  a: Angles,
  visit: (key: string, value: number, lo: number, hi: number) => void,
) {
  for (const joint of body.joints) {
    if (joint.kind === "hinge" || joint.kind === "universal") {
      joint.dofs.forEach((dof, n) =>
        visit(`${joint.name}.${dof.name}`, q[joint.dofStart + n], dof.limit[0], dof.limit[1]),
      );
      continue;
    }
    if (joint.kind === "root") continue;
    const base = joint.side ? joint.name.slice(0, -2) : joint.name;
    for (const motion of base === "hip"
      ? ["flex", "abd", "rot"]
      : base === "shoulder"
        ? ["twist"]
        : ["flex", "bend", "twist"]) {
      const range = BALL_LIMITS[`${base}.${motion}`];
      visit(`${joint.name}.${motion}`, a[`${joint.name}.${motion}`], rad(range[0]), rad(range[1]));
    }
    if (base === "shoulder") {
      const elevation = a[`${joint.name}.elev`];
      // The plane is undefined for a hanging arm, so the limit only applies once the arm has lifted.
      const max =
        elevation < rad(20) ? Math.PI : rad(shoulderElevationLimit(deg(a[`${joint.name}.plane`])));
      visit(`${joint.name}.elev`, elevation, -Math.PI, max);
    }
  }
}

export interface CapsuleWorld {
  a: Vector3[];
  b: Vector3[];
}

export const newCapsules = (body: Body): CapsuleWorld => ({
  a: body.colliders.map(() => new Vector3()),
  b: body.colliders.map(() => new Vector3()),
});

export function capsulesInWorld(body: Body, frame: Frame, out: CapsuleWorld) {
  body.colliders.forEach((collider, i) => {
    worldPoint(frame, collider.joint, collider.a, out.a[i]);
    worldPoint(frame, collider.joint, collider.b, out.b[i]);
  });
  return out;
}

const onI = new Vector3();
const onJ = new Vector3();
const along = new Vector3();

/** Where along the segment from `a` to `b` lies closest to `point`, from 0 to 1. */
function closestAlong(point: Vector3, a: Vector3, b: Vector3) {
  along.subVectors(b, a);
  const length = along.lengthSq();
  return length < 1e-12 ? 0 : Math.min(1, Math.max(0, onI.subVectors(point, a).dot(along) / length));
}

/** Two capsules whose thickest ends couldn't overlap by more than this aren't measured past their closest points. */
const FAR_APART = -0.05;

/**
 * How far two of the body's capsules overlap, positive when they intersect: the most their radii, tapered along them,
 * reach past the distance between two points of their axes. Where the axes come closest is only one candidate: two
 * thighs side by side, nearly parallel and thickest at the hip, read 4.2 cm deep at 2° of adduction and 0.8 cm at 2.5°
 * measured there, because the closest points jumped to the knees. Each end of either axis, against the nearest point
 * of the other, covers the thick ends.
 */
export function capsulePenetration(body: Body, capsules: CapsuleWorld, i: number, j: number) {
  const ai = capsules.a[i];
  const bi = capsules.b[i];
  const aj = capsules.a[j];
  const bj = capsules.b[j];
  const ci = body.colliders[i];
  const cj = body.colliders[j];
  const hit = closestSegments(ai, bi, aj, bj);
  const closest = ci.ra + (ci.rb - ci.ra) * hit.s + cj.ra + (cj.rb - cj.ra) * hit.t - hit.distance;
  const reach = Math.max(ci.ra, ci.rb) + Math.max(cj.ra, cj.rb) - hit.distance;
  if (reach < FAR_APART || reach - closest < 1e-6) return closest;
  let worst = closest;
  for (let end = 0; end < 4; end++) {
    const onFirst = end < 2;
    const at = end % 2;
    const point = onFirst ? (at ? bi : ai) : at ? bj : aj;
    const u = onFirst ? closestAlong(point, aj, bj) : closestAlong(point, ai, bi);
    const s = onFirst ? at : u;
    const t = onFirst ? u : at;
    const depth =
      ci.ra +
      (ci.rb - ci.ra) * s +
      cj.ra +
      (cj.rb - cj.ra) * t -
      onI.lerpVectors(ai, bi, s).distanceTo(onJ.lerpVectors(aj, bj, t));
    if (depth > worst) worst = depth;
  }
  return worst;
}

const sample = new Vector3();
const mid = new Vector3();

/**
 * Holds pairs of the body's capsules (`upperarm_L` and `chest`) no deeper into each other than soft tissue gives, as
 * QA measures it. The solve's own collision term is soft and gives way where effort pulls hard the other way: a
 * forearm folded into the belly at the end of a close-grip row. Where the pose has to give, this makes it give.
 */
export function keepApart(body: Body, pairs: [string, string][], weight = 300): Goal {
  const all = selfCollisionPairs(body);
  // A part is its capsule and those that stand in for it: the chest is the pecs and the back as well, and an upper
  // arm is held off the ribs by its shaft.
  const part = (id: string) => {
    if (body.colliderIndex[id] === undefined) throw new Error(`keepApart: unknown collider ${id}`);
    return new Set(body.colliders.flatMap((c, i) => (c.id === id || c.contactAs === id ? [i] : [])));
  };
  const indexed = pairs.flatMap(([a, b]) => {
    const [as, bs] = [part(a), part(b)];
    const found = all.filter(([i, j]) => (as.has(i) && bs.has(j)) || (as.has(j) && bs.has(i)));
    if (!found.length) throw new Error(`keepApart: ${a} and ${b} are not a self-collision pair`);
    return found;
  });
  const capsules = newCapsules(body);
  return ({ frame, push }) => {
    capsulesInWorld(body, frame, capsules);
    for (const [i, j, allowed] of indexed) push(weight * Math.max(0, capsulePenetration(body, capsules, i, j) - allowed));
  };
}

/** How deep a body capsule sits inside an equipment part, positive when they intersect. */
export function obstaclePenetration(body: Body, capsules: CapsuleWorld, i: number, shape: Shape) {
  const collider = body.colliders[i];
  const a = capsules.a[i];
  const b = capsules.b[i];
  mid.addVectors(a, b).multiplyScalar(0.5);
  const reach = a.distanceTo(b) / 2 + Math.max(collider.ra, collider.rb) + shape.bound;
  if (mid.distanceToSquared(shape.pos) > reach * reach) return -1;
  let worst = -Infinity;
  for (let n = 0; n < SAMPLES; n++) {
    const t = n / (SAMPLES - 1);
    sample.lerpVectors(a, b, t);
    worst = Math.max(
      worst,
      collider.ra + (collider.rb - collider.ra) * t - signedDistance(shape, sample),
    );
  }
  return worst;
}

/**
 * How far below the floor the lowest of a skin probe's points sits, past what its flesh gives, positive when it is
 * under: the drawn body is held above y = 0 by the same allowance the mesh floor check measures against.
 */
export function floorPenetration(frame: Frame, probe: Probe, reach: number, give: number) {
  const p = frame.pos[probe.joint];
  if (p.y - reach > -give) return -1;
  const { x, y, z, w } = frame.rot[probe.joint];
  const rx = 2 * (x * y + w * z);
  const ry = 1 - 2 * (x * x + z * z);
  const rz = 2 * (y * z - w * x);
  let lowest = Infinity;
  for (const point of probe.points) lowest = Math.min(lowest, rx * point.x + ry * point.y + rz * point.z);
  return -(p.y + lowest) - give;
}

/**
 * The residuals `solve` minimises for a pose of `n` unknowns: the goals, the pull toward the prior, the joint limits and
 * the collisions.
 */
export function residuals(body: Body, n: number, options: SolveOptions): (at: Float64Array) => number[] {
  const frame = newFrame(body);
  const q = new Float64Array(n);
  const capsules = newCapsules(body);
  const anglesOut: Angles = {};
  const floor = body.probes.map((probe) => ({
    probe,
    reach: Math.max(...probe.points.map((point) => point.length())),
    give: fleshGive(probe.region) - FLOOR_MARGIN,
  }));
  let out: number[] = [];
  const context: GoalContext = {
    body,
    q,
    frame,
    angles: anglesOut,
    posed: options.posed,
    push: (value) => out.push(value),
  };

  const evaluate = (at: Float64Array) => {
    out = [];
    context.q = at;
    fk(body, at, frame);
    angles(body, at, anglesOut);
    for (const goal of options.goals) goal(context);
    for (let i = 0; i < n; i++)
      out.push(options.priorWeights[i] * (at[i] - options.prior[i]));
    limitViolations(body, at, anglesOut, (_, excess) => out.push(LIMIT_WEIGHT * excess));
    capsulesInWorld(body, frame, capsules);
    for (const [i, j, tolerance] of options.selfPairs) {
      const depth = capsulePenetration(body, capsules, i, j) - tolerance + COLLISION_MARGIN;
      out.push(COLLISION_WEIGHT * Math.max(0, depth));
    }
    const moving = options.movingObstacles?.(frame, at) ?? [];
    for (const obstacle of moving.length ? [...(options.obstacles ?? []), ...moving] : (options.obstacles ?? [])) {
      for (let i = 0; i < body.colliders.length; i++) {
        const collider = body.colliders[i];
        if (collider.collides) {
          out.push(0);
          continue;
        }
        const allowed = equipmentAllowance(
          collider,
          obstacle.allow[collider.id] ?? (collider.contactAs ? obstacle.allow[collider.contactAs] : undefined),
          obstacle.shape.part.material === "pad",
        );
        const depth =
          obstaclePenetration(body, capsules, i, obstacle.shape) - allowed + COLLISION_MARGIN;
        out.push(COLLISION_WEIGHT * Math.max(0, depth));
      }
    }
    for (const { probe, reach, give } of floor)
      out.push(COLLISION_WEIGHT * Math.max(0, floorPenetration(frame, probe, reach, give)));
    return out;
  };

  return evaluate;
}

/**
 * Finds the pose nearest the prior that meets the goals, stays inside every joint's range of motion, and keeps
 * the body out of itself and the equipment, by Levenberg-Marquardt over a finite-difference Jacobian.
 */
export function solve(body: Body, start: ArrayLike<number>, options: SolveOptions): Solution {
  const n = start.length;
  const q = Float64Array.from(start);
  const evaluate = residuals(body, n, options);

  const sumSquares = (r: number[]) => {
    let sum = 0;
    for (const value of r) sum += value * value;
    return sum;
  };

  let r = evaluate(q);
  let cost = sumSquares(r);
  let lambda = 1e-2;
  const step = 1e-6;
  const trial = new Float64Array(n);
  const maxIterations = options.iterations ?? 60;
  let iteration = 0;
  for (; iteration < maxIterations; iteration++) {
    const m = r.length;
    const J = new Float64Array(m * n);
    for (let j = 0; j < n; j++) {
      trial.set(q);
      trial[j] += step;
      const rj = evaluate(trial);
      for (let i = 0; i < m; i++) J[i * n + j] = (rj[i] - r[i]) / step;
    }
    const JtJ = new Float64Array(n * n);
    const g = new Float64Array(n);
    for (let i = 0; i < m; i++) {
      const row = i * n;
      for (let a = 0; a < n; a++) {
        const ja = J[row + a];
        if (ja === 0) continue;
        g[a] += ja * r[i];
        for (let b = a; b < n; b++) JtJ[a * n + b] += ja * J[row + b];
      }
    }
    for (let a = 0; a < n; a++) for (let b = 0; b < a; b++) JtJ[a * n + b] = JtJ[b * n + a];

    let improved = false;
    let largest = 0;
    for (let attempt = 0; attempt < 8; attempt++) {
      const A = Float64Array.from(JtJ);
      const delta = Float64Array.from(g, (value) => -value);
      for (let a = 0; a < n; a++) A[a * n + a] += lambda * (JtJ[a * n + a] + 1e-6);
      if (!solveCholesky(A, delta, n)) {
        lambda *= 10;
        continue;
      }
      for (let a = 0; a < n; a++) trial[a] = q[a] + delta[a];
      const next = evaluate(trial);
      const nextCost = sumSquares(next);
      if (nextCost < cost) {
        largest = 0;
        for (let a = 0; a < n; a++) largest = Math.max(largest, Math.abs(delta[a]));
        q.set(trial);
        const gain = cost - nextCost;
        r = next;
        cost = nextCost;
        lambda = Math.max(lambda / 3, 1e-7);
        improved = gain > 1e-12 * (1 + cost);
        break;
      }
      lambda *= 4;
    }
    if (!improved || largest < 1e-6) break;
  }
  return { q, cost, iterations: iteration };
}

export interface PathOptions {
  /** Each knot's own solve: its goals, prior and colliders. */
  knots: SolveOptions[];
  /** What a unit of bend in the path at a knot costs, per unknown: the second difference with its neighbours. */
  smoothness: ArrayLike<number>;
  /**
   * Quantities read off every knot and held at one value, which the solve chooses with the poses: what a lifter
   * keeps steady through a rep, or where a hand sits along its handle. `weight` is per unit of the read. `knots`
   * holds it only through those knots, such as one part of a rep of several.
   */
  held?: { read: (frame: Frame, q: Float64Array) => number; weight: number; knots?: number[] }[];
  /** How each knot's readings may move to the next knot's: on one way, or as little as they can. */
  course?: PathCourse;
  iterations?: number;
}

/**
 * Readings of a pose (joint angles, the pelvis's turn and place) and the way each may travel along the path. A
 * reading with a direction pays for every step against it; one without pays for every step. Either cost grows with
 * the distance, not its square, so a slow drift of a degree a knot costs as much as a jump of twelve, and the
 * cheapest path has none.
 */
export interface PathCourse {
  count: number;
  read: (q: Float64Array, out: Float64Array) => void;
  /**
   * Per step from a knot to the next, then per reading: +1 or -1 for the way it travels through that part of the rep,
   * 0 to hold it.
   */
  direction: ArrayLike<number>[];
  /** Per step, then per reading: what a unit of travel the wrong way costs, as the square root. Zero leaves it alone. */
  weight: ArrayLike<number>[];
  /**
   * Per step, then per reading: how far a step may go on its way before the rest of it costs as travel the wrong way
   * does, so a reading spreads its motion along the path rather than making it all in a few knots. Zero leaves it free.
   */
  pace?: ArrayLike<number>[];
  /** Readings that wrap a full turn, so a step across ±π is the short way round. */
  wraps?: ArrayLike<boolean>;
}

/** Below this step, in the readings' units, the cost of travel rounds off to a square so the solve stays smooth. */
const COURSE_ROUNDING = 0.015;

/** The residual of one step of a reading and its slope: the square root of a rounded absolute value of the wrong-way part. */
function courseStep(direction: number, weight: number, step: number, allowance = 0): [number, number] {
  const wrong = (direction ? -direction * step : Math.abs(step)) - allowance;
  if (wrong <= 0) return [0, 0];
  const root = Math.sqrt(wrong * wrong + COURSE_ROUNDING * COURSE_ROUNDING);
  const rounded = root - COURSE_ROUNDING;
  if (rounded < 1e-14) return [0, 0];
  const residual = weight * Math.sqrt(rounded);
  // d residual / d wrong, then d wrong / d step.
  const slope = ((weight * (wrong / root)) / (2 * Math.sqrt(rounded))) * (direction ? -direction : Math.sign(step));
  return [residual, slope];
}

function courseDelta(course: PathCourse, j: number, from: number, to: number) {
  const step = to - from;
  return course.wraps?.[j] ? step - 2 * Math.PI * Math.round(step / (2 * Math.PI)) : step;
}

/** The residuals of one step of reading `j` and their slopes with the step: the way it may go, and its pace. */
function courseTerms(course: PathCourse, k: number, j: number, step: number): [number, number][] {
  const weight = course.weight[k][j];
  if (!weight) return [];
  const terms = [courseStep(course.direction[k][j], weight, step)];
  const pace = course.pace?.[k][j];
  if (pace) terms.push(courseStep(-course.direction[k][j], weight, step, pace));
  return terms;
}

/**
 * Adds the course's Gauss-Newton terms to the normal equations of a path solve: each step's residual meets the two
 * knots either side of it, through the readings' slopes with the joints, taken by finite differences.
 */
function addCourse(
  course: PathCourse,
  knots: Float64Array[],
  width: number,
  size: number,
  A: Float64Array,
  g: Float64Array,
) {
  const m = course.count;
  const probe = new Float64Array(width);
  const shifted = new Float64Array(m);
  const readings = knots.map((knot) => {
    const out = new Float64Array(m);
    course.read(knot, out);
    return out;
  });
  // Each reading moves with a few joints only, so its slopes are kept as the joints it moves with and how fast.
  const slopes = knots.map((knot, k) => {
    const J = new Float64Array(m * width);
    probe.set(knot);
    for (let d = 0; d < width; d++) {
      probe[d] += 1e-6;
      course.read(probe, shifted);
      probe[d] = knot[d];
      for (let j = 0; j < m; j++) J[j * width + d] = courseDelta(course, j, readings[k][j], shifted[j]) / 1e-6;
    }
    return Array.from({ length: m }, (_, j) => {
      const joints: number[] = [];
      for (let d = 0; d < width; d++) if (J[j * width + d]) joints.push(d);
      return { joints, rates: joints.map((d) => J[j * width + d]) };
    });
  });
  for (let k = 0; k + 1 < knots.length; k++) {
    const [a, b] = [k * width, (k + 1) * width];
    for (let j = 0; j < m; j++)
      for (const [r, slope] of courseTerms(course, k, j, courseDelta(course, j, readings[k][j], readings[k + 1][j]))) {
        if (!slope) continue;
        const from = slopes[k][j];
        const to = slopes[k + 1][j];
        // The residual's gradient is -slope along the knot before and +slope along the knot after.
        const sides = [
          { base: a, joints: from.joints, rates: from.rates.map((rate) => -slope * rate) },
          { base: b, joints: to.joints, rates: to.rates.map((rate) => slope * rate) },
        ];
        for (const side of sides) side.joints.forEach((d, i) => (g[side.base + d] += side.rates[i] * r));
        for (const row of sides)
          for (const col of sides) {
            if (col.base > row.base) continue;
            row.joints.forEach((p, i) => {
              col.joints.forEach((q, n) => {
                if (col.base === row.base && q > p) return;
                A[(row.base + p) * size + col.base + q] += row.rates[i] * col.rates[n];
              });
            });
          }
      }
  }
}

/** The course's cost over a path of readings, one row per knot. */
function courseCost(course: PathCourse, readings: Float64Array[]) {
  let cost = 0;
  for (let k = 0; k + 1 < readings.length; k++)
    for (let j = 0; j < course.count; j++)
      for (const [r] of courseTerms(course, k, j, courseDelta(course, j, readings[k][j], readings[k + 1][j]))) cost += r * r;
  return cost;
}

export interface PathSolution {
  knots: Float64Array[];
  held: number[];
  cost: number;
  iterations: number;
}

/**
 * Cholesky of a symmetric positive definite matrix in place, touching only each row's envelope: row `i` is zero left
 * of `first[i]`, and the factor keeps that shape. Solves `A x = b` in `b`. False when `A` is not positive definite.
 */
function solveEnvelope(A: Float64Array, b: Float64Array, first: Int32Array, n: number) {
  for (let i = 0; i < n; i++) {
    const row = i * n;
    for (let j = first[i]; j <= i; j++) {
      const other = j * n;
      let sum = A[row + j];
      for (let k = Math.max(first[i], first[j]); k < j; k++) sum -= A[row + k] * A[other + k];
      if (i === j) {
        if (!(sum > 0)) return false;
        A[row + i] = Math.sqrt(sum);
      } else A[row + j] = sum / A[other + j];
    }
  }
  for (let i = 0; i < n; i++) {
    const row = i * n;
    let sum = b[i];
    for (let k = first[i]; k < i; k++) sum -= A[row + k] * b[k];
    b[i] = sum / A[row + i];
  }
  for (let i = n - 1; i >= 0; i--) {
    let sum = b[i];
    for (let k = i + 1; k < n; k++) if (first[k] <= i) sum -= A[k * n + i] * b[k];
    b[i] = sum / A[i * n + i];
  }
  return true;
}

/**
 * Solves every knot of a path at once: each knot's own goals, a cost on the path bending at each knot, and the held
 * quantities equal at every knot. Solved one knot at a time, two neighbours can settle in different basins of the
 * same cost, and the rep jumps between them; together, a knot can only leave its neighbours' basin if the whole
 * path is cheaper for it. Levenberg-Marquardt over finite differences, as `solve`, with the normal equations kept
 * banded: a knot only meets the two either side of it, and the held values, which meet every knot, go last.
 */
export function solvePath(body: Body, start: Float64Array[], options: PathOptions): PathSolution {
  const count = start.length;
  const width = start[0].length;
  const held = options.held ?? [];
  const holds = held.map((h) => (h.knots ? new Set(h.knots) : null));
  const holdsAt = (i: number, k: number) => holds[i]?.has(k) ?? true;
  const size = count * width + held.length;
  const evaluators = options.knots.map((knot) => residuals(body, width, knot));
  const frame = newFrame(body);
  const x = new Float64Array(size);
  start.forEach((knot, k) => x.set(knot, k * width));
  held.forEach((h, i) => {
    let sum = 0;
    let knots = 0;
    start.forEach((knot, k) => {
      if (!holdsAt(i, k)) return;
      sum += h.read(fk(body, knot, frame), knot);
      knots++;
    });
    x[count * width + i] = sum / knots;
  });
  const smooth = Float64Array.from(options.smoothness);
  const course = options.course;
  const readCourse = (knot: Float64Array) => {
    const out = new Float64Array(course!.count);
    course!.read(knot, out);
    return out;
  };
  const first = new Int32Array(size);
  for (let k = 0; k < count; k++) first.fill(Math.max(0, k - 2) * width, k * width, (k + 1) * width);

  const knotOf = (at: Float64Array, k: number) => at.subarray(k * width, (k + 1) * width);
  const heldRow = (at: Float64Array, knot: Float64Array, i: number) =>
    held[i].weight * (held[i].read(fk(body, knot, frame), knot) - at[count * width + i]);
  const total = (at: Float64Array, own: number[][]) => {
    let cost = 0;
    for (const r of own) for (const v of r) cost += v * v;
    for (let k = 0; k < count; k++) {
      const knot = knotOf(at, k);
      for (let i = 0; i < held.length; i++) if (holdsAt(i, k)) cost += heldRow(at, knot, i) ** 2;
    }
    for (let k = 1; k < count - 1; k++) {
      for (let d = 0; d < width; d++) {
        if (!smooth[d]) continue;
        const bend = smooth[d] * (at[(k - 1) * width + d] - 2 * at[k * width + d] + at[(k + 1) * width + d]);
        cost += bend * bend;
      }
    }
    if (course) cost += courseCost(course, Array.from({ length: count }, (_, k) => readCourse(knotOf(at, k))));
    return cost;
  };

  let own = evaluators.map((evaluate, k) => [...evaluate(knotOf(x, k))]);
  let cost = total(x, own);
  let lambda = 1e-2;
  const step = 1e-6;
  const trial = new Float64Array(size);
  const probe = new Float64Array(width);
  const gradient = new Float64Array(width);
  const maxIterations = options.iterations ?? 60;
  let iteration = 0;
  for (; iteration < maxIterations; iteration++) {
    const A = new Float64Array(size * size);
    const g = new Float64Array(size);
    for (let k = 0; k < count; k++) {
      const knot = knotOf(x, k);
      const r = own[k];
      const m = r.length;
      const J = new Float64Array(m * width);
      for (let j = 0; j < width; j++) {
        probe.set(knot);
        probe[j] += step;
        const rj = evaluators[k](probe);
        for (let i = 0; i < m; i++) J[i * width + j] = (rj[i] - r[i]) / step;
      }
      const base = k * width;
      for (let i = 0; i < m; i++) {
        const row = i * width;
        for (let a = 0; a < width; a++) {
          const ja = J[row + a];
          if (ja === 0) continue;
          g[base + a] += ja * r[i];
          const out = (base + a) * size + base;
          for (let b = 0; b <= a; b++) A[out + b] += ja * J[row + b];
        }
      }
      for (let i = 0; i < held.length; i++) {
        if (!holdsAt(i, k)) continue;
        const value = heldRow(x, knot, i);
        for (let j = 0; j < width; j++) {
          probe.set(knot);
          probe[j] += step;
          gradient[j] = (held[i].weight * (held[i].read(fk(body, probe, frame), probe) - x[count * width + i]) - value) / step;
        }
        const h = count * width + i;
        const w = -held[i].weight;
        for (let a = 0; a < width; a++) {
          const ga = gradient[a];
          if (ga === 0) continue;
          g[base + a] += ga * value;
          A[h * size + base + a] += w * ga;
          const out = (base + a) * size + base;
          for (let b = 0; b <= a; b++) A[out + b] += ga * gradient[b];
        }
        g[h] += w * value;
        A[h * size + h] += w * w;
      }
    }
    const weights = [1, -2, 1];
    for (let k = 1; k < count - 1; k++) {
      for (let d = 0; d < width; d++) {
        if (!smooth[d]) continue;
        const at = [(k - 1) * width + d, k * width + d, (k + 1) * width + d];
        const bend = smooth[d] * (x[at[0]] - 2 * x[at[1]] + x[at[2]]);
        for (let a = 0; a < 3; a++) {
          const ca = smooth[d] * weights[a];
          g[at[a]] += ca * bend;
          for (let b = 0; b < 3; b++) if (at[b] <= at[a]) A[at[a] * size + at[b]] += ca * smooth[d] * weights[b];
        }
      }
    }
    if (course) addCourse(course, Array.from({ length: count }, (_, k) => knotOf(x, k)), width, size, A, g);

    let improved = false;
    let largest = 0;
    for (let attempt = 0; attempt < 8; attempt++) {
      const M = Float64Array.from(A);
      const delta = Float64Array.from(g, (value) => -value);
      for (let a = 0; a < size; a++) M[a * size + a] += lambda * (A[a * size + a] + 1e-6);
      if (!solveEnvelope(M, delta, first, size)) {
        lambda *= 10;
        continue;
      }
      for (let a = 0; a < size; a++) trial[a] = x[a] + delta[a];
      const next = evaluators.map((evaluate, k) => [...evaluate(knotOf(trial, k))]);
      const nextCost = total(trial, next);
      if (nextCost < cost) {
        largest = 0;
        for (let a = 0; a < size; a++) largest = Math.max(largest, Math.abs(delta[a]));
        x.set(trial);
        const gain = cost - nextCost;
        own = next;
        cost = nextCost;
        lambda = Math.max(lambda / 3, 1e-7);
        improved = gain > 1e-9 * (1 + cost);
        break;
      }
      lambda *= 4;
    }
    if (!improved || largest < 1e-6) break;
  }
  return {
    knots: Array.from({ length: count }, (_, k) => Float64Array.from(knotOf(x, k))),
    held: held.map((_, i) => x[count * width + i]),
    cost,
    iterations: iteration,
  };
}

const point = new Vector3();

/** Holds a body anchor at a world position, on the axes named in `axes`. */
export function pin(
  body: Body,
  anchor: string,
  target: (q: Float64Array, frame: Frame) => Vector3,
  weight: number,
  axes = "xyz",
): Goal {
  const { joint, local } = body.anchors[anchor] ?? {
    joint: body.index[anchor],
    local: new Vector3(),
  };
  if (joint === undefined) throw new Error(`Unknown anchor or joint ${anchor}`);
  return ({ frame, q, push }) => {
    worldPoint(frame, joint, local, point);
    const t = target(q, frame);
    if (axes.includes("x")) push(weight * (point.x - t.x));
    if (axes.includes("y")) push(weight * (point.y - t.y));
    if (axes.includes("z")) push(weight * (point.z - t.z));
  };
}

const direction = new Vector3();

/** Points a joint's local direction along a world direction. */
export function aim(
  body: Body,
  jointName: string,
  local: Vector3,
  world: Vector3,
  weight: number,
): Goal {
  const joint = body.index[jointName];
  return ({ frame, push }) => {
    direction.copy(local).applyQuaternion(frame.rot[joint]);
    push(weight * (direction.x - world.x));
    push(weight * (direction.y - world.y));
    push(weight * (direction.z - world.z));
  };
}

/** A horizontal surface at a height, or a tilted pad such as a leg press footplate. */
export type Surface = PadSurface | number;

interface SurfaceFrame {
  origin: Vector3;
  /** Out of the surface, toward the body resting on it. */
  normal: Vector3;
  /** The way a foot or hand points at zero yaw: +Z on a floor, up the pad on a footplate. */
  forward: Vector3;
}

function surfaceFrame(surface: Surface): SurfaceFrame {
  if (typeof surface === "number")
    return { origin: new Vector3(0, surface, 0), normal: new Vector3(0, 1, 0), forward: new Vector3(0, 0, 1) };
  const normal = new Vector3(...surface.normal).normalize();
  const forward = new Vector3(...surface.up);
  forward.addScaledVector(normal, -forward.dot(normal)).normalize();
  return { origin: new Vector3(...surface.origin), normal, forward };
}

const onSurface = (frame: SurfaceFrame, p: Vector3) =>
  p.clone().addScaledVector(frame.normal, -p.clone().sub(frame.origin).dot(frame.normal));

/** Where an anchor sits in its foot's ankle frame at rest, even one carried by the toes. */
function ankleLocal(body: Body, anchor: string) {
  const { joint, local } = body.anchors[anchor];
  const p = local.clone();
  for (let j = joint; body.joints[j].name.startsWith("toes"); j = body.joints[j].parent) p.add(body.joints[j].offset);
  return p;
}

/**
 * Targets on a surface for foot anchors at their rest layout around a reference anchor, the foot turned out by `yaw`
 * (positive toward the foot's own side on both feet) and pressed `sink` into the surface.
 */
function footLayout(body: Body, side: Side, frame: SurfaceFrame, at: Vector3, reference: Vector3, yaw: number, sink: number) {
  const s = sideSign(side);
  const forward = frame.forward.clone().applyAxisAngle(frame.normal, s * yaw);
  const lateral = frame.normal.clone().cross(forward);
  const base = onSurface(frame, at);
  return (anchor: string) => {
    const rel = ankleLocal(body, anchor).sub(reference);
    return base
      .clone()
      .addScaledVector(lateral, rel.x)
      .addScaledVector(frame.normal, rel.y - sink)
      .addScaledVector(forward, rel.z);
  };
}

/** Keeps an anchor at or above a surface, as a one-sided constraint. */
function aboveSurface(
  body: Body,
  anchor: string,
  frame: SurfaceFrame,
  weight: number,
  carry?: (frame: Frame, q: Float64Array) => Matrix4,
): Goal {
  const { joint, local } = body.anchors[anchor];
  const p = new Vector3();
  const back = new Matrix4();
  return ({ frame: pose, q, push }) => {
    worldPoint(pose, joint, local, p);
    if (carry) p.applyMatrix4(back.copy(carry(pose, q)).invert());
    push(weight * Math.min(0, p.sub(frame.origin).dot(frame.normal)));
  };
}

/**
 * Plants a foot flat on a floor or a tilted footplate: heel, both sides of the ball, and the toe pads at their rest
 * layout, so the toes stay at neutral. `heel` is where the heel lands; `yaw` turns the toes out.
 */
export function plantFootFlat(
  body: Body,
  side: Side,
  surface: Surface,
  heel: Vector3,
  yaw = 0,
  weight = 40,
  sink = 0,
  /** Moves the planted targets with a moving footplate: `carried(machine.carrier("sled")!, ctx.live)`. */
  carry?: (frame: Frame, q: Float64Array) => Matrix4,
): Goal[] {
  const frame = surfaceFrame(surface);
  const target = footLayout(body, side, frame, heel, ankleLocal(body, `heel_${side}`), yaw, sink);
  const moved = new Vector3();
  return ["heel", "ballIn", "ballOut", "toe"].map((name) => {
    const world = target(`${name}_${side}`);
    return pin(
      body,
      `${name}_${side}`,
      carry ? (q, pose) => moved.copy(world).applyMatrix4(carry(pose, q)) : () => world,
      weight,
    );
  });
}

/**
 * Stands a foot on its toe break, for push-ups, planks, lunges, split squats and calf raises: the toes lie flat with
 * the forefoot at `ball`, and the heel is free to rise as the toes extend at the metatarsal heads. The toe joint
 * holds its rest height over the surface, since the metatarsal heads roll rather than pivot on one patch of sole, and
 * the hindfoot's ball and heel only have to stay out of the surface.
 */
export function plantFootOnToeBreak(
  body: Body,
  side: Side,
  surface: Surface,
  ball: Vector3,
  yaw = 0,
  options: { weight?: number; sink?: number; carry?: (frame: Frame, q: Float64Array) => Matrix4 } = {},
): Goal[] {
  const { weight = 40, sink = 0, carry } = options;
  const frame = surfaceFrame(surface);
  const forefoot = ankleLocal(body, `forefoot_${side}`);
  const target = footLayout(body, side, frame, ball, forefoot, yaw, sink);
  const moved = new Vector3();
  const goals = ["forefoot", "toe", "toeTip"].map((name) => {
    const world = target(`${name}_${side}`);
    return pin(body, `${name}_${side}`, carry ? (q, pose) => moved.copy(world).applyMatrix4(carry(pose, q)) : () => world, weight);
  });
  for (const name of ["heel", "ballIn", "ballOut"]) goals.push(aboveSurface(body, `${name}_${side}`, frame, weight, carry));
  return goals;
}

/**
 * Stands the ball of a foot on a step's edge for calf raises: the sole under the metatarsal heads on the edge line,
 * level across, with the toes flat on the step top and the heel free to drop below the edge. `edge` is a point on
 * the edge where the ball goes, `normal` the step top's upward normal, `inward` the way from the edge onto the step.
 */
export function plantFootOnEdge(
  body: Body,
  side: Side,
  edge: Vector3,
  normal: Vector3,
  inward: Vector3,
  yaw = 0,
  options: { weight?: number } = {},
): Goal[] {
  const { weight = 40 } = options;
  const n = normal.clone().normalize();
  const along = inward.clone().addScaledVector(n, -inward.dot(n)).normalize();
  const frame: SurfaceFrame = { origin: edge.clone(), normal: n, forward: along };
  const ballIn = body.anchors[`ballIn_${side}`];
  const ballOut = body.anchors[`ballOut_${side}`];
  const a = new Vector3();
  const b = new Vector3();
  const mid = new Vector3();
  const lateral = n.clone().cross(along.clone().applyAxisAngle(n, sideSign(side) * yaw));
  const ballEdge: Goal = ({ frame: pose, push }) => {
    worldPoint(pose, ballIn.joint, ballIn.local, a);
    worldPoint(pose, ballOut.joint, ballOut.local, b);
    mid.addVectors(a, b).multiplyScalar(0.5).sub(edge);
    push(weight * mid.dot(n));
    push(weight * mid.dot(along));
    push(weight * mid.dot(lateral));
    push(weight * 0.5 * a.sub(b).dot(n));
  };
  const reference = ankleLocal(body, `ballIn_${side}`).add(ankleLocal(body, `ballOut_${side}`)).multiplyScalar(0.5);
  const target = footLayout(body, side, frame, edge, reference, yaw, 0);
  const goals: Goal[] = [ballEdge];
  for (const name of ["toe", "toeTip"]) {
    const world = target(`${name}_${side}`);
    goals.push(pin(body, `${name}_${side}`, () => world, weight * 0.6));
  }
  return goals;
}

/** Plants a foot on a horizontal surface by its heel, with the toes neutral. Kept for callers that predate `plantFootFlat`. */
export function plantFoot(body: Body, side: Side, heel: Vector3, toeOut: number, weight = 40): Goal[] {
  return plantFootFlat(body, side, heel.y, heel, toeOut, weight);
}

/** Plants only the forefoot on a horizontal surface, letting the heel lift. Kept for callers that predate `plantFootOnToeBreak`. */
export function plantToe(body: Body, side: Side, ballCenter: Vector3, toeOut = 0, weight = 40): Goal[] {
  return plantFootOnToeBreak(body, side, ballCenter.y, ballCenter, toeOut, { weight });
}

/**
 * Braces a hand flat on a floor, bench or pad, as in a push-up, plank or bench support: the palm's centre at `pos`
 * pressed `sink` into the surface, the pads under the knuckles on it too, the palm facing into it, and the fingers
 * pointing along `fingers`. The wrist extends as far as the forearm's angle asks, about 80° under a push-up.
 */
export function braceHandOnSurface(
  body: Body,
  side: Side,
  surface: Surface,
  pos: Vector3,
  fingers: Vector3,
  weight = 40,
  sink = 0.002,
): Goal[] {
  const s = sideSign(side);
  const frame = surfaceFrame(surface);
  const at = onSurface(frame, pos).addScaledVector(frame.normal, -sink);
  const ahead = fingers.clone().addScaledVector(frame.normal, -fingers.dot(frame.normal)).normalize();
  const j = body.index[`wrist_${side}`];
  const knuckles = body.anchors[`knuckles_${side}`];
  const p = new Vector3();
  const facing = new Vector3();
  const along = new Vector3();
  return [
    pin(body, `palm_${side}`, () => at, weight),
    ({ frame: pose, push }) => {
      worldPoint(pose, knuckles.joint, knuckles.local, p);
      push(weight * (p.sub(frame.origin).dot(frame.normal) + sink));
    },
    ({ frame: pose, push }) => {
      facing.set(-s, 0, 0).applyQuaternion(pose.rot[j]);
      push(weight * 0.25 * (facing.dot(frame.normal) + 1));
      along.set(0, -1, 0).applyQuaternion(pose.rot[j]);
      along.addScaledVector(frame.normal, -along.dot(frame.normal));
      push(weight * 0.15 * along.cross(ahead).dot(frame.normal));
      // The cross term is blind to fingers pointing straight back; this one isn't.
      push(weight * 0.15 * (1 - along.normalize().dot(ahead)));
    },
    // A palm steadying against an upright carries little, so the arm meets it from below or above rather than square
    // on, which would cock the wrist back 80° or more. A palm the body rests on bends the wrist as the push-up asks.
    ({ angles: a, push }) => {
      const upright = Math.abs(frame.normal.y) < 0.7;
      push(upright ? BRACE_STEEP * beyond(a[`wrist_${side}.flex`], BRACED_WRIST_FREE.flex) : 0);
      push(upright ? BRACE_STEEP * beyond(a[`wrist_${side}.dev`], BRACED_WRIST_FREE.dev) : 0);
    },
  ];
}

/** How far a palm braced on an upright bends the wrist before it costs, in degrees: inside QA's 45° and 30° for a hand that only braces. */
const BRACED_WRIST_FREE = { flex: 38, dev: 22 };
const BRACE_STEEP = 20;
const beyond = (value: number, free: number) => Math.sign(value) * Math.max(0, Math.abs(value) - rad(free));

/**
 * A hand flat on a surface wherever it lands: the heel of the hand, the palm and the knuckle pads on it, the palm
 * facing into it, and the fingers along `fingers` when given. For postures that place the body by its contacts.
 */
export function palmFlatOn(body: Body, side: Side, surface: Surface, fingers?: Vector3, weight = 40, sink = 0.002): Goal[] {
  const frame = surfaceFrame(surface);
  const j = body.index[`wrist_${side}`];
  const s = sideSign(side);
  const facing = new Vector3();
  const along = new Vector3();
  const ahead = fingers?.clone().addScaledVector(frame.normal, -fingers.dot(frame.normal)).normalize();
  return [
    ...["palmHeel", "palm", "knuckles"].map((name) => restOnPlane(body, `${name}_${side}`, frame.origin, frame.normal, weight, sink)),
    ({ frame: pose, push }) => {
      facing.set(-s, 0, 0).applyQuaternion(pose.rot[j]);
      push(weight * 0.25 * (facing.dot(frame.normal) + 1));
      if (!ahead) return;
      along.set(0, -1, 0).applyQuaternion(pose.rot[j]);
      along.addScaledVector(frame.normal, -along.dot(frame.normal)).normalize();
      push(weight * 0.15 * (1 - along.dot(ahead)));
    },
  ];
}

/** A foot flat on a surface wherever it lands: heel, both sides of the ball and the toe pads on it. */
export function footFlatOn(body: Body, side: Side, surface: Surface, weight = 40, sink = 0): Goal[] {
  const frame = surfaceFrame(surface);
  return ["heel", "ballIn", "ballOut", "toe"].map((name) => restOnPlane(body, `${name}_${side}`, frame.origin, frame.normal, weight, sink));
}

/**
 * Stands a foot on its heel alone, toes up off the surface (a heel walk, a heel-down hamstring bridge): the heel pad
 * at `heel`, the rest of the sole kept above the surface, the foot turned out by `yaw`.
 */
export function plantHeel(body: Body, side: Side, surface: Surface, heel: Vector3, yaw = 0, weight = 40): Goal[] {
  const frame = surfaceFrame(surface);
  const at = onSurface(frame, heel);
  const s = sideSign(side);
  const forward = frame.forward.clone().applyAxisAngle(frame.normal, s * yaw);
  const a = new Vector3();
  const b = new Vector3();
  return [
    pin(body, `heel_${side}`, () => at, weight),
    ...["ballIn", "ballOut", "toe"].map((name) => aboveSurface(body, `${name}_${side}`, frame, weight)),
    ({ frame: pose, push }) => {
      anchorPoint(body, pose, `toe_${side}`, a).sub(anchorPoint(body, pose, `heel_${side}`, b));
      a.addScaledVector(frame.normal, -a.dot(frame.normal)).normalize();
      push(weight * 0.2 * a.cross(forward).dot(frame.normal));
    },
  ];
}

/**
 * Holds an anchor on a ball's surface (a stability ball under the hips, the feet or the back), pressed `sink` in.
 * Pair it with a contact that has `curve: { center, radius }`.
 */
export function restOnBall(body: Body, anchor: string, center: Vector3, radius: number, weight = 40, sink = 0.01): Goal {
  const a = body.anchors[anchor];
  if (!a) throw new Error(`restOnBall: unknown anchor "${anchor}"`);
  const p = new Vector3();
  return ({ frame, push }) => {
    worldPoint(frame, a.joint, a.local, p);
    push(weight * (p.distanceTo(center) - radius + sink));
  };
}

/** `braceHandOnSurface` on a horizontal floor at the height of `pos`. */
export const palmOnFloor = (body: Body, side: Side, pos: Vector3, fingers: Vector3, weight = 40) =>
  braceHandOnSurface(body, side, pos.y, pos, fingers, weight);

/** Holds an anchor on a tilted pad/plane defined by a surface point `origin` and outward unit `normal`. */
export function restOnPlane(
  body: Body,
  anchor: string,
  origin: Vector3,
  normal: Vector3,
  weight = 35,
  sink = 0.008,
): Goal {
  const { joint, local } = body.anchors[anchor] ?? {
    joint: body.index[anchor],
    local: new Vector3(),
  };
  if (joint === undefined) throw new Error(`Unknown anchor or joint ${anchor}`);
  const n = normal.clone().normalize();
  const p = new Vector3();
  return ({ frame, push }) => {
    worldPoint(frame, joint, local, p);
    const dist = p.sub(origin).dot(n) + sink;
    push(weight * dist);
  };
}

/**
 * Presses a body anchor on another part's skin anchor: the anchor sits `press` metres into the skin along its normal,
 * at the skin point (offset by `at` in the skin's joint frame), or anywhere on the skin's tangent plane when `slide`.
 * Pair it with a `Brace` in `support.braces` so the load analysis lets the two parts push on each other.
 */
export function touch(
  body: Body,
  anchor: string,
  on: string,
  options: { press?: number; weight?: number; slide?: boolean; at?: Vector3 } = {},
): Goal {
  const a = body.anchors[anchor];
  const b = body.anchors[on];
  if (!a) throw new Error(`touch: unknown anchor "${anchor}"`);
  if (!b?.normal) throw new Error(`touch ${anchor}: "${on}" is not a skin anchor with a normal`);
  const { press = 0, weight = 40, slide = false } = options;
  const local = options.at ? b.local.clone().add(options.at) : b.local;
  const p = new Vector3();
  const t = new Vector3();
  const n = new Vector3();
  return ({ frame, push }) => {
    worldPoint(frame, a.joint, a.local, p);
    worldPoint(frame, b.joint, local, t);
    n.copy(b.normal!).applyQuaternion(frame.rot[b.joint]);
    p.sub(t);
    const gap = p.dot(n);
    push(weight * (gap + press));
    if (slide) return;
    p.addScaledVector(n, -gap);
    push(weight * 0.6 * p.x);
    push(weight * 0.6 * p.y);
    push(weight * 0.6 * p.z);
  };
}

/**
 * Turns a palm to face into another part's skin at a skin anchor, as a hand laid on the body does, with the fingers
 * along `fingers` (in the skin's joint frame) when given: along a limb's length, a flat hand lies on its curve.
 */
export function palmFacing(body: Body, side: Side, on: string, weight = 10, fingers?: Vector3): Goal {
  const b = body.anchors[on];
  if (!b?.normal) throw new Error(`palmFacing ${side}: "${on}" is not a skin anchor with a normal`);
  const j = body.index[`wrist_${side}`];
  const s = sideSign(side);
  const n = new Vector3();
  const palm = new Vector3();
  const want = new Vector3();
  const along = new Vector3();
  return ({ frame, push }) => {
    n.copy(b.normal!).applyQuaternion(frame.rot[b.joint]);
    palm.set(-s, 0, 0).applyQuaternion(frame.rot[j]);
    push(weight * (palm.x + n.x));
    push(weight * (palm.y + n.y));
    push(weight * (palm.z + n.z));
    if (!fingers) return;
    want.copy(fingers).applyQuaternion(frame.rot[b.joint]);
    want.addScaledVector(n, -want.dot(n)).normalize();
    along.set(0, -1, 0).applyQuaternion(frame.rot[j]);
    push(weight * (along.x - want.x));
    push(weight * (along.y - want.y));
    push(weight * (along.z - want.z));
  };
}

/** Keeps a body anchor at or above a minimum height `minY` (inequality constraint). */
export function keepAbove(body: Body, anchor: string, minY: number, weight = 35): Goal {
  const { joint, local } = body.anchors[anchor] ?? {
    joint: body.index[anchor],
    local: new Vector3(),
  };
  if (joint === undefined) throw new Error(`Unknown anchor or joint ${anchor}`);
  const p = new Vector3();
  return ({ frame, push }) => {
    worldPoint(frame, joint, local, p);
    push(weight * Math.min(0, p.y - minY));
  };
}

const limb = new Vector3();
const pull = new Vector3();
const limbEnd = new Vector3();

/**
 * Lines a limb up with the force on its end, so the joint at its near end has nothing to hold: a forearm along
 * its cable, an arm plumb under a dumbbell, a forearm upright over a hand on the floor. A limb held off that line
 * is what makes the wrong muscles work. `from` is the joint the limb starts at and `to` the anchor the force acts
 * on. `force` is the way the force points on that anchor, or a function of where the anchor is (toward a pulley).
 * `slack` is a direction the limb may lean along for free, such as the bar two hands share.
 */
export function limbAlongForce(
  body: Body,
  from: string,
  to: string,
  force: Vector3 | ((at: Vector3) => Vector3),
  weight = 20,
  slack?: Vector3,
): Goal {
  const joint = body.index[from];
  const anchor = body.anchors[to];
  if (joint === undefined) throw new Error(`Unknown joint ${from}`);
  if (!anchor) throw new Error(`Unknown anchor ${to}`);
  const free = slack?.clone().normalize();
  return ({ frame, push }) => {
    worldPoint(frame, anchor.joint, anchor.local, limbEnd);
    pull.copy(typeof force === "function" ? force(limbEnd) : force).normalize();
    limb.subVectors(limbEnd, frame.pos[joint]).normalize().sub(pull);
    if (free) limb.addScaledVector(free, -limb.dot(free));
    push(weight * limb.x);
    push(weight * limb.y);
    push(weight * limb.z);
  };
}

/** Holds a named anatomical angle (`hip_L.flex`, `elbow_R.flex`, etc.) at `targetDeg` degrees. */
export function lockAngle(body: Body, angleKey: string, targetDeg: number, weight = 15): Goal {
  const targetRad = rad(targetDeg);
  // Fail fast if the joint portion of angleKey does not exist on the body.
  const jointName = angleKey.split(".")[0];
  if (body.index[jointName] === undefined) throw new Error(`Unknown joint in lockAngle: ${angleKey}`);
  return ({ angles: a, push }) => {
    const val = a[angleKey];
    if (val === undefined) throw new Error(`Unknown angle key in lockAngle: ${angleKey}`);
    push(weight * (val - targetRad));
  };
}

/**
 * Holds a measured quantity inside a range and leaves it alone there. This is how a cue enters a rep posed by least
 * effort: "about 45 to 75 degrees", "slightly", "no further than" say where the lifter may be, and the muscles say
 * where in it he is.
 */
export function within(read: (context: GoalContext) => number, lo: number, hi: number, weight: number): Goal {
  return (context) => {
    const value = read(context);
    context.push(weight * (Math.max(0, lo - value) + Math.max(0, value - hi)));
  };
}

/** Holds a named anatomical angle inside a range of degrees. */
export function angleWithin(body: Body, angleKey: string, loDeg: number, hiDeg: number, weight = 15): Goal {
  if (body.index[angleKey.split(".")[0]] === undefined) throw new Error(`Unknown joint in angleWithin: ${angleKey}`);
  return within(({ angles }) => angles[angleKey], rad(loDeg), rad(hiDeg), weight);
}

const bend = new Vector3();
const leg = new Vector3();
const foot = new Vector3();
const heelPoint = new Vector3();

/**
 * How far the knee bends off the line its foot points along, in metres, positive toward the outside. A straight
 * leg reads zero whatever the stance width, since only the direction the knee travels in counts.
 */
export function kneeOffFootLine(body: Body, frame: Frame, side: "L" | "R") {
  const hip = frame.pos[body.index[`hip_${side}`]];
  const ankle = frame.pos[body.index[`ankle_${side}`]];
  leg.subVectors(ankle, hip);
  bend.subVectors(frame.pos[body.index[`knee_${side}`]], hip);
  bend.addScaledVector(leg, -bend.dot(leg) / leg.lengthSq());
  const heel = body.anchors[`heel_${side}`];
  const toe = body.anchors[`secondToe_${side}`];
  worldPoint(frame, heel.joint, heel.local, heelPoint);
  worldPoint(frame, toe.joint, toe.local, foot).sub(heelPoint).setY(0).normalize();
  return (side === "L" ? 1 : -1) * (bend.x * foot.z - bend.z * foot.x);
}

export const kneeOverToes =
  (body: Body, side: "L" | "R", weight: number): Goal =>
  ({ frame, push }) =>
    push(weight * kneeOffFootLine(body, frame, side));

const com = new Vector3();
const part = new Vector3();

/**
 * Pulls the combined centre of mass of the lifter and the weight toward a fore-aft position, the way a standing
 * lifter keeps it over the feet. `loads` are the anchors carrying weight, in kilograms each.
 */
export function balance(
  body: Body,
  loads: { anchor: string; kg: number }[],
  z: number,
  weight: number,
): Goal {
  return ({ frame, push }) => {
    com.set(0, 0, 0);
    let mass = 0;
    for (const segment of body.segments) {
      com.addScaledVector(worldPoint(frame, segment.joint, segment.com, part), segment.mass);
      mass += segment.mass;
    }
    for (const load of loads) {
      const anchor = body.anchors[load.anchor];
      com.addScaledVector(worldPoint(frame, anchor.joint, anchor.local, part), load.kg);
      mass += load.kg;
    }
    push(weight * (com.z / mass - z));
  };
}

/**
 * The left and right degrees of freedom that mirror each other (`q[left] === sign * q[right]`), for the left joints
 * `paired` accepts, and the spine's sideways bend and twist, which mirroring holds at zero.
 */
export function mirrorPairs(body: Body, paired: (name: string) => boolean): { pairs: [number, number, number][]; centred: number[] } {
  const pairs: [number, number, number][] = [];
  const centred: number[] = [];
  for (const joint of body.joints) {
    if (joint.side === null && joint.kind === "ball") centred.push(joint.dofStart + 1, joint.dofStart + 2);
    if (joint.side !== "L" || !paired(joint.name)) continue;
    const twin = body.joints[body.index[`${joint.name.slice(0, -2)}_R`]];
    if (joint.kind === "ball") pairs.push([joint.dofStart, twin.dofStart, 1], [joint.dofStart + 1, twin.dofStart + 1, -1], [joint.dofStart + 2, twin.dofStart + 2, -1]);
    else joint.dofs.forEach((_, n) => pairs.push([joint.dofStart + n, twin.dofStart + n, 1]));
  }
  return { pairs, centred };
}

export const LEG_JOINTS = /^(hip|knee|ankle|toes)_/;

/**
 * Holds a two-sided lift symmetric: each right joint mirrors its left twin and the spine stays in the midline.
 * Without it the two arms can settle on different answers wherever a pose leaves the elbow free to swivel.
 * `legs: false` leaves the legs to a staggered stance; the hips stay square and centred either way.
 */
export function mirrored(body: Body, weight: number, options: { legs?: boolean } = {}): Goal {
  const { legs = true } = options;
  const { pairs, centred } = mirrorPairs(body, (name) => legs || !LEG_JOINTS.test(name));
  const zero = [0, ...centred];
  return ({ q, push }) => {
    for (const [left, right, sign] of pairs) push(weight * (q[left] - sign * q[right]));
    for (const index of zero) push(weight * q[index]);
    squareHips(weight, q, push);
  };
}

const hips = new Vector3();
/**
 * Lays the hip line along the room's left-right axis, either way round, so a lifter turned to face the other way is as
 * square as one facing forward and the pelvis pitches freely: read off its rotation vector's components instead, a
 * half turn about the vertical was the farthest a pose could be from square.
 */
export function squareHips(weight: number, q: ArrayLike<number>, push: (r: number) => void) {
  hipLine(q, hips);
  push(weight * hips.y);
  push(weight * hips.z);
}
