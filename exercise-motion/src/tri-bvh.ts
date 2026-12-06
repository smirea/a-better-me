/**
 * A bounding-volume hierarchy over triangles that answers one question: every place a ray crosses the surface, and
 * which way. On a closed surface whose triangles wind counter-clockwise seen from outside, the crossings along any
 * ray from a point say how many solids the point is inside: one more exit than entry for each.
 */
export interface Crossings {
  count: number;
  /** Distance along the ray, in units of the direction's length. */
  t: Float64Array;
  /** +1 where the ray leaves a solid, -1 where it enters one. */
  sign: Int8Array;
  tri: Int32Array;
}

export function newCrossings(capacity = 256): Crossings {
  return { count: 0, t: new Float64Array(capacity), sign: new Int8Array(capacity), tri: new Int32Array(capacity) };
}

/** Squared distance from point P to triangle ABC (Ericson, Real-Time Collision Detection). */
export function pointTriangleDistSq(
  px: number, py: number, pz: number,
  ax: number, ay: number, az: number,
  bx: number, by: number, bz: number,
  cx: number, cy: number, cz: number,
): number {
  const abx = bx - ax, aby = by - ay, abz = bz - az;
  const acx = cx - ax, acy = cy - ay, acz = cz - az;
  const apx = px - ax, apy = py - ay, apz = pz - az;
  const d1 = abx * apx + aby * apy + abz * apz;
  const d2 = acx * apx + acy * apy + acz * apz;
  if (d1 <= 0 && d2 <= 0) return apx * apx + apy * apy + apz * apz;

  const bpx = px - bx, bpy = py - by, bpz = pz - bz;
  const d3 = abx * bpx + aby * bpy + abz * bpz;
  const d4 = acx * bpx + acy * bpy + acz * bpz;
  if (d3 >= 0 && d4 <= d3) return bpx * bpx + bpy * bpy + bpz * bpz;

  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) {
    const v = d1 / (d1 - d3);
    const dx = px - (ax + v * abx), dy = py - (ay + v * aby), dz = pz - (az + v * abz);
    return dx * dx + dy * dy + dz * dz;
  }

  const cpx = px - cx, cpy = py - cy, cpz = pz - cz;
  const d5 = abx * cpx + aby * cpy + abz * cpz;
  const d6 = acx * cpx + acy * cpy + acz * cpz;
  if (d6 >= 0 && d5 <= d6) return cpx * cpx + cpy * cpy + cpz * cpz;

  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) {
    const w = d2 / (d2 - d6);
    const dx = px - (ax + w * acx), dy = py - (ay + w * acy), dz = pz - (az + w * acz);
    return dx * dx + dy * dy + dz * dz;
  }

  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    const w = (d4 - d3) / (d4 - d3 + (d5 - d6));
    const dx = px - (bx + w * (cx - bx)), dy = py - (by + w * (cy - by)), dz = pz - (bz + w * (cz - bz));
    return dx * dx + dy * dy + dz * dz;
  }

  const denom = 1 / (va + vb + vc);
  const v = vb * denom, w = vc * denom;
  const dx = px - (ax + abx * v + acx * w), dy = py - (ay + aby * v + acy * w), dz = pz - (az + abz * v + acz * w);
  return dx * dx + dy * dy + dz * dz;
}

const LEAF = 6;

export class TriBvh {
  readonly triCount: number;
  /** Triangles in leaf order. */
  private readonly order: Int32Array;
  private readonly bounds: Float32Array;
  private readonly left: Int32Array;
  private readonly right: Int32Array;
  private readonly start: Int32Array;
  private readonly size: Int32Array;
  private nodes = 0;
  private readonly stack = new Int32Array(128);

  /**
   * `positions` holds xyz per vertex and `indices` three vertices per triangle. The tree is split once, on the
   * positions given here; `refit` then follows the vertices as they move, which is what a skinned mesh needs.
   */
  constructor(
    private positions: ArrayLike<number>,
    private readonly indices: ArrayLike<number>,
  ) {
    this.triCount = Math.floor(indices.length / 3);
    const max = Math.max(1, 2 * this.triCount);
    this.order = new Int32Array(this.triCount);
    this.bounds = new Float32Array(max * 6);
    this.left = new Int32Array(max).fill(-1);
    this.right = new Int32Array(max).fill(-1);
    this.start = new Int32Array(max);
    this.size = new Int32Array(max);
    const centroid = new Float32Array(this.triCount * 3);
    for (let t = 0; t < this.triCount; t++) {
      this.order[t] = t;
      for (let k = 0; k < 3; k++) {
        const v = indices[t * 3 + k] * 3;
        centroid[t * 3] += positions[v] / 3;
        centroid[t * 3 + 1] += positions[v + 1] / 3;
        centroid[t * 3 + 2] += positions[v + 2] / 3;
      }
    }
    if (this.triCount > 0) this.split(0, this.triCount, centroid);
    this.refit();
  }

  /** Nodes are laid out parent before children, so a pass from the last to the first rebuilds every box. */
  private split(start: number, count: number, centroid: Float32Array): number {
    const node = this.nodes++;
    this.start[node] = start;
    this.size[node] = count;
    if (count <= LEAF) return node;
    const lo = [Infinity, Infinity, Infinity];
    const hi = [-Infinity, -Infinity, -Infinity];
    for (let i = start; i < start + count; i++) {
      for (let a = 0; a < 3; a++) {
        const c = centroid[this.order[i] * 3 + a];
        if (c < lo[a]) lo[a] = c;
        if (c > hi[a]) hi[a] = c;
      }
    }
    const span = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]];
    const axis = span[0] >= span[1] && span[0] >= span[2] ? 0 : span[1] >= span[2] ? 1 : 2;
    if (span[axis] < 1e-9) return node;
    const middle = (lo[axis] + hi[axis]) / 2;
    let i = start;
    let j = start + count - 1;
    while (i <= j) {
      if (centroid[this.order[i] * 3 + axis] < middle) i++;
      else {
        const swap = this.order[i];
        this.order[i] = this.order[j];
        this.order[j] = swap;
        j--;
      }
    }
    let leftCount = i - start;
    if (leftCount === 0 || leftCount === count) leftCount = count >> 1;
    this.size[node] = 0;
    this.left[node] = this.split(start, leftCount, centroid);
    this.right[node] = this.split(start + leftCount, count - leftCount, centroid);
    return node;
  }

  /** Rebuilds every box from where the vertices are now, optionally from another array of the same layout. */
  refit(positions: ArrayLike<number> = this.positions) {
    this.positions = positions;
    const { bounds, indices, order } = this;
    for (let node = this.nodes - 1; node >= 0; node--) {
      const b = node * 6;
      if (this.left[node] < 0) {
        let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
        for (let i = this.start[node], end = i + this.size[node]; i < end; i++) {
          const t = order[i] * 3;
          for (let k = 0; k < 3; k++) {
            const v = indices[t + k] * 3;
            const x = positions[v], y = positions[v + 1], z = positions[v + 2];
            if (x < x0) x0 = x;
            if (x > x1) x1 = x;
            if (y < y0) y0 = y;
            if (y > y1) y1 = y;
            if (z < z0) z0 = z;
            if (z > z1) z1 = z;
          }
        }
        bounds[b] = x0;
        bounds[b + 1] = y0;
        bounds[b + 2] = z0;
        bounds[b + 3] = x1;
        bounds[b + 4] = y1;
        bounds[b + 5] = z1;
      } else {
        const l = this.left[node] * 6;
        const r = this.right[node] * 6;
        for (let a = 0; a < 3; a++) {
          bounds[b + a] = Math.min(bounds[l + a], bounds[r + a]);
          bounds[b + 3 + a] = Math.max(bounds[l + 3 + a], bounds[r + 3 + a]);
        }
      }
    }
  }

  /** The box round everything, as `[minX, minY, minZ, maxX, maxY, maxZ]`. */
  box(): ArrayLike<number> {
    return this.bounds.subarray(0, 6);
  }

  /** The triangle `nearest` last found, or -1 when nothing lay within its cutoff. */
  nearestTri = -1;

  /**
   * Distance from a point to the nearest triangle `accept` allows, or `cutoff` when none is nearer than that. It is
   * unsigned, so on a closed surface it is how far a point inside is from getting out.
   */
  nearest(px: number, py: number, pz: number, cutoff: number, accept?: (tri: number) => boolean) {
    this.nearestTri = -1;
    if (this.triCount === 0) return cutoff;
    const { bounds, positions, indices, order, stack } = this;
    let best = cutoff * cutoff;
    let top = 0;
    stack[top++] = 0;
    while (top > 0) {
      const node = stack[--top];
      const b = node * 6;
      const dx = px < bounds[b] ? bounds[b] - px : px > bounds[b + 3] ? px - bounds[b + 3] : 0;
      const dy = py < bounds[b + 1] ? bounds[b + 1] - py : py > bounds[b + 4] ? py - bounds[b + 4] : 0;
      const dz = pz < bounds[b + 2] ? bounds[b + 2] - pz : pz > bounds[b + 5] ? pz - bounds[b + 5] : 0;
      if (dx * dx + dy * dy + dz * dz >= best) continue;
      if (this.left[node] >= 0) {
        stack[top++] = this.left[node];
        stack[top++] = this.right[node];
        continue;
      }
      for (let i = this.start[node], end = i + this.size[node]; i < end; i++) {
        const tri = order[i];
        if (accept && !accept(tri)) continue;
        const a = indices[tri * 3] * 3, v1 = indices[tri * 3 + 1] * 3, v2 = indices[tri * 3 + 2] * 3;
        const d = pointTriangleDistSq(
          px, py, pz,
          positions[a], positions[a + 1], positions[a + 2],
          positions[v1], positions[v1 + 1], positions[v1 + 2],
          positions[v2], positions[v2 + 1], positions[v2 + 2],
        );
        if (d < best) {
          best = d;
          this.nearestTri = tri;
        }
      }
    }
    return Math.sqrt(best);
  }

  /**
   * Every crossing of the ray `origin + t * dir` with `t > tMin`, appended to `out` in no particular order. The
   * direction needn't be unit length, so a ray carried into a scaled mesh's own space keeps the world's `t`.
   */
  crossings(
    ox: number, oy: number, oz: number,
    dx: number, dy: number, dz: number,
    out: Crossings,
    tMin = 0,
    tMax = Infinity,
  ) {
    if (this.triCount === 0) return;
    const { bounds, positions, indices, order, stack } = this;
    const ix = 1 / dx, iy = 1 / dy, iz = 1 / dz;
    let top = 0;
    stack[top++] = 0;
    while (top > 0) {
      const node = stack[--top];
      const b = node * 6;
      // Slab test; a zero direction component gives infinities, which the comparisons carry through.
      let t0 = (bounds[b] - ox) * ix, t1 = (bounds[b + 3] - ox) * ix;
      let near = t0 < t1 ? t0 : t1, far = t0 < t1 ? t1 : t0;
      t0 = (bounds[b + 1] - oy) * iy;
      t1 = (bounds[b + 4] - oy) * iy;
      near = Math.max(near, t0 < t1 ? t0 : t1);
      far = Math.min(far, t0 < t1 ? t1 : t0);
      t0 = (bounds[b + 2] - oz) * iz;
      t1 = (bounds[b + 5] - oz) * iz;
      near = Math.max(near, t0 < t1 ? t0 : t1);
      far = Math.min(far, t0 < t1 ? t1 : t0);
      if (!(far >= Math.max(near, tMin)) || near > tMax) continue;
      if (this.left[node] >= 0) {
        stack[top++] = this.left[node];
        stack[top++] = this.right[node];
        continue;
      }
      for (let i = this.start[node], end = i + this.size[node]; i < end; i++) {
        const tri = order[i];
        const a = indices[tri * 3] * 3, v1 = indices[tri * 3 + 1] * 3, v2 = indices[tri * 3 + 2] * 3;
        const ax = positions[a], ay = positions[a + 1], az = positions[a + 2];
        const e1x = positions[v1] - ax, e1y = positions[v1 + 1] - ay, e1z = positions[v1 + 2] - az;
        const e2x = positions[v2] - ax, e2y = positions[v2 + 1] - ay, e2z = positions[v2 + 2] - az;
        const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x;
        const det = e1x * px + e1y * py + e1z * pz;
        if (det > -1e-14 && det < 1e-14) continue;
        const inv = 1 / det;
        const sx = ox - ax, sy = oy - ay, sz = oz - az;
        const u = (sx * px + sy * py + sz * pz) * inv;
        if (u < 0 || u > 1) continue;
        const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x;
        const v = (dx * qx + dy * qy + dz * qz) * inv;
        if (v < 0 || u + v > 1) continue;
        const t = (e2x * qx + e2y * qy + e2z * qz) * inv;
        if (t <= tMin || t > tMax) continue;
        if (out.count === out.t.length) grow(out);
        out.t[out.count] = t;
        // `det` is the direction dotted with the triangle's normal, negated: positive when the ray meets its front.
        out.sign[out.count] = det > 0 ? -1 : 1;
        out.tri[out.count] = tri;
        out.count++;
      }
    }
  }
}

function grow(out: Crossings) {
  const t = new Float64Array(out.t.length * 2);
  t.set(out.t);
  const sign = new Int8Array(out.sign.length * 2);
  sign.set(out.sign);
  const tri = new Int32Array(out.tri.length * 2);
  tri.set(out.tri);
  out.t = t;
  out.sign = sign;
  out.tri = tri;
}

/** Six times the volume a closed surface encloses: positive when its triangles wind counter-clockwise from outside. */
export function signedVolume(positions: ArrayLike<number>, indices: ArrayLike<number>) {
  let volume = 0;
  for (let t = 0; t + 2 < indices.length; t += 3) {
    const a = indices[t] * 3, b = indices[t + 1] * 3, c = indices[t + 2] * 3;
    volume +=
      positions[a] * (positions[b + 1] * positions[c + 2] - positions[b + 2] * positions[c + 1]) -
      positions[a + 1] * (positions[b] * positions[c + 2] - positions[b + 2] * positions[c]) +
      positions[a + 2] * (positions[b] * positions[c + 1] - positions[b + 1] * positions[c]);
  }
  return volume;
}
