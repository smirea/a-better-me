import {
  BufferAttribute,
  BufferGeometry,
  Group,
  Mesh,
  type MeshStandardMaterial,
  Quaternion,
  Vector3,
} from "three";

const FORMAT = 1;

export interface BakedTrack {
  offset: number;
  scale: number;
}

export interface BakedMeshHeader {
  vertices: { offset: number; count: number; stride: number };
  indices: { offset: number; count: number; wide?: boolean };
  position: { scale: number; offset: [number, number, number] };
  nodes?: number;
  slots?: string[];
  doubleSided?: boolean;
}

interface BakedPoseHeader {
  position: BakedTrack;
  rotation: BakedTrack;
}

interface BakedRepHeader {
  format: number;
  id: string;
  name: string;
  fps: number;
  frames: number;
  joints: number;
  fingers: { parent: number; rotation: [number, number, number, number]; translation: [number, number, number] }[];
  plates: number;
  camera: {
    center: [number, number, number];
    radius: number;
    view: string;
    lying: boolean;
    direction?: [number, number, number];
    zoom?: number;
  };
  rotation: BakedTrack;
  translation: BakedTrack;
  engagement: BakedTrack;
  stretch: BakedTrack;
  instances: {
    asset?: string;
    inline?: number;
    equipment: boolean;
    scale: number;
    root: BakedPoseHeader;
    nodes: { node: number; position: BakedTrack; rotation: BakedTrack }[];
  }[];
  inline: BakedMeshHeader[];
  tethers: { material: string; radius: number; points: number; track: BakedTrack }[];
  travel?: number;
}

export interface BakedPoseTrack {
  positions: Float32Array;
  rotations: Float32Array;
}

export interface BakedFinger {
  parent: number;
  rotation: Quaternion;
  translation: Vector3;
}

export interface BakedMeshBucket {
  node: number;
  slot: string;
  positions: Float32Array;
  normals: Float32Array;
  indices: Uint32Array;
}

export interface BakedMeshData {
  nodeCount: number;
  doubleSided: boolean;
  buckets: BakedMeshBucket[];
}

export interface BakedInstance {
  asset?: string;
  inline?: number;
  equipment: boolean;
  scale: number;
  root: BakedPoseTrack;
  nodes: { node: number; poses: BakedPoseTrack }[];
}

export interface BakedTether {
  material: string;
  radius: number;
  points: number;
  values: Float32Array;
}

export interface BakedRep {
  id: string;
  name: string;
  fps: number;
  frames: number;
  joints: number;
  fingers: BakedFinger[];
  plates: number;
  camera: BakedRepHeader["camera"];
  rotations: Float32Array;
  translations: Float32Array;
  engagement: Float32Array;
  stretch: Float32Array;
  instances: BakedInstance[];
  inline: BakedMeshData[];
  tethers: BakedTether[];
  travel?: number;
}

export interface DecodedContainer<T> {
  header: T;
  raw: ArrayBuffer;
  base: number;
}

async function inflateRaw(packed: ArrayBuffer): Promise<ArrayBuffer> {
  const stream = new Blob([packed]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Response(stream).arrayBuffer();
}

export async function decodeContainer<T extends { format?: number }>(
  packed: ArrayBuffer,
): Promise<DecodedContainer<T>> {
  const raw = await inflateRaw(packed);
  if (raw.byteLength < 4) throw new Error("Malformed motion container: truncated header length");
  const view = new DataView(raw);
  const headerLength = view.getUint32(0, true);
  if (raw.byteLength < 4 + headerLength) throw new Error("Malformed motion container: truncated header");
  const header = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, headerLength))) as T;
  if (header.format !== undefined && header.format !== FORMAT) {
    throw new Error(`Unsupported motion container format ${header.format}`);
  }
  return { header, raw, base: 4 + headerLength };
}

/** Undoes `export-app.ts`'s wrapping 16-bit second-difference encoding, matching `MotionFile.swift`. */
export function decodeTrack(
  raw: ArrayBuffer,
  base: number,
  track: BakedTrack,
  frames: number,
  channels: number,
): Float32Array {
  const count = frames * channels;
  const byteOffset = base + track.offset;
  if (track.offset < 0 || byteOffset + count * 2 > raw.byteLength) {
    throw new Error("Malformed motion container: track outside payload");
  }
  const view = new DataView(raw);
  const unit = track.scale / 32767;
  const out = new Float32Array(count);
  for (let c = 0; c < channels; c++) {
    let value = 0;
    let step = 0;
    for (let f = 0; f < frames; f++) {
      const delta = view.getInt16(byteOffset + (c * frames + f) * 2, true);
      step = ((step + delta) << 16) >> 16;
      value = ((value + step) << 16) >> 16;
      out[f * channels + c] = value * unit;
    }
  }
  return out;
}

export function decodeBakedMesh(raw: ArrayBuffer, base: number, header: BakedMeshHeader): BakedMeshData {
  const { vertices, indices, position } = header;
  const slots = header.slots ?? [];
  const vBytes = base + vertices.offset;
  const iBytes = base + indices.offset;
  const indexStride = indices.wide ? 4 : 2;
  if (
    vBytes + vertices.count * vertices.stride > raw.byteLength ||
    iBytes + indices.count * indexStride > raw.byteLength
  ) {
    throw new Error("Malformed motion mesh: section outside payload");
  }
  const view = new DataView(raw);
  const [ox, oy, oz] = position.offset;
  const scale = position.scale / 32767;
  const vertPos = new Float32Array(vertices.count * 3);
  const vertNorm = new Float32Array(vertices.count * 3);
  const vertNode = new Uint16Array(vertices.count);
  const vertSlot = new Uint8Array(vertices.count);

  for (let i = 0; i < vertices.count; i++) {
    const at = vBytes + i * vertices.stride;
    vertPos[i * 3] = view.getInt16(at, true) * scale + ox;
    vertPos[i * 3 + 1] = view.getInt16(at + 2, true) * scale + oy;
    vertPos[i * 3 + 2] = view.getInt16(at + 4, true) * scale + oz;
    vertNode[i] = view.getUint16(at + 6, true);
    const packedN = view.getUint32(at + 8, true);
    let nx = ((packedN << 22) >> 22) / 511;
    let ny = ((packedN << 12) >> 22) / 511;
    let nz = ((packedN << 2) >> 22) / 511;
    const len = Math.hypot(nx, ny, nz);
    if (len > 1e-6) {
      nx /= len;
      ny /= len;
      nz /= len;
    }
    vertNorm[i * 3] = nx;
    vertNorm[i * 3 + 1] = ny;
    vertNorm[i * 3 + 2] = nz;
    vertSlot[i] = view.getUint8(at + 12);
  }

  const groups = new Map<string, { node: number; slot: string; remap: Map<number, number>; pos: number[]; norm: number[]; idx: number[] }>();
  const readIndex = (k: number) =>
    indices.wide ? view.getUint32(iBytes + k * 4, true) : view.getUint16(iBytes + k * 2, true);

  for (let t = 0; t + 2 < indices.count; t += 3) {
    const a = readIndex(t);
    const b = readIndex(t + 1);
    const c = readIndex(t + 2);
    const node = vertNode[a];
    const slotName = slots[vertSlot[a]] ?? "steel";
    const key = `${node}:${slotName}`;
    let bucket = groups.get(key);
    if (!bucket) {
      bucket = { node, slot: slotName, remap: new Map(), pos: [], norm: [], idx: [] };
      groups.set(key, bucket);
    }
    for (const v of [a, b, c]) {
      let local = bucket.remap.get(v);
      if (local === undefined) {
        local = bucket.pos.length / 3;
        bucket.remap.set(v, local);
        bucket.pos.push(vertPos[v * 3], vertPos[v * 3 + 1], vertPos[v * 3 + 2]);
        bucket.norm.push(vertNorm[v * 3], vertNorm[v * 3 + 1], vertNorm[v * 3 + 2]);
      }
      bucket.idx.push(local);
    }
  }

  const buckets: BakedMeshBucket[] = [];
  for (const bucket of groups.values()) {
    buckets.push({
      node: bucket.node,
      slot: bucket.slot,
      positions: new Float32Array(bucket.pos),
      normals: new Float32Array(bucket.norm),
      indices: new Uint32Array(bucket.idx),
    });
  }

  return {
    nodeCount: Math.max(1, header.nodes ?? 1),
    doubleSided: Boolean(header.doubleSided),
    buckets,
  };
}

export async function decodeBakedEquipment(packed: ArrayBuffer): Promise<BakedMeshData> {
  const { header, raw, base } = await decodeContainer<BakedMeshHeader & { format: number }>(packed);
  return decodeBakedMesh(raw, base, header);
}

export async function decodeBakedRep(packed: ArrayBuffer): Promise<BakedRep> {
  const { header, raw, base } = await decodeContainer<BakedRepHeader>(packed);
  const { frames, joints, plates } = header;
  const pose = (p: BakedPoseHeader): BakedPoseTrack => ({
    positions: decodeTrack(raw, base, p.position, frames, 3),
    rotations: decodeTrack(raw, base, p.rotation, frames, 4),
  });

  return {
    id: header.id,
    name: header.name,
    fps: header.fps,
    frames,
    joints,
    fingers: header.fingers.map((f) => ({
      parent: f.parent,
      rotation: new Quaternion(...f.rotation),
      translation: new Vector3(...f.translation),
    })),
    plates,
    camera: header.camera,
    rotations: decodeTrack(raw, base, header.rotation, frames, joints * 4),
    translations: decodeTrack(raw, base, header.translation, frames, joints * 3),
    engagement: decodeTrack(raw, base, header.engagement, frames, plates),
    stretch: decodeTrack(raw, base, header.stretch, frames, plates),
    instances: header.instances.map((inst) => ({
      asset: inst.asset,
      inline: inst.inline,
      equipment: inst.equipment,
      scale: inst.scale,
      root: pose(inst.root),
      nodes: inst.nodes.map((n) => ({ node: n.node, poses: pose(n) })),
    })),
    inline: header.inline.map((mesh) => decodeBakedMesh(raw, base, mesh)),
    tethers: header.tethers.map((t) => ({
      material: t.material,
      radius: t.radius,
      points: t.points,
      values: decodeTrack(raw, base, t.track, frames, t.points * 3),
    })),
    travel: header.travel,
  };
}

export function buildBakedMeshGroup(
  mesh: BakedMeshData,
  materialForSlot: (slot: string, doubleSided: boolean) => MeshStandardMaterial,
): { root: Group; nodeGroups: Group[] } {
  const root = new Group();
  const nodeGroups = Array.from({ length: mesh.nodeCount }, () => {
    const group = new Group();
    root.add(group);
    return group;
  });
  for (const bucket of mesh.buckets) {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(bucket.positions, 3));
    geometry.setAttribute("normal", new BufferAttribute(bucket.normals, 3));
    geometry.setIndex(new BufferAttribute(bucket.indices, 1));
    const draw = new Mesh(geometry, materialForSlot(bucket.slot, mesh.doubleSided));
    draw.userData.bakedSlot = bucket.slot;
    draw.userData.bakedDoubleSided = mesh.doubleSided;
    (nodeGroups[bucket.node] ?? nodeGroups[0]).add(draw);
  }
  return { root, nodeGroups };
}
