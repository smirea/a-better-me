#!/usr/bin/env bun
/**
 * Bakes every built exercise into what the iOS app plays (`docs/decisions/exercise-motion.md`, "Playing a rep in the
 * app"), under `app-ios/Assets/ExerciseMotion/`, and refreshes the asset version. Everything a phone would have to
 * solve is solved here: skin transforms per joint and frame (fingers and thumb included), muscle tint per plate and
 * frame, where each prop, machine part and cable sits, and the camera's fit. The phone only interpolates and draws.
 *
 *   bun run motion:export                                  every exercise in `src/exercises/`
 *   bun run motion:export --out <dir> [slug…]              into another folder, only the slugs given, the app untouched
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { deflateRawSync } from "node:zlib";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { NodeIO, type Node as GltfNode } from "@gltf-transform/core";
import { MeshoptDecoder } from "meshoptimizer";
import { Box3, Euler, Matrix3, Matrix4, Quaternion, Sphere, Vector3 } from "three";
import { analyze } from "../src/biomech";
import { SEMANTIC_MATERIALS } from "../src/contracts";
import { propParts, type Part, type PropDef } from "../src/equipment";
import { kinematics, type Sequence } from "../src/exercise";
import { EXERCISES } from "../src/exercises";
import { resolveGlbPath } from "../src/glb-collision";
import { DEFAULT_SKIN_ID, MACHINE_SKINS, normalizeSemanticMaterial } from "../src/skin";
import { SkinPose } from "../viewer/figure";
import { decodeLifter } from "../viewer/lifter-asset";
import {
  CAMERA,
  DEFAULT_STAGE,
  ENGAGE_STOPS,
  FIGURE_LOOK,
  openingCamera,
  PART_MATERIALS,
  partGeometry,
  STAGE_LIGHTS,
  STAGES,
  STRETCH_STOPS,
  TETHER_RADIUS,
  TETHER_SIDES,
  VIEW_OFFSETS,
} from "../viewer/look";
import { MOTION_ROOT, REPO_ROOT } from "./catalog-io";
import { generated } from "./motion-cache";

/** Bumped when the app's decoder could no longer read a file written here. */
const FORMAT = 1;
const APP_OUT = join(REPO_ROOT, "app-ios/Assets/ExerciseMotion");
const args = process.argv.slice(2);
const outFlag = args.indexOf("--out");
if (outFlag >= 0 && !args[outFlag + 1]) throw new Error("--out needs a folder");
const OUT = outFlag >= 0 ? resolve(args[outFlag + 1]) : APP_OUT;
const slugs = outFlag >= 0 ? args.filter((_, i) => i !== outFlag && i !== outFlag + 1) : args;
if (slugs.length && OUT === APP_OUT) throw new Error("export a subset of the exercises only into another folder (--out): the app plays the whole catalog");
const ASSETS = join(MOTION_ROOT, "viewer/assets");
/** Every material a vertex can name: the skinned GLB slots, then the fixed ones parametric parts use. */
const SLOTS = [...SEMANTIC_MATERIALS, ...Object.keys(PART_MATERIALS)];

/**
 * One file: a JSON header and the binary sections it points into, deflated together. The header carries every count
 * and scale, so the binary is nothing but arrays.
 */
class Container {
  private readonly chunks: Uint8Array[] = [];
  private size = 0;

  /** Appends bytes on a 4-byte boundary, which the app's typed reads need, and returns where they start. */
  add(data: ArrayBufferView): number {
    const offset = this.size;
    const bytes = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
    const pad = (4 - (bytes.byteLength % 4)) % 4;
    this.chunks.push(bytes, new Uint8Array(pad));
    this.size += bytes.byteLength + pad;
    return offset;
  }

  /**
   * Values that change smoothly, `channels` per frame, as 16-bit changes in the step from the frame before (a second
   * difference), one channel after another. A slow rep is then long runs of near-zero, which deflate to a fraction of
   * the raw frames; the app sums twice to get them back.
   */
  track(values: ArrayLike<number>, frames: number, channels: number, scale: number): Track {
    if (values.length !== frames * channels) throw new Error(`A track of ${values.length} values is not ${frames} x ${channels}`);
    const out = new Int16Array(frames * channels);
    for (let c = 0; c < channels; c++) {
      let before = 0;
      let step = 0;
      for (let f = 0; f < frames; f++) {
        const q = Math.round((values[f * channels + c] / scale) * 32767);
        if (Math.abs(q) > 32767) throw new Error(`A track value ${values[f * channels + c]} is outside its scale ${scale}`);
        // Int16Array wraps what overflows, and the app's sums wrap back the same way.
        out[c * frames + f] = q - before - step;
        step = q - before;
        before = q;
      }
    }
    return { offset: this.add(out), scale };
  }

  write(path: string, header: Record<string, unknown>) {
    const json = new TextEncoder().encode(JSON.stringify({ format: FORMAT, ...header }));
    const headerLength = json.byteLength + ((4 - (json.byteLength % 4)) % 4);
    const raw = new Uint8Array(4 + headerLength + this.size);
    new DataView(raw.buffer).setUint32(0, headerLength, true);
    raw.set(json, 4);
    // Padding a JSON header with spaces keeps it valid.
    raw.fill(0x20, 4 + json.byteLength, 4 + headerLength);
    let at = 4 + headerLength;
    for (const chunk of this.chunks) {
      raw.set(chunk, at);
      at += chunk.byteLength;
    }
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, deflateRawSync(raw, { level: 9 }));
  }
}

interface Track {
  offset: number;
  scale: number;
}

const maxAbs = (values: ArrayLike<number>) => {
  let top = 1e-6;
  for (let i = 0; i < values.length; i++) top = Math.max(top, Math.abs(values[i]));
  return top;
};

/** A signed 10-bit-per-axis normal, the way Metal's `int1010102Normalized` reads it. */
function packNormal(x: number, y: number, z: number): number {
  const q = (v: number) => Math.round(Math.max(-1, Math.min(1, v)) * 511) & 0x3ff;
  return (q(x) | (q(y) << 10) | (q(z) << 20)) >>> 0;
}

// ---------------------------------------------------------------------------------------------------------- figure

const lifter = decodeLifter(new Uint8Array(readFileSync(join(ASSETS, "lifter.bin"))).buffer as ArrayBuffer);

function writeFigure(jointCount: number, plates: number) {
  const { positions, centers, normals, uvs, indices, skinIndex, skinWeight } = lifter;
  const count = positions.length / 3;
  const box = new Box3();
  const p = new Vector3();
  for (const array of [positions, centers]) for (let i = 0; i < count; i++) box.expandByPoint(p.fromArray(array, i * 3));
  const offset = box.getCenter(new Vector3());
  const scale = Math.max(...box.getSize(new Vector3()).toArray()) / 2;
  const STRIDE = 32;
  const bytes = new ArrayBuffer(count * STRIDE);
  const view = new DataView(bytes);
  const quantize = (v: number, k: number) => Math.round(((v - offset.getComponent(k)) / scale) * 32767);
  for (let i = 0; i < count; i++) {
    const at = i * STRIDE;
    for (let k = 0; k < 3; k++) {
      view.setInt16(at + k * 2, quantize(positions[i * 3 + k], k), true);
      view.setInt16(at + 8 + k * 2, quantize(centers[i * 3 + k], k), true);
    }
    view.setUint32(at + 16, packNormal(normals[i * 3], normals[i * 3 + 1], normals[i * 3 + 2]), true);
    for (let k = 0; k < 2; k++) {
      const uv = uvs[i * 2 + k];
      if (uv < 0 || uv > 1) throw new Error(`The lifter's texture coordinate ${uv} is outside the map`);
      view.setUint16(at + 20 + k * 2, Math.round(uv * 65535), true);
    }
    for (let k = 0; k < 4; k++) {
      view.setUint8(at + 24 + k, skinIndex[i * 4 + k]);
      view.setUint8(at + 28 + k, skinWeight[i * 4 + k]);
    }
  }
  const file = new Container();
  const header = {
    vertices: { offset: file.add(new Uint8Array(bytes)), count, stride: STRIDE },
    indices: { offset: file.add(indices), count: indices.length },
    position: { scale, offset: offset.toArray() },
    joints: jointCount,
    plates,
  };
  file.write(join(OUT, "figure.bin"), header);
  writeFileSync(join(OUT, "muscle-map.png"), readFileSync(join(ASSETS, "muscle-map.png")));
}

// ------------------------------------------------------------------------------------------------------- equipment

interface MeshPart {
  node: number;
  slot: number;
  positions: Float32Array;
  normals: Float32Array;
  indices: Uint32Array;
}

/** Vertices that say which moving part they ride on and which material they wear, so one draw shows a whole machine. */
function encodeMesh(file: Container, parts: MeshPart[], nodes: number, doubleSided: boolean) {
  const count = parts.reduce((sum, part) => sum + part.positions.length / 3, 0);
  const indexCount = parts.reduce((sum, part) => sum + part.indices.length, 0);
  const box = new Box3();
  const p = new Vector3();
  for (const part of parts) for (let i = 0; i < part.positions.length; i += 3) box.expandByPoint(p.fromArray(part.positions, i));
  const offset = box.getCenter(new Vector3());
  const scale = Math.max(1e-6, ...box.getSize(new Vector3()).toArray()) / 2;
  const STRIDE = 16;
  const view = new DataView(new ArrayBuffer(count * STRIDE));
  const wide = count > 65535;
  const indices = wide ? new Uint32Array(indexCount) : new Uint16Array(indexCount);
  let vertex = 0;
  let index = 0;
  for (const part of parts) {
    const base = vertex;
    for (let i = 0; i < part.positions.length / 3; i++, vertex++) {
      const at = vertex * STRIDE;
      for (let k = 0; k < 3; k++)
        view.setInt16(at + k * 2, Math.round(((part.positions[i * 3 + k] - offset.getComponent(k)) / scale) * 32767), true);
      view.setUint16(at + 6, part.node, true);
      view.setUint32(at + 8, packNormal(part.normals[i * 3], part.normals[i * 3 + 1], part.normals[i * 3 + 2]), true);
      view.setUint8(at + 12, part.slot);
    }
    for (const i of part.indices) indices[index++] = base + i;
  }
  return {
    vertices: { offset: file.add(new Uint8Array(view.buffer)), count, stride: STRIDE },
    indices: { offset: file.add(indices), count: indexCount, wide },
    position: { scale, offset: offset.toArray() },
    nodes,
    slots: SLOTS,
    doubleSided,
  };
}

interface ModelNode {
  name: string;
  parent: number;
  position: Vector3;
  rotation: Quaternion;
  scale: Vector3;
  /** Its index among the nodes that carry a mesh, which is what a vertex names, or -1. */
  meshNode: number;
}

interface Model {
  nodes: ModelNode[];
  byName: Map<string, number>;
  meshNodes: number;
  /** Each mesh node's world matrix as the GLB was built, inverted. */
  bindInverse: Matrix4[];
}

const io = (async () => {
  await MeshoptDecoder.ready;
  return new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });
})();

function worldMatrices(model: Model, local?: Map<number, { position: Vector3; rotation: Quaternion }>): Matrix4[] {
  const out: Matrix4[] = [];
  model.nodes.forEach((node, i) => {
    const pose = local?.get(i);
    const matrix = new Matrix4().compose(pose?.position ?? node.position, pose?.rotation ?? node.rotation, node.scale);
    out.push(node.parent < 0 ? matrix : out[node.parent].clone().multiply(matrix));
  });
  return out;
}

const models = new Map<string, Model>();

/** Reads a canonical GLB once, writes its mesh for the app, and keeps the node tree to pose it per exercise. */
async function model(id: string): Promise<Model> {
  const hit = models.get(id);
  if (hit) return hit;
  const path = resolveGlbPath(id);
  if (!path) throw new Error(`No GLB for "${id}"`);
  const doc = await (await io).read(path);
  const scene = doc.getRoot().getDefaultScene() ?? doc.getRoot().listScenes()[0];
  const nodes: ModelNode[] = [];
  const gltfNodes: GltfNode[] = [];
  let meshNodes = 0;
  const visit = (node: GltfNode, parent: number) => {
    const index = nodes.length;
    nodes.push({
      name: node.getName(),
      parent,
      position: new Vector3(...node.getTranslation()),
      rotation: new Quaternion(...node.getRotation()),
      scale: new Vector3(...node.getScale()),
      meshNode: node.getMesh() ? meshNodes++ : -1,
    });
    gltfNodes.push(node);
    for (const child of node.listChildren()) visit(child, index);
  };
  for (const child of scene.listChildren()) visit(child, -1);
  const byName = new Map<string, number>();
  nodes.forEach((node, i) => {
    if (node.name && !byName.has(node.name)) byName.set(node.name, i);
  });
  const built: Model = { nodes, byName, meshNodes, bindInverse: [] };
  const world = worldMatrices(built);

  const parts: MeshPart[] = [];
  let doubleSided = false;
  const p = new Vector3();
  nodes.forEach((node, i) => {
    if (node.meshNode < 0) return;
    built.bindInverse[node.meshNode] = world[i].clone().invert();
    const normalMatrix = new Matrix3().getNormalMatrix(world[i]);
    const mirrored = world[i].determinant() < 0;
    for (const primitive of gltfNodes[i].getMesh()!.listPrimitives()) {
      const name = primitive.getMaterial()?.getName();
      const slot = normalizeSemanticMaterial(name);
      if (!slot) throw new Error(`${id}: material "${name}" is not a semantic slot, so the app could not skin it`);
      if (primitive.getMode() !== 4) throw new Error(`${id}: node "${node.name}" is not drawn as triangles`);
      doubleSided ||= primitive.getMaterial()!.getDoubleSided();
      const position = primitive.getAttribute("POSITION")!;
      const normal = primitive.getAttribute("NORMAL");
      if (!normal) throw new Error(`${id}: node "${node.name}" has no normals`);
      const count = position.getCount();
      const positions = new Float32Array(count * 3);
      const normals = new Float32Array(count * 3);
      const element = [0, 0, 0];
      for (let v = 0; v < count; v++) {
        p.fromArray(position.getElement(v, element)).applyMatrix4(world[i]).toArray(positions, v * 3);
        p.fromArray(normal.getElement(v, element)).applyMatrix3(normalMatrix).normalize().toArray(normals, v * 3);
      }
      const source = primitive.getIndices()?.getArray() ?? Uint32Array.from({ length: count }, (_, v) => v);
      const indices = Uint32Array.from(source);
      // A mirrored node turns its triangles inside out, which three corrects when it draws.
      if (mirrored) for (let t = 0; t < indices.length; t += 3) [indices[t + 1], indices[t + 2]] = [indices[t + 2], indices[t + 1]];
      parts.push({ node: node.meshNode, slot: SLOTS.indexOf(slot), positions, normals, indices });
    }
  });
  const file = new Container();
  file.write(join(OUT, "equipment", `${id}.bin`), encodeMesh(file, parts, meshNodes, doubleSided));
  models.set(id, built);
  return built;
}

/** Parametric parts as one mesh: `groups[0]` stays put and each later group rides its own node. */
function partsMesh(file: Container, groups: Part[][]) {
  const parts: MeshPart[] = [];
  const matrix = new Matrix4();
  groups.forEach((group, node) => {
    for (const part of group) {
      const geometry = partGeometry(part).applyMatrix4(
        matrix.compose(new Vector3(...part.pos), new Quaternion(...part.quat), new Vector3(1, 1, 1)),
      );
      parts.push({
        node,
        slot: SLOTS.indexOf(part.material),
        positions: geometry.getAttribute("position").array as Float32Array,
        normals: geometry.getAttribute("normal").array as Float32Array,
        indices: Uint32Array.from(geometry.getIndex()!.array),
      });
    }
  });
  return encodeMesh(file, parts, groups.length, false);
}

// ------------------------------------------------------------------------------------------------------------ reps

/** A rigid pose per frame: position then quaternion, the quaternion never jumping to its negative between frames. */
function poseTrack(file: Container, frames: number, at: (frame: number) => { position: Vector3; rotation: Quaternion }) {
  const values = new Float32Array(frames * 7);
  const before = new Quaternion();
  for (let f = 0; f < frames; f++) {
    const { position, rotation } = at(f);
    const q = rotation.clone().normalize();
    if (f > 0 && q.dot(before) < 0) q.set(-q.x, -q.y, -q.z, -q.w);
    before.copy(q);
    values.set([position.x, position.y, position.z, q.x, q.y, q.z, q.w], f * 7);
  }
  const positions = new Float32Array(frames * 3);
  const rotations = new Float32Array(frames * 4);
  for (let f = 0; f < frames; f++) {
    positions.set(values.subarray(f * 7, f * 7 + 3), f * 3);
    rotations.set(values.subarray(f * 7 + 3, f * 7 + 7), f * 4);
  }
  return { position: file.track(positions, frames, 3, maxAbs(positions)), rotation: file.track(rotations, frames, 4, 1) };
}

function fitCamera(sequence: Sequence, lifterBox: Box3) {
  const lifterSphere = lifterBox.getBoundingSphere(new Sphere());
  const all = lifterBox.clone();
  const matrix = new Matrix4();
  for (const part of sequence.equipment) {
    const geometry = partGeometry(part);
    geometry.computeBoundingBox();
    all.union(
      geometry.boundingBox!.applyMatrix4(matrix.compose(new Vector3(...part.pos), new Quaternion(...part.quat), new Vector3(1, 1, 1))),
    );
  }
  const everything = all.getBoundingSphere(new Sphere());
  const center = lifterSphere.center.clone().lerp(everything.center, 0.25);
  if (sequence.cameraHint?.target) center.set(...sequence.cameraHint.target);
  const lying = sequence.support.kind === "lying";
  const opening = openingCamera(sequence.cameraHint, lying);
  return {
    center: center.toArray(),
    radius: Math.max(lifterSphere.radius * 1.12, everything.radius * 0.62),
    view: sequence.cameraHint?.view ?? "Angle",
    lying,
    ...(opening.named ? {} : { direction: opening.direction, zoom: opening.zoom }),
  };
}

async function writeRep(body: Parameters<typeof kinematics>[0], sequence: Sequence) {
  const frames = sequence.poses.length;
  const kin = kinematics(body, sequence);
  const analysis = analyze(body, sequence, kin);
  const file = new Container();

  const skin = new SkinPose(lifter, body);
  skin.setGrip(sequence.grips);
  // A finger bone keeps its place against its wrist through a rep, so only the rig's joints are stored per frame and
  // each finger bone once, as its skin transform after the wrist's.
  const joints = body.joints.length;
  const rotations = new Float32Array(frames * joints * 4);
  const translations = new Float32Array(frames * joints * 3);
  for (let f = 0; f < frames; f++) {
    skin.pose(kin.frames[f]);
    for (let j = 0; j < joints; j++) {
      const q = skin.rotation[j];
      const at = (f * joints + j) * 4;
      const flip =
        f > 0 &&
        q.x * rotations[at - joints * 4] + q.y * rotations[at - joints * 4 + 1] + q.z * rotations[at - joints * 4 + 2] + q.w * rotations[at - joints * 4 + 3] < 0;
      rotations.set(flip ? [-q.x, -q.y, -q.z, -q.w] : [q.x, q.y, q.z, q.w], at);
      skin.translation[j].toArray(translations, (f * joints + j) * 3);
    }
  }
  const fingers = lifter.fingers.map((bone, i) => {
    const wrist = body.index[`wrist_${bone.side}`];
    const relative = (f: number) => {
      skin.pose(kin.frames[f]);
      const q = skin.rotation[wrist];
      const inverse = new Quaternion(q.x, q.y, q.z, q.w).invert();
      const own = skin.rotation[joints + i];
      return {
        rotation: inverse.clone().multiply(new Quaternion(own.x, own.y, own.z, own.w)),
        translation: skin.translation[joints + i].clone().sub(skin.translation[wrist]).applyQuaternion(inverse),
      };
    };
    const first = relative(0);
    const last = relative(frames >> 1);
    if (first.translation.distanceTo(last.translation) > 1e-6 || Math.abs(first.rotation.dot(last.rotation)) < 1 - 1e-9)
      throw new Error(`${sequence.id}: finger bone ${bone.name} moves against its wrist, so it needs frames of its own`);
    return { parent: wrist, rotation: first.rotation.toArray(), translation: first.translation.toArray() };
  });
  // The fit holds the whole rep, as the viewer's does.
  const lifterBox = new Box3();
  for (let i = 0; i <= 8; i++) {
    skin.pose(kin.frames[Math.round((i * (frames - 1)) / 8)]);
    lifterBox.union(skin.bounds());
  }
  skin.pose(kin.frames[0]);
  const camera = fitCamera(sequence, lifterBox);

  // The viewer's tint: engagement against the hardest-working muscle of the rep, stretch as it is.
  const hardest = Math.max(0.3, ...Object.values(analysis.peak).map((peak) => peak.activation));
  const plates = analysis.activation[0].length;
  const unit = (v: number) => Math.min(1, Math.max(0, v));
  const engagement = new Float32Array(frames * plates);
  const stretch = new Float32Array(frames * plates);
  for (let f = 0; f < frames; f++) {
    for (let k = 0; k < plates; k++) {
      engagement[f * plates + k] = unit(analysis.activation[f][k] / hardest);
      stretch[f * plates + k] = unit(analysis.stretch[f][k]);
    }
  }

  const inline: ReturnType<typeof encodeMesh>[] = [];
  const instances: Record<string, unknown>[] = [];
  const still = poseTrack.bind(null, file, frames);

  const machines = sequence.glb ?? [];
  for (const [g, ref] of machines.entries()) {
    const built = await model(ref.id);
    const bind = new Map(built.nodes.map((node, i) => [i, { position: node.position, rotation: node.rotation }]));
    /** Each frame's world matrices, the driven nodes posed the way the viewer poses them. */
    const perFrame = Array.from({ length: frames }, (_, f) => {
      const local = new Map<number, { position: Vector3; rotation: Quaternion }>();
      for (const pose of sequence.glbStates?.[f]?.[g] ?? []) {
        const index = built.byName.get(pose.node);
        if (index === undefined) throw new Error(`${sequence.id}: ${ref.id} has no node "${pose.node}"`);
        const rest = bind.get(index)!;
        local.set(index, {
          position: pose.pos
            ? new Vector3(...pose.pos)
            : pose.posOffset
              ? rest.position.clone().add(new Vector3(...pose.posOffset))
              : rest.position,
          rotation: pose.quat
            ? new Quaternion(...pose.quat)
            : pose.rotOffset
              ? rest.rotation.clone().multiply(new Quaternion().setFromEuler(new Euler(...pose.rotOffset, "XYZ")))
              : rest.rotation,
        });
      }
      return worldMatrices(built, local);
    });
    const nodes: Record<string, unknown>[] = [];
    built.nodes.forEach((node, i) => {
      if (node.meshNode < 0) return;
      // Where the part sits against where the mesh was baked, which is a rigid move as long as nothing rescales.
      const moved = perFrame.map((world) => {
        const position = new Vector3();
        const rotation = new Quaternion();
        const scale = new Vector3();
        world[i].clone().multiply(built.bindInverse[node.meshNode]).decompose(position, rotation, scale);
        if (scale.distanceTo(new Vector3(1, 1, 1)) > 1e-4) throw new Error(`${sequence.id}: ${ref.id} node "${node.name}" is rescaled`);
        return { position, rotation };
      });
      const moves = moved.some(({ position, rotation }) => position.length() > 1e-6 || Math.abs(Math.abs(rotation.w) - 1) > 1e-9);
      if (moves) nodes.push({ node: node.meshNode, ...still((f) => moved[f]) });
    });
    const root = { position: new Vector3(...ref.pos), rotation: new Quaternion(...(ref.quat ?? [0, 0, 0, 1])) };
    instances.push({ asset: ref.id, equipment: true, scale: ref.scale ?? 1, root: still(() => root), nodes });
  }

  // The viewer hides the parametric stand-ins for anything a GLB draws.
  const hideAll = machines.some((ref) => ref.hideEquipment);
  const hidden = machines.flatMap((ref) => ref.hideEquipmentIds ?? []);
  const shown = sequence.equipment.filter((part) => !hideAll && !hidden.some((prefix) => part.id === prefix || part.id.startsWith(prefix)));
  const rest = { position: new Vector3(), rotation: new Quaternion() };
  if (shown.length) {
    instances.push({ inline: inline.length, equipment: true, scale: 1, root: still(() => rest), nodes: [] });
    inline.push(partsMesh(file, [shown]));
  }

  const state = (prop: number, f: number) => {
    const { pos, quat } = sequence.propStates[f][prop];
    return { position: new Vector3(...pos), rotation: new Quaternion(...quat) };
  };
  const drawn: { prop: number; parts: Part[] }[] = [];
  for (const [index, prop] of sequence.props.entries()) {
    if (prop.kind === "glb") {
      await model(prop.glbId);
      const offset = new Vector3(...(prop.offset ?? [0, 0, 0]));
      const turn = new Quaternion(...(prop.quat ?? [0, 0, 0, 1]));
      instances.push({
        asset: prop.glbId,
        equipment: false,
        scale: prop.scale ?? 1,
        root: still((f) => {
          const { position, rotation } = state(index, f);
          return { position: offset.clone().applyQuaternion(rotation).add(position), rotation: rotation.multiply(turn) };
        }),
        nodes: [],
      });
    } else if (!(prop.kind === "parts" && prop.hidden)) {
      drawn.push({ prop: index, parts: propParts(prop as PropDef, sequence.loadKg) });
    }
  }
  if (drawn.length) {
    instances.push({
      inline: inline.length,
      equipment: false,
      scale: 1,
      root: still(() => rest),
      nodes: drawn.map(({ prop }, i) => ({ node: i + 1, ...still((f) => state(prop, f)) })),
    });
    inline.push(partsMesh(file, [[], ...drawn.map((item) => item.parts)]));
  }

  const tethers = (sequence.tethers ?? []).map((def, t) => {
    const rows = sequence.tetherStates!.map((row) => row[t].points);
    const points = Math.max(...rows.map((row) => row.length));
    const values = new Float32Array(frames * points * 3);
    // A frame with fewer points repeats its last one, which leaves the spare segments no length to draw.
    rows.forEach((row, f) => {
      for (let i = 0; i < points; i++) values.set(row[Math.min(i, row.length - 1)], (f * points + i) * 3);
    });
    return {
      material: def.kind === "band" ? "band" : "mat_cable",
      radius: def.radius ?? TETHER_RADIUS[def.kind],
      points,
      track: file.track(values, frames, points * 3, maxAbs(values)),
    };
  });

  file.write(join(OUT, "reps", `${sequence.catalogId}.bin`), {
    id: sequence.id,
    name: sequence.name,
    fps: sequence.fps,
    frames,
    joints,
    fingers,
    plates,
    camera,
    rotation: file.track(rotations, frames, joints * 4, 1),
    translation: file.track(translations, frames, joints * 3, maxAbs(translations)),
    engagement: file.track(engagement, frames, plates, 1),
    stretch: file.track(stretch, frames, plates, 1),
    instances,
    inline,
    tethers,
    // A rep that travels plays on the spot: the app moves the floor this far under the lifter over each loop.
    ...(sequence.travel ? { travel: sequence.travel } : {}),
  });
  return { joints: skin.jointCount, plates };
}

// ------------------------------------------------------------------------------------------------------------ main

const unknown = slugs.filter((slug) => !EXERCISES.some((spec) => spec.id === slug));
if (unknown.length) throw new Error(`unknown exercises: ${unknown.join(", ")}`);
const built = await generated(slugs.length ? EXERCISES.filter((spec) => slugs.includes(spec.id)) : EXERCISES);
for (const folder of ["reps", "equipment"]) rmSync(join(OUT, folder), { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

let layout = { joints: 0, plates: 0 };
for (const { body, sequence } of built) layout = await writeRep(body, sequence);
if (built.length) writeFigure(layout.joints, layout.plates);
writeFileSync(join(OUT, "environment.bin"), readFileSync(join(ASSETS, "environment.bin")));
writeFileSync(
  join(OUT, "styles.json"),
  JSON.stringify({
    format: FORMAT,
    slots: SLOTS,
    skins: MACHINE_SKINS,
    defaultSkin: DEFAULT_SKIN_ID,
    partMaterials: PART_MATERIALS,
    stages: STAGES,
    defaultStage: DEFAULT_STAGE,
    lights: STAGE_LIGHTS,
    figure: FIGURE_LOOK,
    ramps: { engagement: ENGAGE_STOPS, stretch: STRETCH_STOPS },
    camera: CAMERA,
    views: VIEW_OFFSETS,
    tetherSides: TETHER_SIDES,
  }),
);

if (OUT === APP_OUT) {
  const version = Bun.spawnSync(["bun", join(REPO_ROOT, "scripts/assets.ts"), "version"], { stdout: "inherit", stderr: "inherit" });
  if (version.exitCode !== 0) throw new Error("bun run assets version failed");
}
console.log(`Exported ${built.length} reps and ${models.size} equipment meshes to ${OUT}`);
