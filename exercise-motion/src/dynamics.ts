import { Vector3 } from "three";
import { solveCholesky } from "./math";

/** Gravity, in m/s². */
export const G = 9.81;

/** Half the width of the running mean, in frames: seven frames at 30 fps, a quarter of a second. */
const HALF = 3;

/**
 * One component of a looping path's acceleration, frame by frame, as the load analysis and the balance plan both
 * read it: the second difference, then one pass of the running mean, a quarter of a second wide, that never reaches
 * across a take-off or a landing. The pose spline is only smooth to its first derivative, so the raw second
 * difference jumps at every knot; one pass takes that out and keeps a step, a swing or a jump's push, which the three
 * passes a slow rep is read with (about 1 Hz) flatten. Averaging into the air frames would dilute a take-off's push
 * with the fall that follows it.
 */
export function pathAcceleration(values: ArrayLike<number>, fps: number, air: ArrayLike<boolean> | null, out = new Float64Array(values.length)) {
  const frames = values.length;
  const raw = new Float64Array(frames);
  const rate = fps * fps;
  for (let f = 0; f < frames; f++)
    raw[f] = (values[(f - 1 + frames) % frames] + values[(f + 1) % frames] - 2 * values[f]) * rate;
  for (let f = 0; f < frames; f++) {
    const inAir = air ? air[f] : false;
    let sum = 0;
    let count = 0;
    for (let k = -HALF; k <= HALF; k++) {
      const g = (f + k + frames) % frames;
      if (air && air[g] !== inAir) continue;
      sum += raw[g];
      count++;
    }
    out[f] = sum / count;
  }
  return out;
}

/** `pathAcceleration` of each of a set of points followed through the frames: `points[frame][point]`. */
export function pointAccelerations(points: Vector3[][], fps: number, air: ArrayLike<boolean> | null): Vector3[][] {
  const frames = points.length;
  const out = points.map((row) => row.map(() => new Vector3()));
  const values = new Float64Array(frames);
  const accel = new Float64Array(frames);
  for (let i = 0; i < (points[0]?.length ?? 0); i++)
    for (const axis of ["x", "y", "z"] as const) {
      for (let f = 0; f < frames; f++) values[f] = points[f][i][axis];
      pathAcceleration(values, fps, air, accel);
      for (let f = 0; f < frames; f++) out[f][i][axis] = accel[f];
    }
  return out;
}

/** A running mean over the looping rep, a quarter of a second wide. */
export function smoothed(raw: Vector3[][], passes = 1): Vector3[][] {
  const frames = raw.length;
  const out = raw.map((row, f) =>
    row.map((_, i) => {
      const sum = new Vector3();
      for (let k = -3; k <= 3; k++) sum.add(raw[(f + k + frames) % frames][i]);
      return sum.divideScalar(7);
    }),
  );
  return passes > 1 ? smoothed(out, passes - 1) : out;
}

export function accelerations(points: Vector3[][], fps: number, passes = 3) {
  const frames = points.length;
  // The pose spline is only smooth to its first derivative, so its second difference jumps at every knot, a few
  // frames apart. Left in, that noise moves a standing lifter's centre of pressure centimetres from frame to frame
  // and the calves and shins flicker to hold it. Three passes of the running mean come to a zero-lag low-pass near
  // 1 Hz, which keeps the accelerations of a rep that takes seconds and drops the knots.
  return smoothed(
    points.map((row, f) =>
      row.map((point, i) => {
        const before = points[(f - 1 + frames) % frames][i];
        const after = points[(f + 1) % frames][i];
        return new Vector3()
          .addVectors(before, after)
          .addScaledVector(point, -2)
          .multiplyScalar(fps * fps);
      }),
    ),
    passes,
  );
}

/**
 * The accelerations a rep whose weight moves is read with, the solve's plan and the load analysis alike:
 * `points[frame][point]`, the body's masses and then each load's hold. Each is read at the pace it moves
 * (`pointAccelerations`) but the loads in `held`, weights carried in the hand that don't swing, which keep the 1 Hz
 * a rep held still is read with: read at the pace of a step, a dumbbell hanging from the hand of a lifter stepping up
 * carried every wobble of the pose's path into the shoulders, and the side delts switched on and off five times.
 */
export function movingAccelerations(points: Vector3[][], fps: number, air: ArrayLike<boolean>, held: number[]): Vector3[][] {
  const out = pointAccelerations(points, fps, air);
  if (!held.length) return out;
  const slow = accelerations(
    points.map((row) => held.map((i) => row[i])),
    fps,
  );
  out.forEach((row, f) => held.forEach((i, h) => row[i].copy(slow[f][h])));
  return out;
}

/** One frame of a rep as the balance plan sees it. */
export interface PlanFrame {
  /** Where the floor pushes now, x and z, and the outline it must stay inside (x low, x high, z low, z high). Absent in the air. */
  cop?: [number, number];
  base?: [number, number, number, number];
  /** How far the centre of pressure moves when the whole body moves a metre across the floor... */
  shift: number;
  /** ...and when it accelerates at 1 m/s² across it: back by the height of its centre of mass over what the floor carries. */
  lever: number;
}

export interface PlanOptions {
  frames: PlanFrame[];
  /** Each frame's pose as a blend of knots: the weights the playback blends them with. */
  blend: { knot: number; weight: number }[][];
  knots: number;
  fps: number;
  air: boolean[];
  /** Knots a flight carries: each moves on the straight line between the knots it leaves and lands at, `u` of the way. */
  flying: { knot: number; from: number; to: number; u: number }[];
  /** How far inside the outline the centre of pressure is kept, in metres. */
  margin: number;
}

export interface Plan {
  /** How far to move each knot's centre of mass across the floor, x and z. */
  shift: [Float64Array, Float64Array];
  /** Each frame's acceleration from those moves, x and z. */
  accel: [Float64Array, Float64Array];
  /** The least margin left at any frame on the ground once they are made, in metres. */
  worst: number;
}

/** What a metre of move costs a knot, against the balance it buys. */
const TRACK = 1;
/**
 * What 1 m/s² of added acceleration costs a frame. A move of a few millimetres that flips from knot to knot buys as
 * much balance as a slow one of centimetres, and is a jitter: this makes a quick move cost more than a slow one by
 * the fourth power of its frequency, even at about 2 Hz.
 */
const ACCELERATE = 2e-4;
/** What a metre of the centre of pressure outside its band costs: the band is physics, not a preference. */
const BALANCE = 1e4;
/** What a metre off its straight line costs a knot in the air. */
const BALLISTIC = 1e3;
/**
 * What a metre of the centre of pressure moving between two frames costs. The ankles hold it where it is, so a centre
 * of pressure that wanders back and forth across the foot switches the calves and the shins on and off with it.
 */
const STEADY = 30;

/**
 * Moves the body across the floor, knot by knot, as little and as slowly as will keep where the floor pushes inside
 * the base at every frame on the ground: the centre of mass less its acceleration times its height over g, with every
 * moving load's pull in it (`PlanFrame`). A move of the whole body by `s` moves that point by `shift·s` and its
 * acceleration by `s̈`, which moves the point back by `lever·s̈`, so each axis is one small least-squares problem with
 * the band's edges as hinges, solved by fixing which edges hold and solving again until that stops changing.
 */
export function planBalance(options: PlanOptions): Plan {
  const { frames, blend, knots: K, fps, air, flying, margin } = options;
  const F = frames.length;
  // The frame shifts and accelerations a unit move of each knot makes, column by column.
  const moved = Array.from({ length: K }, () => new Float64Array(F));
  blend.forEach((parts, f) => parts.forEach(({ knot, weight }) => (moved[knot][f] += weight)));
  const sped = moved.map((column) => pathAcceleration(column, fps, air));
  const shift: [Float64Array, Float64Array] = [new Float64Array(K), new Float64Array(K)];
  const accel: [Float64Array, Float64Array] = [new Float64Array(F), new Float64Array(F)];
  let worst = Infinity;
  for (let axis = 0; axis < 2; axis++) {
    const rows: { f: number; coef: Float64Array; at: number; lo: number; hi: number }[] = [];
    frames.forEach((frame, f) => {
      if (!frame.cop || !frame.base) return;
      const coef = new Float64Array(K);
      for (let k = 0; k < K; k++) coef[k] = frame.shift * moved[k][f] - frame.lever * sped[k][f];
      // A base narrower than twice the margin (a foot on its toes, front to back) is held to its middle.
      const lo = frame.base[2 * axis];
      const hi = frame.base[2 * axis + 1];
      const inset = Math.min(margin, (hi - lo) / 2);
      rows.push({ f, coef, at: frame.cop[axis], lo: lo + inset, hi: hi - inset });
    });
    const fixed = new Float64Array(K * K);
    // The cost's linear part: twice it is added to the gradient of the quadratic `fixed`.
    const linear = new Float64Array(K);
    let constant = 0;
    for (let k = 0; k < K; k++) fixed[k * K + k] += TRACK;
    if (STEADY)
      rows.forEach((row, r) => {
        const next = rows[(r + 1) % rows.length];
        if (next.f !== (row.f + 1) % F) return;
        const change = next.at - row.at;
        for (let a = 0; a < K; a++) {
          const da = next.coef[a] - row.coef[a];
          if (!da) continue;
          linear[a] += STEADY * da * change;
          for (let b = 0; b < K; b++) fixed[a * K + b] += STEADY * da * (next.coef[b] - row.coef[b]);
        }
        constant += STEADY * change * change;
      });
    for (let f = 0; f < F; f++)
      for (let a = 0; a < K; a++) {
        if (!sped[a][f]) continue;
        for (let b = 0; b < K; b++) fixed[a * K + b] += ACCELERATE * sped[a][f] * sped[b][f];
      }
    for (const { knot, from, to, u } of flying) {
      const line = new Map<number, number>([[knot, 1]]);
      line.set(from, (line.get(from) ?? 0) - (1 - u));
      line.set(to, (line.get(to) ?? 0) - u);
      for (const [a, ca] of line) for (const [b, cb] of line) fixed[a * K + b] += BALLISTIC * ca * cb;
    }
    const s = shift[axis];
    const valueOf = (row: (typeof rows)[number], at: Float64Array) => {
      let value = row.at;
      for (let k = 0; k < K; k++) value += row.coef[k] * at[k];
      return value;
    };
    // The whole cost of a set of moves: convex and piecewise quadratic, so each step below only has to lower it.
    const cost = (at: Float64Array) => {
      let sum = constant;
      for (let a = 0; a < K; a++) {
        sum += 2 * linear[a] * at[a];
        for (let b = 0; b < K; b++) sum += at[a] * fixed[a * K + b] * at[b];
      }
      for (const row of rows) {
        const value = valueOf(row, at);
        const out = value < row.lo ? row.lo - value : value > row.hi ? value - row.hi : 0;
        sum += BALANCE * out * out;
      }
      return sum;
    };
    let current = cost(s);
    const trial = new Float64Array(K);
    for (let round = 0; round < 60; round++) {
      // Newton's step for the edges the moves sit past now, then back along it until the cost falls.
      const H = Float64Array.from(fixed);
      const g = linear.map((value) => -value);
      for (const row of rows) {
        const value = valueOf(row, s);
        const side = value < row.lo ? row.lo : value > row.hi ? row.hi : null;
        if (side === null) continue;
        for (let a = 0; a < K; a++) {
          if (!row.coef[a]) continue;
          g[a] += BALANCE * row.coef[a] * (side - row.at);
          for (let b = 0; b < K; b++) H[a * K + b] += BALANCE * row.coef[a] * row.coef[b];
        }
      }
      if (!solveCholesky(H, g, K)) throw new Error("planBalance: the plan's normal equations are singular");
      let step = 1;
      let next = Infinity;
      for (; step > 1e-3; step /= 2) {
        for (let k = 0; k < K; k++) trial[k] = s[k] + step * (g[k] - s[k]);
        next = cost(trial);
        if (next < current) break;
      }
      if (!(next < current)) break;
      s.set(trial);
      const gained = current - next;
      current = next;
      if (gained < 1e-9 * (1 + current)) break;
    }
    for (let f = 0; f < F; f++) for (let k = 0; k < K; k++) accel[axis][f] += sped[k][f] * s[k];
    for (const { f, coef, at } of rows) {
      let value = at;
      for (let k = 0; k < K; k++) value += coef[k] * s[k];
      worst = Math.min(worst, value - frames[f].base![2 * axis], frames[f].base![2 * axis + 1] - value);
    }
  }
  return { shift, accel, worst };
}
