import { readFileSync } from "node:fs";
import { join } from "node:path";
import { SkinPose } from "../viewer/figure";
import { decodeLifter, type LifterAsset } from "../viewer/lifter-asset";
import type { Body } from "./body";
import type { Kinematics, Sequence } from "./exercise";
import { loadSceneGlbs, type PlacedPrimitive, type PrimitiveMesh } from "./glb-collision";
import { newCrossings, TriBvh, type Crossings } from "./tri-bvh";
import type { Issue } from "./validate";

/**
 * Clipping measured on what is drawn: the lifter's skinned mesh against the equipment's meshes, against itself,
 * against the floor and against the cables. The capsule checks in `validate.ts` and `glb-collision.ts` are what the
 * solver can afford to avoid; this is what a viewer sees, so it is the one a rep has to pass.
 *
 * Everything rests on one fact: the lifter and every piece of equipment are closed surfaces wound the same way, so
 * the crossings along any ray from a point say how many solids the point is inside.
 */

const LIFTER_PATH = join(import.meta.dir, "..", "viewer", "assets", "lifter.bin");

/** Which part of the body each rig joint's skin belongs to. Limbs carry their side. */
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

/**
 * How far each part's flesh gives against something rigid, in metres: glutes and thighs most, a skull hardly at all.
 * A pad gives `PAD_GIVE` more. These are what a lifter's own weight or grip does, not room to hide a clip in.
 */
const FLESH_GIVE: Record<string, number> = {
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
const PAD_GIVE = 0.025;

/** Past its allowance, overlap this deep is a warning and this deep an error: about where it shows at a glance. */
const WARN_EXCESS = 0.004;
const ERROR_EXCESS = 0.015;

/** A finding needs this many vertices past the warning depth, so one ray that grazed an edge can't raise one. */
const MIN_VERTICES = 3;
const INSIDE_OFFSET = 5e-4;
/** No part of the body is thicker than this along a skin normal, so equipment further in than this is another part's. */
const REACH = 0.3;
/** How far a way out of another part of the body is looked for. */
const SELF_REACH = 0.2;
/** Of the eight lines cast out of a point, how many must find it inside another part of the body. */
const SELF_VOTES = 6;

const AXES: [number, number, number][] = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
];
/** Directions no mesh is aligned with, for counting crossings a second and third time. */
const SKEW: [number, number, number][] = [
  [0.3713, 0.8127, 0.4492],
  [-0.6124, 0.2917, -0.7347],
];

interface SkinTopology {
  asset: LifterAsset;
  regions: string[];
  /** Each region's name without its side. */
  base: string[];
  vertexRegion: Uint8Array;
  triRegion: Uint8Array;
}

let topology: SkinTopology | null = null;

const skins = new WeakMap<Body, SkinPose>();

/**
 * The lifter's skin for a body, posed with a sequence's grips. Building one solves both hands' grips, which costs a
 * few hundred milliseconds, so every check that skins the same rep shares it.
 */
export function posedSkin(body: Body, grips: Sequence["grips"]) {
  let skin = skins.get(body);
  if (!skin) skins.set(body, (skin = new SkinPose(skinTopology(body).asset, body)));
  skin.setGrip(grips);
  return skin;
}

function skinTopology(body: Body): SkinTopology {
  if (topology) return topology;
  const asset = decodeLifter(new Uint8Array(readFileSync(LIFTER_PATH)).buffer as ArrayBuffer);
  const regions: string[] = [];
  const regionIndex = (name: string) => {
    const at = regions.indexOf(name);
    return at >= 0 ? at : regions.push(name) - 1;
  };
  const jointRegion = body.joints.map((joint) => {
    const base = REGION_OF_JOINT[joint.side ? joint.name.slice(0, -2) : joint.name];
    if (!base) throw new Error(`No skin region for joint ${joint.name}`);
    return regionIndex(joint.side ? `${base}_${joint.side}` : base);
  });
  for (const finger of asset.fingers) jointRegion.push(regionIndex(`hand_${finger.side}`));

  const vertexCount = asset.positions.length / 3;
  const vertexRegion = new Uint8Array(vertexCount);
  for (let v = 0; v < vertexCount; v++) {
    let best = 0;
    for (let k = 1; k < 4; k++) if (asset.skinWeight[v * 4 + k] > asset.skinWeight[v * 4 + best]) best = k;
    vertexRegion[v] = jointRegion[asset.skinIndex[v * 4 + best]];
  }

  const triCount = asset.indices.length / 3;
  const triRegion = new Uint8Array(triCount);
  for (let t = 0; t < triCount; t++) {
    const a = vertexRegion[asset.indices[t * 3]];
    const b = vertexRegion[asset.indices[t * 3 + 1]];
    const c = vertexRegion[asset.indices[t * 3 + 2]];
    triRegion[t] = a === b || a === c ? a : b === c ? b : a;
  }

  topology = { asset, regions, base: regions.map((name) => name.replace(/_[LR]$/, "")), vertexRegion, triRegion };
  return topology;
}

interface SceneMesh {
  placed: PlacedPrimitive;
  bvh: TriBvh;
  /** The world-to-mesh transform's three rows. */
  inv: Float64Array;
  /** True when the node mirrors its mesh, which turns every triangle inside out. */
  flip: boolean;
}

const meshBvh = new WeakMap<PrimitiveMesh, TriBvh>();

function sceneMesh(placed: PlacedPrimitive): SceneMesh {
  let bvh = meshBvh.get(placed.prim);
  if (!bvh) {
    const indices = new Uint32Array(placed.prim.triCount * 3);
    for (let i = 0; i < indices.length; i++) indices[i] = i;
    bvh = new TriBvh(placed.prim.tris, indices);
    meshBvh.set(placed.prim, bvh);
  }
  const e = placed.invWorld.elements;
  return {
    placed,
    bvh,
    inv: Float64Array.of(e[0], e[4], e[8], e[12], e[1], e[5], e[9], e[13], e[2], e[6], e[10], e[14]),
    flip: placed.world.determinant() < 0,
  };
}

/** Rays against every mesh of the scene at once, each crossing tagged with the mesh it is on. */
class SceneRays {
  readonly hits: Crossings = newCrossings();
  mesh: Int32Array = new Int32Array(256);
  order: Int32Array = new Int32Array(256);

  constructor(readonly meshes: SceneMesh[]) {}

  /** Collects the crossings of a world ray with the meshes listed in `among`, or with all of them. */
  cast(
    ox: number, oy: number, oz: number,
    dx: number, dy: number, dz: number,
    tMin: number,
    tMax: number,
    among?: ArrayLike<number>,
    amongCount = among?.length ?? 0,
  ) {
    const { hits, meshes } = this;
    hits.count = 0;
    const total = among ? amongCount : meshes.length;
    for (let k = 0; k < total; k++) {
      const index = among ? among[k] : k;
      const mesh = meshes[index];
      if (!rayMeetsBox(mesh.placed, ox, oy, oz, dx, dy, dz, tMin, tMax)) continue;
      const m = mesh.inv;
      const from = hits.count;
      mesh.bvh.crossings(
        m[0] * ox + m[1] * oy + m[2] * oz + m[3],
        m[4] * ox + m[5] * oy + m[6] * oz + m[7],
        m[8] * ox + m[9] * oy + m[10] * oz + m[11],
        m[0] * dx + m[1] * dy + m[2] * dz,
        m[4] * dx + m[5] * dy + m[6] * dz,
        m[8] * dx + m[9] * dy + m[10] * dz,
        hits,
        tMin,
        tMax,
      );
      if (this.mesh.length < hits.t.length) {
        const grown = new Int32Array(hits.t.length);
        grown.set(this.mesh);
        this.mesh = grown;
      }
      for (let i = from; i < hits.count; i++) {
        this.mesh[i] = index;
        if (mesh.flip) hits.sign[i] = -hits.sign[i];
      }
    }
    return hits.count;
  }

  /** How many solids the ray's origin is inside, from the crossings last cast along an unbounded ray. */
  winding() {
    let sum = 0;
    for (let i = 0; i < this.hits.count; i++) sum += this.hits.sign[i];
    return sum;
  }

  /** The crossings last cast, nearest first. */
  sorted() {
    this.order = sortByDistance(this.hits, this.order);
    return this.order;
  }
}

function sortByDistance(hits: Crossings, order: Int32Array): Int32Array {
  if (order.length < hits.count) order = new Int32Array(hits.t.length);
  for (let i = 0; i < hits.count; i++) {
    let j = i;
    while (j > 0 && hits.t[order[j - 1]] > hits.t[i]) {
      order[j] = order[j - 1];
      j--;
    }
    order[j] = i;
  }
  return order;
}

function rayMeetsBox(
  placed: PlacedPrimitive,
  ox: number, oy: number, oz: number,
  dx: number, dy: number, dz: number,
  tMin: number,
  tMax: number,
) {
  const lo = placed.worldMin;
  const hi = placed.worldMax;
  let near = tMin;
  let far = tMax;
  let a = (lo.x - ox) / dx, b = (hi.x - ox) / dx;
  near = Math.max(near, a < b ? a : b);
  far = Math.min(far, a < b ? b : a);
  a = (lo.y - oy) / dy;
  b = (hi.y - oy) / dy;
  near = Math.max(near, a < b ? a : b);
  far = Math.min(far, a < b ? b : a);
  a = (lo.z - oz) / dz;
  b = (hi.z - oz) / dz;
  near = Math.max(near, a < b ? a : b);
  far = Math.min(far, a < b ? b : a);
  return far >= near;
}

/** The three deepest readings of one thing in one frame, so the finding can rest on the third. */
class Deepest {
  readonly depth = [0, 0, 0];
  count = 0;
  add(depth: number) {
    this.count++;
    const d = this.depth;
    if (depth > d[0]) {
      d[2] = d[1];
      d[1] = d[0];
      d[0] = depth;
    } else if (depth > d[1]) {
      d[2] = d[1];
      d[1] = depth;
    } else if (depth > d[2]) d[2] = depth;
  }
  /** The depth at least `MIN_VERTICES` readings reach. */
  get agreed() {
    return this.depth[MIN_VERTICES - 1];
  }
}

export interface SkinFinding {
  kind: "equipment" | "self" | "floor" | "cable";
  /** The part of the body, or the cable. */
  part: string;
  /** What it is in: an equipment mesh, another part of the body, or the floor. */
  into: string;
  /** How far in, at the worst frame, in metres, and how much of that the surfaces give. */
  depth: number;
  allowed: number;
  worstFrame: number;
  frames: number[];
}

export interface SkinValidationOptions {
  /** Extra directories to search for `<id>.glb` files before the repo defaults. */
  modelDirs?: string[];
  /** Every how many frames the meshes are checked; the start, the peak and the last frame always are. Default 2. */
  frameStride?: number;
}

function fleshGive(base: string) {
  return FLESH_GIVE[base] ?? 0.008;
}

function equipmentGive(base: string, mesh: SceneMesh) {
  return fleshGive(base) + (mesh.placed.prim.semantic === "mat_pad" ? PAD_GIVE : 0);
}

/**
 * How far two parts that fold against each other at a joint overlap on a mesh whose flesh can't squash: a calf
 * against its hamstring, an arm against the ribs. The rig reads about a centimetre under these in the deepest
 * positions a lifter reaches, so past them a limb has gone through the part, not folded against it.
 */
const CREASE_GIVE: Record<string, number> = {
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
function selfGive(regionA: string, regionB: string) {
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

/**
 * Every place the lifter's mesh overlaps something through the rep, deepest frame first, before any threshold: what
 * the validator reports from, and what calibrating its thresholds reads.
 */
export async function skinFindings(
  body: Body,
  sequence: Sequence,
  kin: Kinematics,
  options: SkinValidationOptions = {},
): Promise<SkinFinding[]> {
  const count = sequence.poses.length;
  if (count === 0) return [];
  const topo = skinTopology(body);
  const { asset, regions, base, vertexRegion, triRegion } = topo;
  const regionCount = regions.length;
  const vertexCount = asset.positions.length / 3;
  const skin = posedSkin(body, sequence.grips);
  const scene = await loadSceneGlbs(sequence, options.modelDirs);

  const stride = Math.max(1, options.frameStride ?? 2);
  const peak = Math.min(count - 1, Math.max(0, sequence.phases[1]?.from ?? Math.floor(count / 2)));
  const frameSet = new Set<number>([0, peak, count - 1]);
  for (let f = 0; f < count; f += stride) frameSet.add(f);
  const sampleFrames = [...frameSet].sort((a, b) => a - b);

  const P = new Float32Array(vertexCount * 3);
  const N = new Float32Array(vertexCount * 3);
  const bodyBvh = new TriBvh(asset.positions, asset.indices);
  const bodyHits = newCrossings();
  let bodyOrder: Int32Array = new Int32Array(256);
  const regionBox = new Float64Array(regionCount * 6);
  const regionMeshes: number[][] = regions.map(() => []);
  const containing = new Int32Array(64);
  const nearby = new Int32Array(256);

  const found = new Map<string, SkinFinding & { excess: number }>();
  const frameDeepest = new Map<string, { deepest: Deepest; finding: Omit<SkinFinding, "depth" | "worstFrame" | "frames"> }>();
  const note = (kind: SkinFinding["kind"], part: string, into: string, depth: number, allowed: number) => {
    const key = `${kind}|${part}|${into}`;
    let entry = frameDeepest.get(key);
    if (!entry) frameDeepest.set(key, (entry = { deepest: new Deepest(), finding: { kind, part, into, allowed } }));
    entry.deepest.add(depth);
  };
  const closeFrame = (f: number, minimum: number) => {
    for (const [key, { deepest, finding }] of frameDeepest) {
      const depth = minimum === 1 ? deepest.depth[0] : deepest.agreed;
      if (depth - finding.allowed <= 0) continue;
      const entry = found.get(key);
      if (!entry) found.set(key, { ...finding, depth, worstFrame: f, frames: [f], excess: depth - finding.allowed });
      else {
        entry.frames.push(f);
        if (depth > entry.depth) {
          entry.depth = depth;
          entry.worstFrame = f;
          entry.excess = depth - finding.allowed;
        }
      }
    }
    frameDeepest.clear();
  };

  let staticMeshes: SceneMesh[] | null = null;
  let lastPose: number[] | null = null;

  for (const f of sampleFrames) {
    const pose = sequence.poses[f];
    // A held position is the frame before it again.
    if (lastPose && f !== peak && pose.every((value, i) => Math.abs(value - lastPose![i]) < 1e-9)) continue;
    lastPose = pose;

    skin.pose(kin.frames[f]);
    skin.skinned(P, N);
    bodyBvh.refit(P);

    regionBox.fill(Infinity);
    for (let r = 0; r < regionCount; r++) for (let a = 3; a < 6; a++) regionBox[r * 6 + a] = -Infinity;
    for (let v = 0; v < vertexCount; v++) {
      const r = vertexRegion[v] * 6;
      for (let a = 0; a < 3; a++) {
        const value = P[v * 3 + a];
        if (value < regionBox[r + a]) regionBox[r + a] = value;
        if (value > regionBox[r + 3 + a]) regionBox[r + 3 + a] = value;
      }
    }

    const placed = scene.placedAt(f);
    const statics = (staticMeshes ??= placed.statics.map(sceneMesh));
    if (sequence.glbStates?.length) staticMeshes = null;
    const meshes = [...statics, ...placed.props.map(sceneMesh)];
    const rays = new SceneRays(meshes);
    for (let r = 0; r < regionCount; r++) {
      const list = regionMeshes[r];
      list.length = 0;
      const b = r * 6;
      for (let m = 0; m < meshes.length; m++) {
        const { worldMin: lo, worldMax: hi } = meshes[m].placed;
        if (
          lo.x <= regionBox[b + 3] + REACH / 2 && hi.x >= regionBox[b] - REACH / 2 &&
          lo.y <= regionBox[b + 4] + REACH / 2 && hi.y >= regionBox[b + 1] - REACH / 2 &&
          lo.z <= regionBox[b + 5] + REACH / 2 && hi.z >= regionBox[b + 2] - REACH / 2
        )
          list.push(m);
      }
    }

    const meshName = (mesh: SceneMesh) =>
      `${mesh.placed.ownerId.replace(/^machines\//, "")} ${mesh.placed.nodeName || "mesh"} (${mesh.placed.prim.semantic ?? mesh.placed.prim.materialName})`;

    /** How far the point is from getting out of the equipment it is `inside` layers deep in, and through which mesh. */
    const wayOut = (px: number, py: number, pz: number, nx: number, ny: number, nz: number, inside: number) => {
      let best = 0.5;
      let through = -1;
      let nearCount = -1;
      for (let d = -1; d < AXES.length; d++) {
        const dx = d < 0 ? -nx : AXES[d][0];
        const dy = d < 0 ? -ny : AXES[d][1];
        const dz = d < 0 ? -nz : AXES[d][2];
        if (nearCount < 0) rays.cast(px, py, pz, dx, dy, dz, 0, best);
        else rays.cast(px, py, pz, dx, dy, dz, 0, best, nearby, nearCount);
        const order = rays.sorted();
        let layers = inside;
        for (let i = 0; i < rays.hits.count; i++) {
          const hit = order[i];
          layers -= rays.hits.sign[hit];
          if (layers > 0) continue;
          if (rays.hits.t[hit] < best) {
            best = rays.hits.t[hit];
            through = rays.mesh[hit];
          }
          break;
        }
        if (nearCount < 0) {
          // Only meshes within the first way out can offer a shorter one.
          nearCount = 0;
          for (let m = 0; m < meshes.length && nearCount < nearby.length; m++) {
            const { worldMin: lo, worldMax: hi } = meshes[m].placed;
            if (
              px >= lo.x - best && px <= hi.x + best &&
              py >= lo.y - best && py <= hi.y + best &&
              pz >= lo.z - best && pz <= hi.z + best
            )
              nearby[nearCount++] = m;
          }
        }
      }
      return { depth: best, through };
    };

    for (let v = 0; v < vertexCount; v++) {
      const region = vertexRegion[v];
      const part = regions[region];
      const partBase = base[region];
      const px = P[v * 3], py = P[v * 3 + 1], pz = P[v * 3 + 2];
      const nx = N[v * 3], ny = N[v * 3 + 1], nz = N[v * 3 + 2];

      const floorGive = fleshGive(partBase);
      if (py < -floorGive) note("floor", part, "the floor", -py, floorGive);

      // The skin inside equipment: how far it is from the nearest way out of everything it is inside.
      const list = regionMeshes[region];
      let inCount = 0;
      for (let k = 0; k < list.length && inCount < containing.length; k++) {
        const { worldMin: lo, worldMax: hi } = meshes[list[k]].placed;
        if (px >= lo.x && px <= hi.x && py >= lo.y && py <= hi.y && pz >= lo.z && pz <= hi.z) containing[inCount++] = list[k];
      }
      if (inCount > 0) {
        rays.cast(px, py, pz, -nx, -ny, -nz, 0, Infinity, containing, inCount);
        let inside = rays.winding();
        if (inside > 0) {
          // Counted again along another line, and a third time when the two disagree: a ray can graze an edge.
          rays.cast(px, py, pz, SKEW[0][0], SKEW[0][1], SKEW[0][2], 0, Infinity, containing, inCount);
          const second = rays.winding();
          if (second !== inside) {
            rays.cast(px, py, pz, SKEW[1][0], SKEW[1][1], SKEW[1][2], 0, Infinity, containing, inCount);
            inside = rays.winding() === second ? second : inside;
          }
        }
        if (inside > 0) {
          const { depth, through } = wayOut(px, py, pz, nx, ny, nz, inside);
          if (through >= 0 && depth > fleshGive(partBase))
            note("equipment", part, meshName(meshes[through]), depth, equipmentGive(partBase, meshes[through]));
        }
      }

      // One ray in through the skin serves the rest: how thick the body is here, what equipment lies inside it,
      // and whether the skin itself is inside another part.
      let selfCandidate = false;
      for (let r = 0; r < regionCount && !selfCandidate; r++) {
        if (r === region) continue;
        const b = r * 6;
        selfCandidate =
          px >= regionBox[b] && px <= regionBox[b + 3] &&
          py >= regionBox[b + 1] && py <= regionBox[b + 4] &&
          pz >= regionBox[b + 2] && pz <= regionBox[b + 5];
      }
      const ox = px - nx * INSIDE_OFFSET, oy = py - ny * INSIDE_OFFSET, oz = pz - nz * INSIDE_OFFSET;
      const equipmentHits = list.length ? rays.cast(ox, oy, oz, -nx, -ny, -nz, 0, REACH, list) : 0;
      if (!selfCandidate && equipmentHits === 0) continue;

      bodyHits.count = 0;
      bodyBvh.crossings(ox, oy, oz, -nx, -ny, -nz, bodyHits);
      if (bodyHits.count === 0) continue;
      bodyOrder = sortByDistance(bodyHits, bodyOrder);
      // A normal that doesn't point out of the body (a crease, an eyelid) says nothing about what is inside it.
      if (bodyHits.sign[bodyOrder[0]] < 0) continue;
      const thickness = bodyHits.t[bodyOrder[0]];

      for (let i = 0; i < equipmentHits; i++) {
        const t = rays.hits.t[i];
        if (t >= thickness) continue;
        const mesh = meshes[rays.mesh[i]];
        const allowed = equipmentGive(partBase, mesh);
        // The equipment's surface inside the body is no deeper than the nearer of the two skins the ray runs between.
        if (Math.min(t, thickness - t) <= allowed) continue;
        const depth = bodyBvh.nearest(ox - nx * t, oy - ny * t, oz - nz * t, Math.min(t, thickness - t));
        if (depth > allowed) note("equipment", part, meshName(mesh), depth, allowed);
      }

      if (!selfCandidate) continue;
      let layers = 0;
      for (let i = 0; i < bodyHits.count; i++) layers += bodyHits.sign[i];
      if (layers < 2) continue;
      bodyHits.count = 0;
      bodyBvh.crossings(ox, oy, oz, SKEW[0][0], SKEW[0][1], SKEW[0][2], bodyHits);
      let again = 0;
      for (let i = 0; i < bodyHits.count; i++) again += bodyHits.sign[i];
      if (again < 2) continue;

      // Just outside this skin the point is inside `layers - 1` other pieces of body, which may be folds of its own
      // part: a deltoid over a raised arm, a finger in the next finger. Along each line out, the crossings that are
      // not its own part's skin say how many other parts it is inside, and where it leaves the last of them. Its own
      // crossings don't count either way: the way out of a thigh a calf is folded into runs back through the calf.
      const qx = px + nx * INSIDE_OFFSET, qy = py + ny * INSIDE_OFFSET, qz = pz + nz * INSIDE_OFFSET;
      let best = SELF_REACH;
      let other = -1;
      let votes = 0;
      for (let d = -2; d < AXES.length; d++) {
        const sign = d === -2 ? -1 : 1;
        const dx = d < 0 ? sign * nx : AXES[d][0];
        const dy = d < 0 ? sign * ny : AXES[d][1];
        const dz = d < 0 ? sign * nz : AXES[d][2];
        bodyHits.count = 0;
        bodyBvh.crossings(qx, qy, qz, dx, dy, dz, bodyHits);
        let left = 0;
        for (let i = 0; i < bodyHits.count; i++) if (triRegion[bodyHits.tri[i]] !== region) left += bodyHits.sign[i];
        if (left < 1) continue;
        votes++;
        bodyOrder = sortByDistance(bodyHits, bodyOrder);
        for (let i = 0; i < bodyHits.count; i++) {
          const hit = bodyOrder[i];
          if (bodyHits.t[hit] >= best) break;
          const through = triRegion[bodyHits.tri[hit]];
          if (through === region) continue;
          left -= bodyHits.sign[hit];
          if (left > 0) continue;
          best = bodyHits.t[hit];
          other = through;
          break;
        }
      }
      // A line that ran up the limb and left through a neighbour counts a part the skin is not inside, so most have
      // to agree. The shortest way out names the part.
      if (votes < SELF_VOTES || other < 0) continue;
      // Where two parts meet at a joint the neighbour's skin is right there, so a crease reads as shallow and only
      // skin from further along the limb reads as sunk.
      const into = other;
      const nearest = bodyBvh.nearest(px, py, pz, best, (tri) => triRegion[tri] === into);
      const depth = bodyBvh.nearestTri < 0 ? best : nearest;
      const [a, b] = part < regions[other] ? [part, regions[other]] : [regions[other], part];
      note("self", a, b, depth, selfGive(part, regions[other]));
    }
    closeFrame(f, MIN_VERTICES);

    // A cable through the body: sampled along its length, short of the end the lifter holds or wears.
    const tethers = sequence.tetherStates?.[f] ?? [];
    for (let index = 0; index < tethers.length; index++) {
      const def = sequence.tethers?.[index];
      const points = tethers[index].points;
      const radius = def?.radius ?? 0.004;
      let total = 0;
      for (let s = 0; s + 1 < points.length; s++) total += Math.hypot(...points[s].map((value, a) => value - points[s + 1][a]));
      let before = 0;
      for (let s = 0; s + 1 < points.length; s++) {
        const [ax, ay, az] = points[s];
        const [bx, by, bz] = points[s + 1];
        const length = Math.hypot(bx - ax, by - ay, bz - az);
        const steps = Math.max(1, Math.ceil(length / 0.015));
        for (let k = 0; k <= steps; k++) {
          const along = before + (length * k) / steps;
          if (total - along < CABLE_END) continue;
          const u = k / steps;
          const cx = ax + (bx - ax) * u, cy = ay + (by - ay) * u, cz = az + (bz - az) * u;
          const box = bodyBvh.box();
          if (cx < box[0] || cx > box[3] || cy < box[1] || cy > box[4] || cz < box[2] || cz > box[5]) continue;
          let inside = true;
          for (const dir of SKEW) {
            bodyHits.count = 0;
            bodyBvh.crossings(cx, cy, cz, dir[0], dir[1], dir[2], bodyHits);
            let layers = 0;
            for (let i = 0; i < bodyHits.count; i++) layers += bodyHits.sign[i];
            if (layers < 1) inside = false;
          }
          if (!inside) continue;
          const depth = bodyBvh.nearest(cx, cy, cz, 0.2) + radius;
          if (bodyBvh.nearestTri < 0) continue;
          note("cable", def?.id ?? `cable_${index}`, regions[triRegion[bodyBvh.nearestTri]], depth, CABLE_GIVE);
        }
        before += length;
      }
    }
    closeFrame(f, 1);
  }

  return [...found.values()]
    .sort((a, b) => b.excess - a.excess)
    .map(({ excess: _excess, ...finding }) => finding);
}

/** A cable may press this far into the skin it runs across, and its last stretch belongs to the hand or cuff on it. */
const CABLE_GIVE = 0.004;
const CABLE_END = 0.12;

const cm = (metres: number) => `${(metres * 100).toFixed(1)} cm`;

/** The lifter's mesh against everything drawn with it: an issue for each overlap past what the surfaces give. */
export async function validateSkinMotion(
  body: Body,
  sequence: Sequence,
  kin: Kinematics,
  options: SkinValidationOptions = {},
): Promise<Issue[]> {
  const issues: Issue[] = [];
  for (const finding of await skinFindings(body, sequence, kin, options)) {
    const excess = finding.depth - finding.allowed;
    if (excess <= WARN_EXCESS) continue;
    const title =
      finding.kind === "self"
        ? `${finding.part} and ${finding.into} pass through each other`
        : finding.kind === "floor"
          ? `${finding.part} sinks into the floor`
          : finding.kind === "cable"
            ? `${finding.part} passes through ${finding.into}`
            : `${finding.part} sinks into ${finding.into}`;
    issues.push({
      code: finding.kind === "self" ? "mesh-self" : finding.kind === "floor" ? "mesh-floor" : finding.kind === "cable" ? "cable-body" : "mesh-clip",
      severity: excess > ERROR_EXCESS ? "error" : "warning",
      title,
      detail: `${cm(finding.depth)} deep on the drawn mesh at frame ${finding.worstFrame}; ${cm(finding.allowed)} is what the surfaces give`,
      frames: finding.frames.map((frame) => [frame, frame]),
    });
  }
  return issues;
}
