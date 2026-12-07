import { Box3, Matrix4, Sphere, Vector3 } from "three";
import { CAMERA, openingCamera } from "../viewer/look";
import { anchorPoint, SIDES, type Body, type Side } from "./body";
import { compileParts } from "./equipment";
import type { Kinematics, Sequence } from "./exercise";
import { loadSceneGlbs, type PlacedPrimitive, type PrimitiveMesh } from "./glb-collision";
import { posedSkin } from "./skin-collision";
import { newCrossings, TriBvh } from "./tri-bvh";

/**
 * The checks that need the drawn scene: equipment passing through equipment, a carried weight through the floor,
 * and the opening camera losing the joints that work.
 */

/** Thresholds, set between what the audits measured on reps they call fine and on the ones they call defects. */
export const SCENE_LIMITS = {
  /** Metres one piece of equipment may sit inside another that it isn't built into. */
  overlap: 0.008,
  /** Metres a carried prop may dip below the floor. */
  propFloor: 0.005,
  /** How far outside the app's frame, as a share of its half-width, a working joint or the load may go. */
  offFrame: 0,
  /** Share of the working joints' and the load's sightlines from the opening camera that equipment may block. */
  occluded: 0.3,
  /** Degrees, on average, that the working joints and the load may move toward or away from the opening camera. */
  edgeOn: 65,
};

/** The app's detail-sheet player, which every tile and inline player is shaped like. */
const APP_ASPECT = 362 / 420;


export interface SceneReading {
  rule: "equipment-overlap" | "prop-floor" | "framing";
  key: string;
  value: number;
  limit: number;
  frames: number[];
  title: string;
  detail: string;
}

const cm = (metres: number) => `${(metres * 100).toFixed(1)} cm`;
const tidy = (id: string) => id.replace(/^machines\//, "");

const meshBvh = new WeakMap<PrimitiveMesh, { bvh: TriBvh; vertices: Float32Array }>();

/** A primitive's triangles as a BVH, and its distinct vertices. */
function primitive(prim: PrimitiveMesh) {
  let entry = meshBvh.get(prim);
  if (!entry) {
    const indices = new Uint32Array(prim.triCount * 3);
    for (let i = 0; i < indices.length; i++) indices[i] = i;
    const seen = new Set<string>();
    const vertices: number[] = [];
    for (let i = 0; i < prim.tris.length; i += 3) {
      const key = `${prim.tris[i].toFixed(4)},${prim.tris[i + 1].toFixed(4)},${prim.tris[i + 2].toFixed(4)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      vertices.push(prim.tris[i], prim.tris[i + 1], prim.tris[i + 2]);
    }
    entry = { bvh: new TriBvh(prim.tris, indices), vertices: Float32Array.from(vertices) };
    meshBvh.set(prim, entry);
  }
  return entry;
}

const boxesMeet = (a: PlacedPrimitive, b: PlacedPrimitive, margin = 0) =>
  a.worldMin.x <= b.worldMax.x + margin && a.worldMax.x >= b.worldMin.x - margin &&
  a.worldMin.y <= b.worldMax.y + margin && a.worldMax.y >= b.worldMin.y - margin &&
  a.worldMin.z <= b.worldMax.z + margin && a.worldMax.z >= b.worldMin.z - margin;

const SKEW = new Vector3(0.3713, 0.8127, 0.4492).normalize();
const SKEW2 = new Vector3(-0.6124, 0.2917, -0.7347).normalize();
const crossings = newCrossings();

/** How many solids of a closed mesh a local point is inside, counted along two lines so a grazed edge can't fool it. */
function inside(bvh: TriBvh, x: number, y: number, z: number) {
  const count = (dir: Vector3) => {
    crossings.count = 0;
    bvh.crossings(x, y, z, dir.x, dir.y, dir.z, crossings);
    let sum = 0;
    for (let i = 0; i < crossings.count; i++) sum += crossings.sign[i];
    return sum;
  };
  const first = count(SKEW);
  return first > 0 && count(SKEW2) > 0;
}

/** How deep any vertex of `a` sits inside `b`, in metres, tested where their boxes meet. */
export function depthInside(a: PlacedPrimitive, b: PlacedPrimitive) {
  const { vertices } = primitive(a.prim);
  const { bvh } = primitive(b.prim);
  const world = new Vector3();
  const there = new Vector3();
  let deepest = 0;
  for (let i = 0; i < vertices.length; i += 3) {
    world.set(vertices[i], vertices[i + 1], vertices[i + 2]).applyMatrix4(a.world);
    if (
      world.x < b.worldMin.x || world.x > b.worldMax.x ||
      world.y < b.worldMin.y || world.y > b.worldMax.y ||
      world.z < b.worldMin.z || world.z > b.worldMax.z
    )
      continue;
    there.copy(world).applyMatrix4(b.invWorld);
    if (!inside(bvh, there.x, there.y, there.z)) continue;
    deepest = Math.max(deepest, bvh.nearest(there.x, there.y, there.z, 0.3) * b.minScale);
  }
  return deepest;
}

const sameTransform = (a: Matrix4, b: Matrix4) => a.elements.every((value, i) => Math.abs(value - b.elements[i]) < 1e-5);

export async function sceneReadings(body: Body, sequence: Sequence, kin: Kinematics, working: string[]): Promise<SceneReading[]> {
  const out: SceneReading[] = [];
  const count = sequence.poses.length;
  const peak = sequence.phases[1]?.from ?? count >> 1;
  const sampled = [...new Set([0, peak, count - 1, ...Array.from({ length: Math.ceil(count / 6) }, (_, i) => i * 6)])]
    .filter((f) => f < count)
    .sort((a, b) => a - b);
  const scene = await loadSceneGlbs(sequence);
  const placed = sampled.map((f) => scene.placedAt(f));

  // Equipment against equipment. Parts of one machine that keep their place against each other through the rep are
  // built that way: in the model's rest pose, or set along an adjustment's travel (a carriage on its upright, a back
  // strut in its notch). Parts that move against each other and overlap at every frame are an axle in its housing or
  // a pulley on its swivel. What sinks in only somewhere along the rep, a lever through its stop, is a fault.
  const all = (s: number) => [...placed[s].statics, ...placed[s].props];
  const ids = (p: PlacedPrimitive) => `${tidy(p.ownerId)} ${p.nodeName || "mesh"} (${p.prim.semantic ?? p.prim.materialName})`;
  const depths = new Map<string, { a: string; b: string; sameOwner: boolean; depth: number[] }>();
  // Every sample lists the scene's parts in the same order, so a part is the same index from one sample to the next.
  const lists = sampled.map((_, s) => all(s));
  if (lists.some((list) => list.length !== lists[0].length)) throw new Error(`${sequence.id}: the scene's parts change between frames`);
  const stillSince = (k: number, s: number) => s > 0 && sameTransform(lists[s][k].world, lists[s - 1][k].world);
  const moves = lists.map((list, s) => list.map((_, k) => !stillSince(k, s)));
  const movesAgainst = (i: number, j: number) => {
    const first = lists[0][i].invWorld.clone().multiply(lists[0][j].world);
    return lists.some((list) => !sameTransform(first, list[i].invWorld.clone().multiply(list[j].world)));
  };
  const n = lists[0].length;
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++) {
      const a = lists[0][i];
      const b = lists[0][j];
      if (a.ownerId === b.ownerId && a.nodeName === b.nodeName) continue;
      // A machine draws its cable as a fixed line to the stack's rest height, so the rising stack swallows it.
      if (a.ownerId === b.ownerId && (a.prim.semantic === "mat_cable" || b.prim.semantic === "mat_cable")) continue;
      if (a.ownerId === b.ownerId && !movesAgainst(i, j)) continue;
      const depth = Array<number>(sampled.length).fill(0);
      for (let s = 0; s < sampled.length; s++) {
        if (s > 0 && !moves[s][i] && !moves[s][j]) {
          depth[s] = depth[s - 1];
          continue;
        }
        const [x, y] = [lists[s][i], lists[s][j]];
        if (boxesMeet(x, y)) depth[s] = Math.max(depthInside(x, y), depthInside(y, x));
      }
      depths.set(`${ids(a)}|${ids(b)}`, { a: ids(a), b: ids(b), sameOwner: a.ownerId === b.ownerId, depth });
    }
  for (const [pair, { a, b, sameOwner, depth }] of depths) {
    const worst = Math.max(...depth);
    if (worst <= 0 || (sameOwner && Math.min(...depth) > 0)) continue;
    const frames = sampled.filter((_, s) => depth[s] > SCENE_LIMITS.overlap);
    out.push({
      rule: "equipment-overlap",
      key: pair,
      value: worst,
      limit: SCENE_LIMITS.overlap,
      frames,
      title: `${a} passes through ${b}`,
      detail: `${cm(worst)} deep; two pieces of equipment can't share space unless they're built joined`,
    });
  }

  // A carried prop through the floor.
  sampled.forEach((f, s) => {
    for (const prop of placed[s].props) {
      if (prop.worldMin.y > -SCENE_LIMITS.propFloor) continue;
      const { vertices } = primitive(prop.prim);
      const v = new Vector3();
      let low = Infinity;
      for (let i = 0; i < vertices.length; i += 3) low = Math.min(low, v.set(vertices[i], vertices[i + 1], vertices[i + 2]).applyMatrix4(prop.world).y);
      if (-low > SCENE_LIMITS.propFloor)
        out.push({
          rule: "prop-floor",
          key: prop.ownerId,
          value: -low,
          limit: SCENE_LIMITS.propFloor,
          frames: [f],
          title: `${tidy(prop.ownerId)} sinks into the floor`,
          detail: `${cm(-low)} below it`,
        });
    }
  });

  // The skinned lifter's bounds, which the app's camera fits to.
  const skin = posedSkin(body, sequence.grips);
  const P = new Float32Array(skin.asset.positions.length);
  const lifterBox = new Box3();
  const point = new Vector3();
  for (let i = 0; i < 9; i++) {
    skin.pose(kin.frames[Math.round((i * (count - 1)) / 8)]);
    skin.skinned(P);
    for (let v = 0; v < P.length; v += 3) lifterBox.expandByPoint(point.set(P[v], P[v + 1], P[v + 2]));
  }

  out.push(...framing(body, sequence, kin, working, lifterBox, placed, sampled));
  return out;
}

/** What the app's opening camera shows: its eye and the projection the inline player uses. */
function openingView(sequence: Sequence, lifterBox: Box3) {
  const lifterSphere = lifterBox.getBoundingSphere(new Sphere());
  const everything = lifterBox.clone();
  for (const shape of compileParts(sequence.equipment)) everything.expandByPoint(shape.pos.clone().addScalar(shape.bound)).expandByPoint(shape.pos.clone().subScalar(shape.bound));
  const whole = everything.getBoundingSphere(new Sphere());
  const centre = lifterSphere.center.clone().lerp(whole.center, 0.25);
  if (sequence.cameraHint?.target) centre.set(...sequence.cameraHint.target);
  const radius = Math.max(lifterSphere.radius * 1.12, whole.radius * 0.62);
  const opening = openingCamera(sequence.cameraHint, sequence.support.kind === "lying");
  const distance = ((radius / Math.sin((CAMERA.fov * Math.PI) / 360)) * 1.04) / Math.min(1, APP_ASPECT * 1.15) / opening.zoom;
  const direction = new Vector3(...opening.direction).normalize();
  const eye = centre.clone().addScaledVector(direction, distance);
  const forward = direction.clone().negate();
  const right = forward.clone().cross(new Vector3(0, 1, 0)).normalize();
  const up = right.clone().cross(forward);
  const tanY = Math.tan((CAMERA.fov * Math.PI) / 360);
  return {
    eye,
    direction,
    /** Where a point lands in the frame, -1 to 1 across and up, and whether it is in front of the camera. */
    project(point: Vector3) {
      const v = point.clone().sub(eye);
      const depth = v.dot(forward);
      return { x: v.dot(right) / depth / (tanY * APP_ASPECT), y: v.dot(up) / depth / tanY, depth };
    },
  };
}

function framing(
  body: Body,
  sequence: Sequence,
  kin: Kinematics,
  working: string[],
  lifterBox: Box3,
  placed: { statics: PlacedPrimitive[]; props: PlacedPrimitive[] }[],
  sampled: number[],
): SceneReading[] {
  const view = openingView(sequence, lifterBox);
  const joints = [...new Set(working.map((key) => key.split(".")[0]).filter((joint) => body.index[joint] !== undefined))];
  // The load is every drawn part of what the lifter moves: a plate hidden behind an upright counts, not only the bar's middle.
  const points = (f: number, s: number) => {
    const frame = kin.frames[f];
    const list: [string, Vector3][] = joints.map((joint) => [joint, frame.pos[body.index[joint]].clone()]);
    for (const grasp of sequence.grasps ?? []) list.push([`grip_${grasp.side}`, anchorPoint(body, frame, `grip_${grasp.side}`)]);
    for (const part of placed[s].props) list.push([tidy(part.ownerId), part.worldMin.clone().add(part.worldMax).multiplyScalar(0.5)]);
    return list;
  };
  // Each point's reading, and the side of the body it is on: in a two-sided lift one clear side shows the whole rep,
  // so the far arm behind a backrest or the far plates beside the frame don't count against the view.
  const readings: { name: string; side: Side | null; frame: number; off: number; blocker: string | null }[] = [];
  const moved: Vector3[][] = [];
  sampled.forEach((f, s) => {
    const list = points(f, s);
    moved.push(list.map(([, p]) => p));
    const pelvis = kin.frames[f].pos[0];
    const across = new Vector3(1, 0, 0).applyQuaternion(kin.frames[f].rot[0]);
    for (const [name, point] of list) {
      const lateral = point.clone().sub(pelvis).dot(across);
      const side: Side | null = lateral > 0.05 ? "L" : lateral < -0.05 ? "R" : null;
      const at = view.project(point);
      const off = Math.max(Math.abs(at.x), Math.abs(at.y)) - 1;
      // A sightline from the eye to the point that crosses equipment on the way.
      const ray = point.clone().sub(view.eye);
      const length = ray.length();
      ray.divideScalar(length);
      let blocker: string | null = null;
      for (const mesh of placed[s].statics) {
        const { bvh } = primitive(mesh.prim);
        const o = view.eye.clone().applyMatrix4(mesh.invWorld);
        const d = view.eye.clone().addScaledVector(ray, length).applyMatrix4(mesh.invWorld).sub(o);
        crossings.count = 0;
        bvh.crossings(o.x, o.y, o.z, d.x, d.y, d.z, crossings, 0, 0.97);
        if (crossings.count > 0) {
          blocker = tidy(mesh.ownerId);
          break;
        }
      }
      readings.push({ name, side, frame: f, off, blocker });
    }
  });
  // The catalog names no action for some reps (walking), and with no load either there is nothing to keep in frame.
  if (!readings.length) return [];
  const views = (sequence.laterality ?? "bilateral") === "bilateral" ? SIDES.map((hidden) => readings.filter((r) => r.side !== hidden)).filter((list) => list.length) : [readings];
  const judge = (list: typeof readings) => {
    const worst = list.reduce((a, b) => (b.off > a.off ? b : a), list[0]);
    const blocked = list.filter((r) => r.blocker);
    return { worst, blocked, share: list.length ? blocked.length / list.length : 0 };
  };
  const judged = views.map(judge);
  const framed = judged.reduce((a, b) => (b.worst.off < a.worst.off ? b : a));
  const clear = judged.reduce((a, b) => (b.share < a.share ? b : a));
  const out: SceneReading[] = [];
  out.push({
    rule: "framing",
    key: "off-frame",
    value: framed.worst.off,
    limit: SCENE_LIMITS.offFrame,
    frames: [...new Set(readings.filter((r) => r.off > SCENE_LIMITS.offFrame && r.side === framed.worst.side).map((r) => r.frame))],
    title: "The opening camera cuts off what works",
    detail: `${framed.worst.name.replace(/_L$/, " (left)").replace(/_R$/, " (right)")} leaves the app's frame by ${Math.round(framed.worst.off * 100)}% of its half-width`,
  });
  const counts = new Map<string, number>();
  for (const r of clear.blocked) counts.set(r.blocker!, (counts.get(r.blocker!) ?? 0) + 1);
  const culprit = [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "equipment";
  out.push({
    rule: "framing",
    key: "occluded",
    value: clear.share,
    limit: SCENE_LIMITS.occluded,
    frames: clear.share > SCENE_LIMITS.occluded ? sampled : [],
    title: "Equipment hides what works from the opening camera",
    detail: `${Math.round(clear.share * 100)}% of the sightlines to the working joints and the load cross ${culprit}`,
  });
  // How much of the travel the camera sees across its view rather than along it, weighted by how far each point moves.
  let across = 0;
  let travel = 0;
  for (let k = 0; k < moved[0].length; k++) {
    const own = moved.map((points) => points[k]);
    const centre = own.reduce((sum, p) => sum.add(p), new Vector3()).divideScalar(own.length);
    for (const p of own) {
      const d = p.clone().sub(centre);
      const length = d.length();
      travel += length;
      across += d.addScaledVector(view.direction, -d.dot(view.direction)).length();
    }
  }
  if (travel / moved.length > 0.01) {
    const angle = (Math.acos(Math.min(1, across / travel)) * 180) / Math.PI;
    out.push({
      rule: "framing",
      key: "edge-on",
      value: angle,
      limit: SCENE_LIMITS.edgeOn,
      frames: angle > SCENE_LIMITS.edgeOn ? [0] : [],
      title: "The opening camera looks along the motion, not across it",
      detail: `the working joints and the load move ${angle.toFixed(0)}° toward or away from the camera on average, so the movement is foreshortened`,
    });
  }
  return out;
}
