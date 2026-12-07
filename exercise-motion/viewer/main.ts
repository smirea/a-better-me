import {
  Box3,
  Color,
  CylinderGeometry,
  DoubleSide,
  Euler,
  FrontSide,
  Group,
  Mesh,
  MeshStandardMaterial,
  type Object3D,
  PerspectiveCamera,
  Quaternion,
  Scene,
  Sphere,
  Vector3,
  WebGLRenderer,
} from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { analyze, type Analysis } from "../src/biomech";
import { anchorPoint, createBody, fk, newFrame, type Body } from "../src/body";
import { propParts, type Material, type Part } from "../src/equipment";
import { kinematics, type CheckResult, type Kinematics, type Sequence } from "../src/exercise";
import { MUSCLE_NAMES, MUSCLES, TENDON_STRAIN_AT_PEAK, TENDONS, type Muscle } from "../src/muscles";
import { applySkinToObject3D, DEFAULT_SKIN_ID, getSkin, MACHINE_SKINS } from "../src/skin";
import { validateLoad, validateMotion, type Issue } from "../src/validate";
import { Figure, preloadFigureAssets } from "./figure";
import {
  buildBakedMeshGroup,
  decodeBakedEquipment,
  decodeBakedRep,
  type BakedInstance,
  type BakedMeshData,
  type BakedPoseTrack,
  type BakedRep,
  type BakedTether,
} from "./baked";
import {
  CAMERA,
  ENGAGE_STOPS,
  PART_MATERIALS,
  partGeometry,
  STRETCH_STOPS,
  TETHER_RADIUS,
  TETHER_SIDES,
  VIEW_OFFSETS,
  openingCamera,
  VIEWS,
} from "./look";
import { SETTINGS, StageEnvironment, type SettingId } from "./settings";

interface FaultData {
  id: string;
  label: string;
  what: string;
  expect: string[];
  caught: string[];
  raised: string[];
  sequence: Sequence;
  checks: CheckResult[];
}

interface AgreementData {
  listedInTop: number;
  listed: number;
  primaryMean: number;
  secondaryMean: number;
  otherMean: number;
  unexpected: Muscle[];
  stretchedFound: number;
  stretched: number;
}

interface ExerciseData {
  sequence: Sequence;
  checks: CheckResult[];
  catalog: { primary: Muscle[]; secondary: Muscle[]; stretched: Muscle[] };
  agreement: AgreementData;
  faults: FaultData[];
  images: string[];
}

interface CatalogSummary {
  id: string;
  catalogId: string;
  name: string;
  alternativeNames?: string[];
  category: string;
  movementPattern?: string;
  primaryMuscles: Muscle[];
  secondaryMuscles: Muscle[];
  stretchedMuscles?: Muscle[];
  equipmentLabel?: string;
  images?: string[];
  issueCount?: number;
  checksPass?: number;
  checksTotal?: number;
  /** Changes whenever the exercise's built data does. */
  revision?: string;
}

type MotionSource = "local" | "r2";

interface SourceInfo {
  available: boolean;
  updatedAt: number | null;
  version: string | null;
  repCount: number;
  dirty?: boolean;
  building?: boolean;
  error?: string | null;
}

interface SourcesPayload {
  defaultSource: MotionSource;
  local: SourceInfo;
  r2: SourceInfo;
}

interface EmbeddedPayload {
  mode?: "embedded" | "library" | "embedded-library";
  exercises?: ExerciseData[];
  catalog?: CatalogSummary[];
  exercisesGz?: string;
  /** GLB bytes (base64) by model id, for single-file viewers opened without the motion server. */
  models?: Record<string, string>;
}

const rawDataText = document.getElementById("data")?.textContent?.trim() ?? "";
const embedded: EmbeddedPayload =
  rawDataText && rawDataText !== "__DATA__" ? JSON.parse(rawDataText) : { mode: "library" };
const modelUrls = new Map<string, string>();
/** Where to load a model from: its embedded bytes in a single-file viewer, otherwise the motion server. */
function modelUrl(id: string): string {
  const b64 = embedded.models?.[id];
  if (!b64) return `/gym-models/${id}.glb`;
  let url = modelUrls.get(id);
  if (!url) {
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    url = URL.createObjectURL(new Blob([bytes], { type: "model/gltf-binary" }));
    modelUrls.set(id, url);
  }
  return url;
}
const isLibraryMode =
  embedded.mode === "library" || embedded.mode === "embedded-library" || !embedded.exercises?.length;

let libraryIndex: CatalogSummary[] = [];
const loadedCache = new Map<string, ExerciseData>();
const bakedRepCache = new Map<string, BakedRep>();
const bakedMeshCache = new Map<string, Promise<BakedMeshData>>();
let sourcesInfo: SourcesPayload | null = null;
const glbLoader = new GLTFLoader();
glbLoader.setMeshoptDecoder(MeshoptDecoder);

const params = new URLSearchParams(location.hash.slice(1));
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const ENGAGE = ENGAGE_STOPS.map((stop) => new Color(stop));
const STRETCH = STRETCH_STOPS.map((stop) => new Color(stop));
const TABS = ["Muscles", "Tendons", "Review"] as const;
const MODES = ["Engagement", "Stretch"] as const;
const SPEEDS = [0.25, 0.5, 1];
const PHASE_NAMES = { lower: "Lower", bottom: "Bottom", raise: "Lift", top: "Top" };

const clean = params.get("clean") === "1";
const initialSetting = (params.get("setting") as SettingId | null) ?? "studio-light";
const initialSkin = params.get("skin") ?? DEFAULT_SKIN_ID;
const initialSourceParam = params.get("source");
const explicitSource: MotionSource | null =
  initialSourceParam === "local" || initialSourceParam === "r2" ? initialSourceParam : null;

const state = {
  source: (explicitSource ?? "local") as MotionSource,
  exerciseId: params.get("id") ?? "",
  exerciseIndex: Number(params.get("ex") ?? 0),
  fault: params.has("fault") ? Number(params.get("fault")) : -1,
  frame: Number(params.get("frame") ?? 0),
  playing: params.get("play") !== "0",
  speed: Number(params.get("speed") ?? 1),
  mode: (params.get("mode") ?? "Engagement") as (typeof MODES)[number],
  tab: (params.get("tab") ?? "Muscles") as (typeof TABS)[number],
  view: (VIEWS.find((view) => view === params.get("view")) ?? "Angle") as (typeof VIEWS)[number],
  setting: SETTINGS.some((s) => s.id === initialSetting) ? initialSetting : ("studio-light" as SettingId),
  skin: MACHINE_SKINS.some((s) => s.id === initialSkin) ? initialSkin : DEFAULT_SKIN_ID,
  loadKg: 0,
};

let activeExercise: ExerciseData | null = null;
let activeBaked: { rep: BakedRep; meta: CatalogSummary } | null = null;
let body: Body;
let sequence: Sequence;
let kin: Kinematics;
let analysis: Analysis;
let engagement = new Float32Array(0);
let hardest = 1;
let issues: Issue[] = [];
let figure: Figure;
let selectGen = 0;

const canvas = $<HTMLCanvasElement>("canvas");
const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const scene = new Scene();
document.documentElement.classList.toggle("clean", clean);

function applyStageSetting(id: SettingId) {
  state.setting = id;
  stageEnv.apply(id);
  const meta = SETTINGS.find((s) => s.id === id);
  document.documentElement.classList.toggle("light-stage", Boolean(meta?.lightUi));
}

const stageEnv = new StageEnvironment(scene, renderer);
applyStageSetting(state.setting);

const camera = new PerspectiveCamera(CAMERA.fov, 1, CAMERA.near, CAMERA.far);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.minDistance = CAMERA.minDistance;
controls.maxDistance = CAMERA.maxDistance;

const MATERIALS = Object.fromEntries(
  Object.entries(PART_MATERIALS).map(([name, look]) => [name, new MeshStandardMaterial(look)]),
) as Record<Material, MeshStandardMaterial>;

const equipment = new Group();
const glbSlot = new Group();
const props = new Group();
const bakedSlot = new Group();
const tethersGroup = new Group();
const figureSlot = new Group();
scene.add(equipment, glbSlot, props, bakedSlot, tethersGroup, figureSlot);

const UNIT_CYL = new CylinderGeometry(1, 1, 1, TETHER_SIDES);
const bakedMaterials = new Map<string, MeshStandardMaterial>();

function bakedMaterialLook(slot: string) {
  const skin = getSkin(state.skin);
  return (
    skin.materials[slot as keyof typeof skin.materials] ??
    (slot === "cable" ? skin.materials.mat_cable : undefined) ??
    PART_MATERIALS[slot as Material] ??
    PART_MATERIALS.steel
  );
}

function bakedMaterialForSlot(slot: string, doubleSided: boolean): MeshStandardMaterial {
  const key = `${slot}:${doubleSided ? 1 : 0}`;
  let mat = bakedMaterials.get(key);
  if (!mat) {
    const look = bakedMaterialLook(slot);
    mat = new MeshStandardMaterial({
      color: look.color,
      roughness: look.roughness,
      metalness: look.metalness,
      side: doubleSided ? DoubleSide : FrontSide,
    });
    bakedMaterials.set(key, mat);
  }
  return mat;
}

function partMesh(part: Part) {
  const mesh = new Mesh(partGeometry(part), MATERIALS[part.material] ?? MATERIALS.steel);
  mesh.position.set(...part.pos);
  mesh.quaternion.set(...part.quat);
  mesh.userData.partId = part.id;
  return mesh;
}

function applyActiveSkin() {
  const skin = getSkin(state.skin);
  applySkinToObject3D(glbSlot, skin);
  applySkinToObject3D(props, skin);
  const cable = skin.materials.mat_cable;
  MATERIALS.cable.color.set(cable.color);
  MATERIALS.cable.roughness = cable.roughness;
  MATERIALS.cable.metalness = cable.metalness;
  for (const [key, mat] of bakedMaterials) {
    const slot = key.slice(0, key.lastIndexOf(":"));
    const look = bakedMaterialLook(slot);
    mat.color.set(look.color);
    mat.roughness = look.roughness;
    mat.metalness = look.metalness;
  }
}

let propLoadGen = 0;

function buildProps(): Promise<void> {
  const gen = ++propLoadGen;
  props.clear();
  const pending: Promise<void>[] = [];
  for (const prop of sequence.props) {
    const group = new Group();
    if (prop.kind === "parts" && prop.hidden) {
      props.add(group);
      continue;
    }
    if (prop.kind === "glb") {
      const fallback = new Group();
      for (const part of propParts(prop, state.loadKg)) fallback.add(partMesh(part));
      group.add(fallback);
      pending.push(
        glbLoader
          .loadAsync(modelUrl(prop.glbId))
          .then((gltf) => {
            if (gen !== propLoadGen) return;
            const obj = gltf.scene;
            if (prop.offset) obj.position.set(...prop.offset);
            if (prop.quat) obj.quaternion.set(...prop.quat);
            if (prop.scale) obj.scale.setScalar(prop.scale);
            applySkinToObject3D(obj, getSkin(state.skin));
            fallback.visible = false;
            group.add(obj);
          })
          .catch(() => {
            // Offline / missing GLB: parametric collider parts remain visible.
          }),
      );
    } else {
      for (const part of propParts(prop, state.loadKg)) group.add(partMesh(part));
    }
    props.add(group);
  }
  return Promise.all(pending).then(() => {});
}

interface TetherSegmentPool {
  meshes: Mesh[];
  radius: number;
}
let tetherPools: TetherSegmentPool[] = [];

function buildTethers() {
  tethersGroup.clear();
  tetherPools = [];
  if (!sequence.tethers?.length || !sequence.tetherStates?.length) return;
  const maxSegs = sequence.tetherStates[0].map((st) => Math.max(1, st.points.length - 1));
  sequence.tethers.forEach((def, tIdx) => {
    const mat = def.kind === "band" ? MATERIALS.band : MATERIALS.cable;
    const radius = def.radius ?? TETHER_RADIUS[def.kind];
    const meshes: Mesh[] = [];
    for (let s = 0; s < maxSegs[tIdx]; s++) {
      const m = new Mesh(UNIT_CYL, mat);
      tethersGroup.add(m);
      meshes.push(m);
    }
    tetherPools.push({ meshes, radius });
  });
}

const ta = new Vector3();
const tb = new Vector3();
const tDir = new Vector3();
const UP_Y = new Vector3(0, 1, 0);

function updateTethers(i: number, j: number, frac: number) {
  if (!sequence.tetherStates?.length || !tetherPools.length) return;
  const rowA = sequence.tetherStates[i];
  const rowB = sequence.tetherStates[j];
  tetherPools.forEach((pool, tIdx) => {
    const ptsA = rowA[tIdx].points;
    const ptsB = rowB[tIdx].points;
    for (let s = 0; s < pool.meshes.length; s++) {
      const mesh = pool.meshes[s];
      if (s + 1 >= ptsA.length) {
        mesh.visible = false;
        continue;
      }
      mesh.visible = true;
      ta.set(
        ptsA[s][0] + (ptsB[s][0] - ptsA[s][0]) * frac,
        ptsA[s][1] + (ptsB[s][1] - ptsA[s][1]) * frac,
        ptsA[s][2] + (ptsB[s][2] - ptsA[s][2]) * frac,
      );
      tb.set(
        ptsA[s + 1][0] + (ptsB[s + 1][0] - ptsA[s + 1][0]) * frac,
        ptsA[s + 1][1] + (ptsB[s + 1][1] - ptsA[s + 1][1]) * frac,
        ptsA[s + 1][2] + (ptsB[s + 1][2] - ptsA[s + 1][2]) * frac,
      );
      tDir.subVectors(tb, ta);
      const len = tDir.length();
      if (len < 1e-4) {
        mesh.visible = false;
        continue;
      }
      mesh.position.addVectors(ta, tb).multiplyScalar(0.5);
      mesh.scale.set(pool.radius, len, pool.radius);
      mesh.quaternion.setFromUnitVectors(UP_Y, tDir.divideScalar(len));
    }
  });
}

interface GlbNodeBind {
  obj: Object3D;
  bindPos: Vector3;
  bindQuat: Quaternion;
}

let glbLoadGen = 0;
let glbNodeMaps: Map<string, GlbNodeBind>[] = [];
const glbEulerA = new Euler(0, 0, 0, "XYZ");
const glbEulerB = new Euler(0, 0, 0, "XYZ");
const glbQa = new Quaternion();
const glbQb = new Quaternion();

function applyEquipmentVisibilityForGlb(loadedRefs: NonNullable<Sequence["glb"]>) {
  const hideAll = loadedRefs.some((r) => r.hideEquipment);
  const prefixes = loadedRefs.flatMap((r) => r.hideEquipmentIds ?? []);
  for (const child of equipment.children) {
    const id = String(child.userData.partId ?? "");
    if (hideAll || prefixes.some((p) => id === p || id.startsWith(p))) {
      child.visible = false;
    }
  }
}

async function loadGlbAttachments() {
  const gen = ++glbLoadGen;
  glbSlot.clear();
  glbNodeMaps = [];
  for (const child of equipment.children) child.visible = true;
  if (!sequence.glb?.length) return;
  const loadedRefs: NonNullable<Sequence["glb"]> = [];
  const maps: Map<string, GlbNodeBind>[] = sequence.glb.map(() => new Map());
  await Promise.all(
    sequence.glb.map(async (ref, idx) => {
      try {
        const gltf = await glbLoader.loadAsync(modelUrl(ref.id));
        if (gen !== glbLoadGen) return;
        const obj = gltf.scene;
        obj.position.set(...ref.pos);
        if (ref.quat) obj.quaternion.set(...ref.quat);
        if (ref.scale) obj.scale.setScalar(ref.scale);
        const nodeMap = maps[idx];
        obj.traverse((child) => {
          if (child.name) {
            nodeMap.set(child.name, {
              obj: child,
              bindPos: child.position.clone(),
              bindQuat: child.quaternion.clone(),
            });
          }
        });
        applySkinToObject3D(obj, getSkin(state.skin));
        glbSlot.add(obj);
        loadedRefs.push(ref);
      } catch {
        // Optional GLB enhancement; parametric parts remain rendered.
      }
    }),
  );
  if (gen !== glbLoadGen) return;
  glbNodeMaps = maps;
  if (loadedRefs.length) applyEquipmentVisibilityForGlb(loadedRefs);
}

function updateGlbNodes(i: number, j: number, frac: number) {
  if (!sequence.glbStates?.length || !glbNodeMaps.length) return;
  const rowA = sequence.glbStates[i];
  const rowB = sequence.glbStates[j];
  if (!rowA || !rowB) return;
  for (let g = 0; g < glbNodeMaps.length; g++) {
    const nodeMap = glbNodeMaps[g];
    const listA = rowA[g];
    const listB = rowB[g];
    if (!nodeMap || !listA) continue;
    for (let k = 0; k < listA.length; k++) {
      const a = listA[k];
      const b = listB?.[k] ?? a;
      const bind = nodeMap.get(a.node);
      if (!bind) continue;
      if (a.pos) {
        const bp = b.pos ?? a.pos;
        bind.obj.position.set(
          a.pos[0] + (bp[0] - a.pos[0]) * frac,
          a.pos[1] + (bp[1] - a.pos[1]) * frac,
          a.pos[2] + (bp[2] - a.pos[2]) * frac,
        );
      } else if (a.posOffset) {
        const bo = b.posOffset ?? a.posOffset;
        bind.obj.position.set(
          bind.bindPos.x + a.posOffset[0] + (bo[0] - a.posOffset[0]) * frac,
          bind.bindPos.y + a.posOffset[1] + (bo[1] - a.posOffset[1]) * frac,
          bind.bindPos.z + a.posOffset[2] + (bo[2] - a.posOffset[2]) * frac,
        );
      }
      if (a.quat) {
        const bq = b.quat ?? a.quat;
        bind.obj.quaternion.copy(glbQa.set(...a.quat)).slerp(glbQb.set(...bq), frac);
      } else if (a.rotOffset) {
        const br = b.rotOffset ?? a.rotOffset;
        glbQa.copy(bind.bindQuat).multiply(glbQb.setFromEuler(glbEulerA.set(...a.rotOffset)));
        glbQb
          .copy(bind.bindQuat)
          .multiply(new Quaternion().setFromEuler(glbEulerB.set(...br)));
        bind.obj.quaternion.copy(glbQa).slerp(glbQb, frac);
      }
    }
  }
}

function currentLying(): boolean {
  return activeBaked ? activeBaked.rep.camera.lying : sequence.support.kind === "lying";
}

function currentFrameCount(): number {
  return activeBaked ? activeBaked.rep.frames : sequence.poses.length;
}

function setView(view: (typeof VIEWS)[number]) {
  state.view = view;
  const lying = currentLying();
  const underside = lying && view === "Back";
  controls.maxPolarAngle = underside ? Math.PI - 0.02 : Math.PI / 2 - 0.02;
  stageEnv.setUnderside(underside);
  equipment.visible = !underside;
  glbSlot.visible = !underside;
  for (const inst of bakedInstances) {
    inst.root.visible = !(underside && inst.data.equipment);
  }
  const offset = new Vector3(...VIEW_OFFSETS[view][lying ? "lying" : "upright"]);
  controls.target.copy(fit.center);
  camera.position.copy(fit.center).addScaledVector(offset.normalize(), fitDistance());
  controls.update();
  select("views", view);
}

/** The camera the spec opens on, which is what the app's inline player shows. */
function showOpening() {
  if (activeBaked) {
    const cam = activeBaked.rep.camera;
    const namedView = VIEWS.find((v) => v === cam.view) ?? "Angle";
    setView(namedView);
    if (!cam.direction) return;
    camera.position
      .copy(fit.center)
      .addScaledVector(new Vector3(...cam.direction), fitDistance() / (cam.zoom ?? 1));
    controls.update();
    select("views", "");
    return;
  }
  const lying = sequence.support.kind === "lying";
  const opening = openingCamera(sequence.cameraHint, lying);
  setView(sequence.cameraHint?.view ?? "Angle");
  if (opening.named) return;
  camera.position.copy(fit.center).addScaledVector(new Vector3(...opening.direction), fitDistance() / opening.zoom);
  controls.update();
  select("views", "");
}

const fit = new Sphere();

function measureFit() {
  // Frames spread over the rep, so the fit holds the whole movement and not only where it starts.
  const lifterBox = new Box3();
  for (let i = 0; i <= 8; i++) {
    figure.pose(kin.frames[Math.round((i * (kin.frames.length - 1)) / 8)]);
    lifterBox.union(figure.bounds());
  }
  const lifter = lifterBox.getBoundingSphere(new Sphere());
  const allBox = lifterBox.clone();
  if (equipment.children.length > 0) allBox.union(new Box3().setFromObject(equipment));
  const everything = allBox.getBoundingSphere(new Sphere());
  fit.center.copy(lifter.center).lerp(everything.center, 0.25);
  if (sequence.cameraHint?.target) fit.center.set(...sequence.cameraHint.target);
  fit.radius = Math.max(lifter.radius * 1.12, everything.radius * 0.62);
}

const fitDistance = () =>
  ((fit.radius / Math.sin((camera.fov * Math.PI) / 360)) * 1.04) /
  Math.min(1, camera.aspect * 1.15);

function reanalyze() {
  analysis = analyze(body, sequence, kin, state.loadKg);
  hardest = Math.max(0.3, ...Object.values(analysis.peak).map((peak) => peak.activation));
  engagement = new Float32Array(analysis.activation[0].length);
  const loaded = { ...sequence, loadKg: state.loadKg };
  issues = [
    ...validateMotion(body, loaded, kin),
    ...validateLoad(loaded, analysis, activeExercise?.catalog),
  ];
}

function current() {
  const exercise = activeExercise!;
  const fault = state.fault >= 0 ? exercise.faults[state.fault] : undefined;
  return {
    exercise,
    fault,
    issues,
    checks: fault?.checks ?? exercise.checks,
  };
}

function applyLoadedExercise(resetLoad: boolean) {
  activeBaked = null;
  bakedLoadGen++;
  bakedSlot.clear();
  bakedInstances = [];
  bakedTetherPools = [];
  $("load-control").hidden = false;

  const { exercise, fault } = current();
  sequence = fault?.sequence ?? exercise.sequence;
  if (!body || body.height !== sequence.lifter.height) {
    body = createBody(sequence.lifter.height, sequence.lifter.mass);
    figure = new Figure(body);
    figureSlot.clear();
    figureSlot.add(figure.group);
  }
  figure.setGrip(sequence.grips);
  kin = kinematics(body, sequence);
  if (resetLoad) state.loadKg = Number(params.get("load") ?? sequence.loadKg);
  state.frame = Math.min(state.frame, sequence.poses.length - 1);
  equipment.clear();
  for (const part of sequence.equipment) equipment.add(partMesh(part));
  (window as unknown as Record<string, unknown>).__MOTION_READY__ = false;
  const propsPromise = buildProps();
  buildTethers();
  const glbPromise = loadGlbAttachments();
  reanalyze();

  const slider = $<HTMLInputElement>("load");
  slider.max = sequence.loadUnit === "perSide" ? "80" : "260";
  slider.value = String(state.loadKg);
  $("load-label").textContent =
    sequence.loadUnit === "perSide" ? "Each side" : sequence.loadKg === 0 ? "Added load" : "Load";
  $<HTMLInputElement>("scrub").max = String(sequence.poses.length - 1);
  const total = sequence.poses.length;
  $("phases").innerHTML = sequence.phases
    .map(
      (phase) =>
        `<span style="flex:${phase.to - phase.from + 1} 1 0">${(phase.to - phase.from + 1) / total > 0.12 ? (phase.label ?? PHASE_NAMES[phase.name]) : ""}</span>`,
    )
    .join("");
  const note = $("variant-note");
  note.hidden = !fault;
  if (fault) note.innerHTML = `<strong>Detector test: ${fault.label}.</strong> ${fault.what}`;
  if (isLibraryMode) {
    $("picker-name").textContent = sequence.name;
    $("picker-count").textContent = `${libraryIndex.length} exercises`;
    $("stage-title").textContent = sequence.name;
  }
  measureFit();
  if (VIEWS.some((view) => view === params.get("view"))) setView(state.view);
  else showOpening();
  renderLoad();
  renderPanel();
  void Promise.all([propsPromise, glbPromise]).then(() => {
    (window as unknown as Record<string, unknown>).__MOTION_READY__ = true;
  });
}

let bakedLoadGen = 0;
let bakedInstances: { root: Group; nodeGroups: Group[]; data: BakedInstance }[] = [];
let bakedTetherPools: { meshes: Mesh[]; data: BakedTether }[] = [];

function fetchBakedEquipment(asset: string, version: string): Promise<BakedMeshData> {
  const key = `${version}:${asset}`;
  let hit = bakedMeshCache.get(key);
  if (!hit) {
    hit = fetch(`/r2/file/ExerciseMotion/equipment/${asset}.bin`)
      .then((resp) => {
        if (!resp.ok) throw new Error(`Could not load R2 equipment "${asset}" (${resp.status})`);
        return resp.arrayBuffer();
      })
      .then(decodeBakedEquipment)
      .catch((err) => {
        bakedMeshCache.delete(key);
        throw err;
      });
    bakedMeshCache.set(key, hit);
  }
  return hit;
}

async function fetchBakedRep(meta: CatalogSummary): Promise<BakedRep> {
  const version = meta.revision ?? sourcesInfo?.r2.version ?? "r2";
  const key = `${version}:${meta.catalogId}`;
  const hit = bakedRepCache.get(key);
  if (hit) return hit;
  const resp = await fetch(`/r2/file/ExerciseMotion/reps/${meta.catalogId}.bin`);
  if (!resp.ok) throw new Error(`Could not load R2 rep "${meta.name}" (${resp.status})`);
  const rep = await decodeBakedRep(await resp.arrayBuffer());
  bakedRepCache.set(key, rep);
  return rep;
}

function applyBakedPoseTrack(target: Object3D, poses: BakedPoseTrack, i: number, j: number, t: number) {
  const pa = i * 3;
  const pb = j * 3;
  target.position.set(
    poses.positions[pa] + (poses.positions[pb] - poses.positions[pa]) * t,
    poses.positions[pa + 1] + (poses.positions[pb + 1] - poses.positions[pa + 1]) * t,
    poses.positions[pa + 2] + (poses.positions[pb + 2] - poses.positions[pa + 2]) * t,
  );
  const ra = i * 4;
  const rb = j * 4;
  qa.set(poses.rotations[ra], poses.rotations[ra + 1], poses.rotations[ra + 2], poses.rotations[ra + 3]);
  qb.set(poses.rotations[rb], poses.rotations[rb + 1], poses.rotations[rb + 2], poses.rotations[rb + 3]);
  target.quaternion.copy(qa).slerp(qb, t);
}

function updateBakedScene(i: number, j: number, t: number) {
  for (const inst of bakedInstances) {
    applyBakedPoseTrack(inst.root, inst.data.root, i, j, t);
    for (const node of inst.data.nodes) {
      const group = inst.nodeGroups[node.node];
      if (group) applyBakedPoseTrack(group, node.poses, i, j, t);
    }
  }
  for (const pool of bakedTetherPools) {
    const pts = pool.data.points;
    const vals = pool.data.values;
    for (let s = 0; s < pool.meshes.length; s++) {
      const mesh = pool.meshes[s];
      const a0 = (i * pts + s) * 3;
      const b0 = (j * pts + s) * 3;
      const a1 = (i * pts + s + 1) * 3;
      const b1 = (j * pts + s + 1) * 3;
      ta.set(
        vals[a0] + (vals[b0] - vals[a0]) * t,
        vals[a0 + 1] + (vals[b0 + 1] - vals[a0 + 1]) * t,
        vals[a0 + 2] + (vals[b0 + 2] - vals[a0 + 2]) * t,
      );
      tb.set(
        vals[a1] + (vals[b1] - vals[a1]) * t,
        vals[a1 + 1] + (vals[b1 + 1] - vals[a1 + 1]) * t,
        vals[a1 + 2] + (vals[b1 + 2] - vals[a1 + 2]) * t,
      );
      tDir.subVectors(tb, ta);
      const len = tDir.length();
      if (len < 1e-4) {
        mesh.visible = false;
        continue;
      }
      mesh.visible = true;
      mesh.position.addVectors(ta, tb).multiplyScalar(0.5);
      mesh.scale.set(pool.data.radius, len, pool.data.radius);
      mesh.quaternion.setFromUnitVectors(UP_Y, tDir.divideScalar(len));
    }
  }
}

function applyBakedExercise(rep: BakedRep, meta: CatalogSummary) {
  const gen = ++bakedLoadGen;
  activeExercise = null;
  activeBaked = { rep, meta };
  propLoadGen++;
  glbLoadGen++;
  equipment.clear();
  glbSlot.clear();
  props.clear();
  tethersGroup.clear();
  bakedSlot.clear();
  tetherPools = [];
  glbNodeMaps = [];
  bakedInstances = [];
  bakedTetherPools = [];

  if (!body) {
    body = createBody();
    figure = new Figure(body);
    figureSlot.clear();
    figureSlot.add(figure.group);
  }
  engagement = new Float32Array(rep.plates);
  state.frame = Math.min(state.frame, Math.max(0, rep.frames - 1));
  $("load-control").hidden = true;
  $("variant-note").hidden = true;
  $<HTMLInputElement>("scrub").max = String(Math.max(0, rep.frames - 1));
  $("phases").innerHTML = "";
  $("flags").innerHTML = "";
  if (isLibraryMode) {
    $("picker-name").textContent = meta.name || rep.name;
    $("picker-count").textContent = `${libraryIndex.length} exercises`;
    $("stage-title").textContent = meta.name || rep.name;
  }

  fit.center.set(...rep.camera.center);
  fit.radius = rep.camera.radius;
  if (VIEWS.some((view) => view === params.get("view"))) setView(state.view);
  else showOpening();

  for (const tether of rep.tethers) {
    const mat = bakedMaterialForSlot(tether.material, true);
    const meshes: Mesh[] = [];
    for (let s = 0; s < Math.max(0, tether.points - 1); s++) {
      const m = new Mesh(UNIT_CYL, mat);
      tethersGroup.add(m);
      meshes.push(m);
    }
    bakedTetherPools.push({ meshes, data: tether });
  }

  (window as unknown as Record<string, unknown>).__MOTION_READY__ = false;
  const version = meta.revision ?? sourcesInfo?.r2.version ?? "r2";
  const meshPromises = rep.instances.map(async (inst) => {
    const meshData =
      inst.asset !== undefined
        ? await fetchBakedEquipment(inst.asset, version)
        : inst.inline !== undefined
          ? rep.inline[inst.inline]
          : null;
    if (!meshData || gen !== bakedLoadGen) return;
    const built = buildBakedMeshGroup(meshData, bakedMaterialForSlot);
    built.root.scale.setScalar(inst.scale);
    const underside = currentLying() && state.view === "Back";
    built.root.visible = !(underside && inst.equipment);
    bakedSlot.add(built.root);
    bakedInstances.push({ root: built.root, nodeGroups: built.nodeGroups, data: inst });
  });

  renderPanel();
  void Promise.all(meshPromises).then(() => {
    if (gen !== bakedLoadGen) return;
    const count = Math.max(1, rep.frames);
    const i = Math.floor(state.frame) % count;
    const j = (i + 1) % count;
    updateBakedScene(i, j, state.frame - Math.floor(state.frame));
    (window as unknown as Record<string, unknown>).__MOTION_READY__ = true;
  });
}

async function fetchExercise(id: string): Promise<ExerciseData> {
  const hit = loadedCache.get(id);
  if (hit) return hit;
  const resp = await fetch(`./sequences/${id}.json`, { cache: "no-store" });
  if (!resp.ok) throw new Error(`Could not load exercise "${id}" (${resp.status})`);
  const parsed = (await resp.json()) as ExerciseData;
  loadedCache.set(id, parsed);
  return parsed;
}

async function selectExerciseById(id: string, resetLoad = true, preserveFrame = false) {
  const gen = ++selectGen;
  (window as unknown as Record<string, unknown>).__MOTION_READY__ = false;
  state.exerciseId = id;
  if (!preserveFrame) {
    state.fault = -1;
    state.frame = 0;
  }
  if (isLibraryMode && state.source === "r2") {
    const meta = libraryIndex.find((e) => e.id === id) ?? libraryIndex[0];
    if (!meta) return;
    state.exerciseId = meta.id;
    const rep = await fetchBakedRep(meta);
    if (gen !== selectGen) return;
    applyBakedExercise(rep, meta);
    renderDrawerList();
    return;
  }
  const loaded = isLibraryMode
    ? await fetchExercise(id)
    : (embedded.exercises!.find((e) => e.sequence.id === id) ?? embedded.exercises![0]);
  if (gen !== selectGen) return;
  activeExercise = loaded;
  if (!isLibraryMode && embedded.exercises) {
    const idx = embedded.exercises.findIndex((e) => e.sequence.id === activeExercise!.sequence.id);
    if (idx >= 0) {
      state.exerciseIndex = idx;
      select("exercises", idx);
    }
  }
  applyLoadedExercise(resetLoad);
  renderDrawerList();
}

function renderLoad() {
  $("load-value").textContent =
    `${state.loadKg} kg${sequence.loadUnit === "perSide" ? " each" : ""}`;
}

function segmented<T extends string | number>(
  id: string,
  options: readonly T[],
  selected: T,
  label: (option: T) => string,
  pick: (option: T) => void,
) {
  const host = $(id);
  host.innerHTML = "";
  for (const option of options) {
    const button = document.createElement("button");
    button.textContent = label(option);
    button.dataset.value = String(option);
    button.setAttribute("aria-selected", String(option === selected));
    button.addEventListener("click", () => {
      select(id, option);
      pick(option);
    });
    host.append(button);
  }
}

function select(id: string, value: string | number) {
  for (const button of $(id).querySelectorAll("button"))
    button.setAttribute("aria-selected", String(button.dataset.value === String(value)));
}

const ICON = {
  pass: `<svg viewBox="0 0 16 16" aria-label="Pass"><circle cx="8" cy="8" r="7" fill="none" stroke="var(--good)" stroke-width="1.5"/><path d="M4.8 8.3l2.2 2.2 4.2-4.6" fill="none" stroke="var(--good)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  error: `<svg viewBox="0 0 16 16" aria-label="Error"><circle cx="8" cy="8" r="7" fill="var(--bad)"/><path d="M5.4 5.4l5.2 5.2M10.6 5.4l-5.2 5.2" stroke="#151414" stroke-width="1.7" stroke-linecap="round"/></svg>`,
  warning: `<svg viewBox="0 0 16 16" aria-label="Warning"><path d="M8 1.6l6.8 12.2H1.2z" fill="var(--warn)"/><path d="M8 6.2v3.6M8 11.6v.4" stroke="#151414" stroke-width="1.6" stroke-linecap="round"/></svg>`,
  play: `<svg viewBox="0 0 16 16"><path d="M4 2.5v11l9.5-5.5z"/></svg>`,
  pause: `<svg viewBox="0 0 16 16"><path d="M3.5 2.5h3v11h-3zM9.5 2.5h3v11h-3z"/></svg>`,
};

const pct = (value: number) => `${Math.round(value * 100)}`;
const both = (row: Float32Array, m: number) => Math.max(row[m * 2], row[m * 2 + 1]);
let refresh: (frame: number) => void = () => {};

function sparkline(values: number[], color: string) {
  const w = 96;
  const h = 24;
  const top = Math.max(1, ...values);
  const x = (i: number) => (i / Math.max(1, values.length - 1)) * w;
  const y = (value: number) => h - 1 - (value / top) * (h - 3);
  const line = values
    .map((value, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(value).toFixed(1)}`)
    .join("");
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><path d="${line}L${w} ${h}L0 ${h}Z" fill="${color}" opacity=".16"/><path d="${line}" fill="none" stroke="${color}" stroke-width="1.5" vector-effect="non-scaling-stroke"/><line class="head" y1="0" y2="${h}" stroke="var(--ink)" stroke-width="1" vector-effect="non-scaling-stroke"/></svg>`;
}

function scrubOn(panel: HTMLElement) {
  for (const spark of panel.querySelectorAll<SVGElement>(".spark")) {
    const seek = (event: PointerEvent) => {
      const box = spark.getBoundingClientRect();
      state.playing = false;
      state.frame = Math.round(
        Math.min(1, Math.max(0, (event.clientX - box.left) / box.width)) *
          Math.max(1, currentFrameCount() - 1),
      );
      renderPlay();
    };
    spark.addEventListener("pointerdown", (event) => {
      spark.setPointerCapture(event.pointerId);
      seek(event);
    });
    spark.addEventListener("pointermove", (event) => event.buttons && seek(event));
  }
}

function renderMuscles(panel: HTMLElement) {
  const { exercise } = current();
  const rows = MUSCLES.map((muscle, m) => ({
    muscle,
    m,
    peak: analysis.peak[muscle].activation,
    series: analysis.activation.map((row) => both(row, m)),
  }))
    .filter((row) => row.peak >= 0.02)
    .toSorted((a, b) => b.peak - a.peak);
  const tag = (muscle: Muscle) =>
    exercise.catalog.primary.includes(muscle)
      ? "primary"
      : exercise.catalog.secondary.includes(muscle)
        ? "secondary"
        : "";
  panel.innerHTML = `
		<p class="note">Share of each muscle group's strength it takes to hold and move ${state.loadKg > 0 ? `${state.loadKg} kg${sequence.loadUnit === "perSide" ? " in each hand" : ""}` : "the lifter's own weight"}, frame by frame, for a trained 80 kg lifter. Lifting reads higher than lowering because a shortening muscle has less to give. Primary and secondary are the app's own labels for this exercise. Drag a trace to scrub.</p>
		<div class="cols head"><span>Muscle</span><span>Through the rep</span><span>Now</span><span>Peak</span></div>
		${rows.map((row) => `<div class="row cols" data-m="${row.m}"><div class="name"><b>${MUSCLE_NAMES[row.muscle]}</b><small>${tag(row.muscle)}</small></div>${sparkline(row.series, "var(--engage)")}<span class="num now"></span><span class="num dim">${pct(row.peak)}%</span></div>`).join("")}
		<p class="note">${MUSCLES.length - rows.length} other groups stay under 2%.</p>`;
  const cells = rows.map((row) => {
    const element = panel.querySelector<HTMLElement>(`[data-m="${row.m}"]`)!;
    return {
      row,
      now: element.querySelector<HTMLElement>(".now")!,
      head: element.querySelector<SVGLineElement>(".head")!,
    };
  });
  refresh = (frame) => {
    const x = String((frame / Math.max(1, sequence.poses.length - 1)) * 96);
    for (const { row, now, head } of cells) {
      now.textContent = `${pct(row.series[frame])}%`;
      head.setAttribute("x1", x);
      head.setAttribute("x2", x);
    }
  };
  scrubOn(panel);
}

function renderTendons(panel: HTMLElement) {
  const rows = MUSCLES.map((muscle, m) => ({
    muscle,
    m,
    peak: analysis.peak[muscle],
    load: analysis.tendon.map((row) => both(row, m)),
    stretch: analysis.stretch.map((row) => both(row, m)),
  }))
    .filter((row) => row.peak.tendon >= 0.03 || row.peak.stretch >= 0.15)
    .toSorted((a, b) => b.peak.tendon + b.peak.stretch - (a.peak.tendon + a.peak.stretch));
  panel.innerHTML = `
		<p class="note">Load is the pull on the tendon as a share of its muscle's peak force: the contraction plus the passive tension of a stretch. Stretch is how far the muscle-tendon unit is lengthened toward the end of the joint's range.</p>
		<div class="cols head"><span>Tendon</span><span>Load and stretch</span><span>Load</span><span>Stretch</span></div>
		${rows.map((row) => `<div class="row cols" data-m="${row.m}"><div class="name"><b>${TENDONS[row.muscle]}</b></div><div class="pair"><div class="meter"><i class="load" style="background:var(--engage)"></i></div><div class="meter"><i class="stretch" style="background:var(--stretch)"></i></div></div><span class="num now l"></span><span class="num now s"></span><div class="sub">${MUSCLE_NAMES[row.muscle]} · peak load ${pct(row.peak.tendon)}%, about ${(row.peak.tendon * TENDON_STRAIN_AT_PEAK).toFixed(1)}% strain · peak stretch ${pct(row.peak.stretch)}%</div></div>`).join("")}`;
  const cells = rows.map((row) => {
    const element = panel.querySelector<HTMLElement>(`[data-m="${row.m}"]`)!;
    const get = (selector: string) => element.querySelector<HTMLElement>(selector)!;
    return { row, load: get(".load"), stretch: get(".stretch"), l: get(".l"), s: get(".s") };
  });
  refresh = (frame) => {
    for (const { row, load, stretch, l, s } of cells) {
      load.style.width = `${Math.min(100, row.load[frame] * 100)}%`;
      stretch.style.width = `${Math.min(100, row.stretch[frame] * 100)}%`;
      l.textContent = `${pct(row.load[frame])}%`;
      s.textContent = `${pct(row.stretch[frame])}%`;
    }
  };
}

function renderReview(panel: HTMLElement) {
  const { exercise, fault, issues, checks } = current();
  const spans = (issue: Issue) =>
    issue.frames.map(([from, to]) => (from === to ? `${from}` : `${from} to ${to}`)).join(", ");
  const flagged = issues.length
    ? issues
        .map(
          (issue) =>
            `<div class="item">${ICON[issue.severity]}<div><div class="title">${issue.title}</div><div class="detail">${issue.detail}. Frames ${spans(issue)}.</div></div></div>`,
        )
        .join("")
    : `<div class="item">${ICON.pass}<div><div class="title">Nothing flagged</div><div class="detail">No clipping, every joint inside its range, contacts held, movement smooth, balanced, and within the lifter's strength at ${state.loadKg} kg.</div></div></div>`;
  const form = checks
    .map(
      (check) =>
        `<div class="item">${check.pass ? ICON.pass : ICON.error}<div><div class="title">${check.label}</div><div class="detail">${check.measured}</div><details><summary>Instruction</summary><blockquote>${check.cue}</blockquote></details></div></div>`,
    )
    .join("");
  const a = exercise.agreement;
  const names = (muscles: Muscle[]) =>
    muscles.map((muscle) => MUSCLE_NAMES[muscle].toLowerCase()).join(", ");
  const faultsSection = exercise.faults.length
    ? `<h3>Detector tests</h3>
		<p class="note">Each one breaks this rep on purpose. Pick one to watch it and see what gets flagged.</p>
		${exercise.faults.map((item, i) => `<div class="item">${item.caught.length ? ICON.pass : ICON.error}<button class="fault" data-fault="${i}" aria-pressed="${i === state.fault}"><div class="title">${item.label}</div><div class="detail">${item.what} ${item.caught.length ? `Caught: ${item.raised.join(", ")}.` : "Missed."}</div></button></div>`).join("")}`
    : "";
  const framesHtml = exercise.images.length
    ? `<div class="frames">${exercise.images.map((src, i) => `<figure><img src="${src}" alt="" /><figcaption>Reference frame ${i + 1}</figcaption></figure>`).join("")}</div>`
    : "";
  panel.innerHTML = `
		<h3>Flags${fault ? " on this broken rep" : ""}</h3>${flagged}
		<h3>Form, checked against the app's instructions</h3>${form}
		<h3>Against the app's catalog</h3>
		<div class="stat"><span>Listed muscles among the model's most engaged<small>${names([...exercise.catalog.primary, ...exercise.catalog.secondary])}</small></span><span>${a.listedInTop} of ${a.listed}</span></div>
		<div class="stat"><span>Mean peak engagement<small>primary, secondary, unlisted</small></span><span>${pct(a.primaryMean)}% · ${pct(a.secondaryMean)}% · ${pct(a.otherMean)}%</span></div>
		${a.unexpected.length ? `<div class="stat"><span>Ranked high by the model, unlisted in the app<small>${names(a.unexpected)}</small></span><span>${a.unexpected.length}</span></div>` : ""}
		${a.stretched > 0 ? `<div class="stat"><span>Muscles the app marks as stretched that the model stretches<small>${names(exercise.catalog.stretched)}</small></span><span>${a.stretchedFound} of ${a.stretched}</span></div>` : ""}
		${framesHtml}
		${faultsSection}`;
  for (const button of panel.querySelectorAll<HTMLElement>(".fault")) {
    button.addEventListener("click", () => {
      const index = Number(button.dataset.fault);
      state.fault = state.fault === index ? -1 : index;
      applyLoadedExercise(true);
    });
  }
  refresh = () => {};
}

function formatRelativeTime(ms: number | null): string {
  if (!ms) return "unknown time";
  const diffSec = Math.round((Date.now() - ms) / 1000);
  if (Math.abs(diffSec) < 45) return "just now";
  const absMin = Math.round(Math.abs(diffSec) / 60);
  if (absMin < 60) return diffSec >= 0 ? `${absMin}m ago` : `in ${absMin}m`;
  const absHr = Math.round(absMin / 60);
  if (absHr < 48) return diffSec >= 0 ? `${absHr}h ago` : `in ${absHr}h`;
  const absDay = Math.round(absHr / 24);
  return diffSec >= 0 ? `${absDay}d ago` : `in ${absDay}d`;
}

function renderBakedMuscles(panel: HTMLElement) {
  const { rep, meta } = activeBaked!;
  const rows = MUSCLES.map((muscle, m) => {
    const series: number[] = [];
    let peak = 0;
    for (let f = 0; f < rep.frames; f++) {
      const base = f * rep.plates + m * 2;
      const v = Math.max(rep.engagement[base] ?? 0, rep.engagement[base + 1] ?? 0);
      series.push(v);
      if (v > peak) peak = v;
    }
    return { muscle, m, peak, series };
  })
    .filter((row) => row.peak >= 0.02)
    .toSorted((a, b) => b.peak - a.peak);
  const tag = (muscle: Muscle) =>
    meta.primaryMuscles.includes(muscle)
      ? "primary"
      : meta.secondaryMuscles.includes(muscle)
        ? "secondary"
        : "";
  panel.innerHTML = `
		<p class="note">Pre-baked engagement from R2 (normalized to the hardest-working muscle in this rep, matching the iPhone player). Switch to Local for live load scaling and raw strength shares. Drag a trace to scrub.</p>
		<div class="cols head"><span>Muscle</span><span>Through the rep</span><span>Now</span><span>Peak</span></div>
		${rows.map((row) => `<div class="row cols" data-m="${row.m}"><div class="name"><b>${MUSCLE_NAMES[row.muscle]}</b><small>${tag(row.muscle)}</small></div>${sparkline(row.series, "var(--engage)")}<span class="num now"></span><span class="num dim">${pct(row.peak)}%</span></div>`).join("")}
		<p class="note">${MUSCLES.length - rows.length} other groups stay under 2%.</p>`;
  const cells = rows.map((row) => {
    const element = panel.querySelector<HTMLElement>(`[data-m="${row.m}"]`)!;
    return {
      row,
      now: element.querySelector<HTMLElement>(".now")!,
      head: element.querySelector<SVGLineElement>(".head")!,
    };
  });
  refresh = (frame) => {
    const x = String((frame / Math.max(1, rep.frames - 1)) * 96);
    for (const { row, now, head } of cells) {
      now.textContent = `${pct(row.series[frame] ?? 0)}%`;
      head.setAttribute("x1", x);
      head.setAttribute("x2", x);
    }
  };
  scrubOn(panel);
}

function renderBakedStretch(panel: HTMLElement) {
  const { rep } = activeBaked!;
  const rows = MUSCLES.map((muscle, m) => {
    const stretch: number[] = [];
    let peak = 0;
    for (let f = 0; f < rep.frames; f++) {
      const base = f * rep.plates + m * 2;
      const v = Math.max(rep.stretch[base] ?? 0, rep.stretch[base + 1] ?? 0);
      stretch.push(v);
      if (v > peak) peak = v;
    }
    return { muscle, m, peak, stretch };
  })
    .filter((row) => row.peak >= 0.1)
    .toSorted((a, b) => b.peak - a.peak);
  panel.innerHTML = `
		<p class="note">Pre-baked stretch from R2. Baked app reps store engagement and stretch per frame; switch to Local for live tendon load estimates.</p>
		<div class="cols head"><span>Tendon</span><span>Stretch</span><span>Now</span><span>Peak</span></div>
		${rows.map((row) => `<div class="row cols" data-m="${row.m}"><div class="name"><b>${TENDONS[row.muscle]}</b><small>${MUSCLE_NAMES[row.muscle]}</small></div><div class="pair"><div class="meter"><i class="stretch" style="background:var(--stretch)"></i></div></div><span class="num now s"></span><span class="num dim">${pct(row.peak)}%</span></div>`).join("")}`;
  const cells = rows.map((row) => {
    const element = panel.querySelector<HTMLElement>(`[data-m="${row.m}"]`)!;
    return {
      row,
      stretch: element.querySelector<HTMLElement>(".stretch")!,
      s: element.querySelector<HTMLElement>(".s")!,
    };
  });
  refresh = (frame) => {
    for (const { row, stretch, s } of cells) {
      const val = row.stretch[frame] ?? 0;
      stretch.style.width = `${Math.min(100, val * 100)}%`;
      s.textContent = `${pct(val)}%`;
    }
  };
}

function renderBakedInfo(panel: HTMLElement) {
  const { rep, meta } = activeBaked!;
  const r2Info = sourcesInfo?.r2;
  const localInfo = sourcesInfo?.local;
  const names = (muscles: Muscle[]) =>
    muscles.map((muscle) => MUSCLE_NAMES[muscle].toLowerCase()).join(", ");
  const equipmentNames = rep.instances
    .map((inst) => inst.asset ?? "inline parts")
    .join(", ");
  const framesHtml = meta.images?.length
    ? `<div class="frames">${meta.images.map((src, i) => `<figure><img src="${src}" alt="" /><figcaption>Reference frame ${i + 1}</figcaption></figure>`).join("")}</div>`
    : "";
  panel.innerHTML = `
		<h3>R2 baked asset</h3>
		<p class="note">Playing the exact binary rep and equipment meshes served to the iPhone app from Cloudflare R2.</p>
		<div class="stat"><span>Asset version<small>${r2Info?.updatedAt ? new Date(r2Info.updatedAt).toLocaleString() : "unknown"}</small></span><span>${r2Info?.version ?? "—"}</span></div>
		<div class="stat"><span>Local checkout<small>${localInfo?.updatedAt ? new Date(localInfo.updatedAt).toLocaleString() : "unknown"}${localInfo?.dirty ? " · uncommitted edits" : ""}</small></span><span>${localInfo?.version ?? "—"}</span></div>
		<div class="stat"><span>Playback</span><span>${rep.frames} frames · ${rep.fps} fps</span></div>
		<div class="stat"><span>Camera<small>${rep.camera.lying ? "lying" : "upright"}${rep.camera.direction ? " · custom opening" : ""}</small></span><span>${rep.camera.view}</span></div>
		${equipmentNames ? `<div class="stat"><span>Equipment meshes<small>${equipmentNames}</small></span><span>${rep.instances.length}</span></div>` : ""}
		${rep.tethers.length ? `<div class="stat"><span>Cables / bands</span><span>${rep.tethers.length}</span></div>` : ""}
		<h3>App catalog muscles</h3>
		${meta.primaryMuscles.length ? `<div class="stat"><span>Primary<small>${names(meta.primaryMuscles)}</small></span><span>${meta.primaryMuscles.length}</span></div>` : ""}
		${meta.secondaryMuscles.length ? `<div class="stat"><span>Secondary<small>${names(meta.secondaryMuscles)}</small></span><span>${meta.secondaryMuscles.length}</span></div>` : ""}
		${framesHtml}
		${localInfo?.available ? `<button type="button" class="source-switch-btn" id="switch-to-local">Switch to Local for QA flags &amp; weight slider</button>` : ""}`;
  panel.querySelector<HTMLButtonElement>("#switch-to-local")?.addEventListener("click", () => {
    void switchSource("local");
  });
  refresh = () => {};
}

function renderPanel() {
  const panel = $("panel");
  if (activeBaked) {
    if (state.tab === "Muscles") renderBakedMuscles(panel);
    else if (state.tab === "Tendons") renderBakedStretch(panel);
    else renderBakedInfo(panel);
    $("flags").innerHTML = "";
  } else if (activeExercise) {
    if (state.tab === "Muscles") renderMuscles(panel);
    else if (state.tab === "Tendons") renderTendons(panel);
    else renderReview(panel);
    const total = sequence.poses.length;
    $("flags").innerHTML = current()
      .issues.flatMap((issue) =>
        issue.frames.map(
          ([from, to]) =>
            `<i style="left:${(from / total) * 100}%;width:${((to - from + 1) / total) * 100}%;background:var(--${issue.severity === "error" ? "bad" : "warn"})"></i>`,
        ),
      )
      .join("");
  }
  $("legend").innerHTML =
    state.mode === "Engagement"
      ? `<span>At rest</span><i style="background:linear-gradient(90deg,${ENGAGE_STOPS.join(",")})"></i><span>Hardest this rep</span>`
      : `<span>Slack</span><i style="background:linear-gradient(90deg,${STRETCH_STOPS.join(",")})"></i><span>End of range</span>`;
  lastShown = -1;
}

function renderPlay() {
  $("play").innerHTML = state.playing ? ICON.pause : ICON.play;
  $("play").setAttribute("aria-label", state.playing ? "Pause" : "Play");
}

let filteredLibrary: CatalogSummary[] = [];

function renderDrawerList(scrollActive = false) {
  if (!isLibraryMode) return;
  const q = $<HTMLInputElement>("library-search").value.trim().toLowerCase();
  const cat = $<HTMLSelectElement>("filter-category").value;
  const mus = $<HTMLSelectElement>("filter-muscle").value;
  filteredLibrary = libraryIndex.filter((item) => {
    if (cat && item.category !== cat) return false;
    if (mus && !item.primaryMuscles.includes(mus as Muscle) && !item.secondaryMuscles.includes(mus as Muscle)) {
      return false;
    }
    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) ||
      (item.equipmentLabel?.toLowerCase().includes(q) ?? false) ||
      (item.movementPattern?.toLowerCase().includes(q) ?? false) ||
      (item.alternativeNames?.some((n) => n.toLowerCase().includes(q)) ?? false)
    );
  });
  $("drawer-meta").textContent = `${filteredLibrary.length} of ${libraryIndex.length} exercises`;
  const list = $("drawer-list");
  list.innerHTML = filteredLibrary
    .map(
      (item) =>
        `<button type="button" class="drawer-item" data-id="${item.id}" aria-selected="${item.id === state.exerciseId}">
          <span class="di-title">${item.name}</span>
          <span class="di-sub">${item.primaryMuscles.map((m) => MUSCLE_NAMES[m]).join(", ")}${item.equipmentLabel ? ` · ${item.equipmentLabel}` : ""}</span>
        </button>`,
    )
    .join("");
  for (const btn of list.querySelectorAll<HTMLButtonElement>(".drawer-item")) {
    btn.addEventListener("click", () => {
      $("library-drawer").classList.remove("open");
      $("picker-trigger").setAttribute("aria-expanded", "false");
      void selectExerciseById(btn.dataset.id!, true);
    });
  }
  if (scrollActive) {
    list.querySelector<HTMLElement>('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
  }
}

const frameA = { value: null as ReturnType<typeof newFrame> | null };
const pose = { value: new Float64Array(0) };
const qa = new Quaternion();
const qb = new Quaternion();
let lastShown = -1;
const stage = { width: 0, height: 0 };
let lastTime = performance.now();

function draw(now: number) {
  if (!activeExercise && !activeBaked) {
    requestAnimationFrame(draw);
    return;
  }
  const dt = Math.min(0.1, Math.max(0, (now - lastTime) / 1000));
  lastTime = now;
  if (activeBaked) {
    const rep = activeBaked.rep;
    const count = rep.frames;
    if (state.playing) state.frame = (state.frame + dt * rep.fps * state.speed) % count;
    const i = Math.floor(state.frame) % count;
    const j = (i + 1) % count;
    const t = state.frame - Math.floor(state.frame);
    figure.poseBaked(rep.rotations, rep.translations, rep.joints, rep.fingers, i, j, t);
    const track = state.mode === "Engagement" ? rep.engagement : rep.stretch;
    const baseI = i * rep.plates;
    const baseJ = j * rep.plates;
    for (let k = 0; k < engagement.length; k++) {
      const a = track[baseI + k];
      engagement[k] = a + (track[baseJ + k] - a) * t;
    }
    figure.tint(engagement, state.mode === "Engagement" ? ENGAGE : STRETCH);
    updateBakedScene(i, j, t);
    const shown = Math.round(state.frame) % count;
    if (shown !== lastShown) {
      lastShown = shown;
      $<HTMLInputElement>("scrub").value = String(shown);
      refresh(shown);
    }
  } else if (activeExercise) {
    const count = sequence.poses.length;
    if (state.playing) state.frame = (state.frame + dt * sequence.fps * state.speed) % count;
    const i = Math.floor(state.frame) % count;
    const j = (i + 1) % count;
    const t = state.frame - Math.floor(state.frame);
    if (pose.value.length !== body.dofCount) pose.value = new Float64Array(body.dofCount);
    for (let d = 0; d < body.dofCount; d++)
      pose.value[d] = sequence.poses[i][d] + (sequence.poses[j][d] - sequence.poses[i][d]) * t;
    frameA.value ??= newFrame(body);
    figure.pose(fk(body, pose.value, frameA.value));
    const shown = Math.round(state.frame) % count;
    // Blended between frames like the pose, so slow playback fades instead of stepping.
    const rows = state.mode === "Engagement" ? analysis.activation : analysis.stretch;
    const scale = state.mode === "Engagement" ? hardest : 1;
    for (let k = 0; k < engagement.length; k++) {
      const a = rows[i][k];
      engagement[k] = (a + (rows[j][k] - a) * t) / scale;
    }
    figure.tint(engagement, state.mode === "Engagement" ? ENGAGE : STRETCH);
    props.children.forEach((group, p) => {
      const a = sequence.propStates[i][p];
      const b = sequence.propStates[j][p];
      group.position.set(
        a.pos[0] + (b.pos[0] - a.pos[0]) * t,
        a.pos[1] + (b.pos[1] - a.pos[1]) * t,
        a.pos[2] + (b.pos[2] - a.pos[2]) * t,
      );
      group.quaternion.copy(qa.set(...a.quat)).slerp(qb.set(...b.quat), t);
    });
    updateTethers(i, j, t);
    updateGlbNodes(i, j, t);
    if (shown !== lastShown) {
      lastShown = shown;
      $<HTMLInputElement>("scrub").value = String(shown);
      refresh(shown);
    }
  }
  const { clientWidth, clientHeight } = canvas.parentElement!;
  if (clientWidth !== stage.width || clientHeight !== stage.height) {
    const distance = camera.position.distanceTo(controls.target) / fitDistance();
    stage.width = clientWidth;
    stage.height = clientHeight;
    renderer.setSize(clientWidth, clientHeight, false);
    camera.aspect = clientWidth / clientHeight;
    camera.updateProjectionMatrix();
    camera.position
      .sub(controls.target)
      .setLength(distance * fitDistance())
      .add(controls.target);
  }
  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(draw);
}

const sigOf = (list: CatalogSummary[]) => list.map((e) => `${e.id}:${e.revision}`).join("|");
let lastLocalSig = "";
const lastLocalRevisions = new Map<string, string | undefined>();

function syncLocalRevisions(next: CatalogSummary[]): Map<string, string | undefined> {
  const prev = new Map(lastLocalRevisions);
  const nextIds = new Set<string>();
  for (const item of next) {
    nextIds.add(item.id);
    if (prev.get(item.id) !== item.revision) {
      loadedCache.delete(item.id);
    }
  }
  for (const id of loadedCache.keys()) {
    if (!nextIds.has(id)) loadedCache.delete(id);
  }
  lastLocalRevisions.clear();
  for (const item of next) lastLocalRevisions.set(item.id, item.revision);
  lastLocalSig = sigOf(next);
  return prev;
}

async function fetchSources(refreshR2 = false): Promise<SourcesPayload | null> {
  try {
    const resp = await fetch(refreshR2 ? "./sources.json?refresh=1" : "./sources.json", {
      cache: "no-store",
    });
    if (!resp.ok) return null;
    return (await resp.json()) as SourcesPayload;
  } catch {
    return null;
  }
}

async function fetchCatalogForSource(source: MotionSource): Promise<CatalogSummary[]> {
  const url = source === "r2" ? "/r2/catalog.json" : "./catalog.json";
  const resp = await fetch(url, { cache: "no-store" });
  if (!resp.ok) throw new Error(`Failed to fetch ${url} (${resp.status})`);
  return ((await resp.json()) as CatalogSummary[]).toSorted((a, b) => a.name.localeCompare(b.name));
}

function updateCategoryFilter() {
  const sel = $<HTMLSelectElement>("filter-category");
  const prev = sel.value;
  const categories = [...new Set(libraryIndex.map((e) => e.category))].sort();
  sel.innerHTML =
    `<option value="">All categories</option>` +
    categories.map((c) => `<option value="${c}">${c}</option>`).join("");
  if (categories.includes(prev)) sel.value = prev;
}

function renderSourceControl() {
  const wrap = $("source-control");
  if (!sourcesInfo) {
    wrap.hidden = true;
    return;
  }
  wrap.hidden = false;
  const info = sourcesInfo;
  segmented(
    "source",
    ["local", "r2"] as const,
    state.source,
    (src) => (src === "r2" ? "R2" : "Local"),
    (src) => {
      if (src !== state.source) void switchSource(src);
    },
  );
  const r2Btn = $("source").querySelector<HTMLButtonElement>('button[data-value="r2"]');
  if (r2Btn) {
    r2Btn.disabled = !info.r2.available;
    if (!info.r2.available) r2Btn.title = info.r2.error ?? "R2 unavailable";
  }
  const active = state.source === "r2" ? info.r2 : info.local;
  const isNewer = info.r2.available && state.source === info.defaultSource;
  const parts: string[] = [];
  if (state.source === "local" && active.building) parts.push("building…");
  else if (state.source === "local" && active.dirty) parts.push("dirty");
  if (active.updatedAt) parts.push(formatRelativeTime(active.updatedAt));
  if (isNewer) parts.push("newer");
  const metaEl = $("source-meta");
  metaEl.textContent = parts.join(" · ");
  const fmtFull = (label: string, s: SourceInfo) =>
    s.available
      ? `${label}: ${s.version ?? "—"} (${s.repCount} reps, ${s.updatedAt ? new Date(s.updatedAt).toLocaleString() : "unknown"}${s.dirty ? ", dirty" : ""})`
      : `${label}: unavailable (${s.error ?? "unknown"})`;
  wrap.title = `${fmtFull("R2", info.r2)}\n${fmtFull("Local", info.local)}`;
}

async function switchSource(nextSource: MotionSource) {
  if (nextSource === "r2" && sourcesInfo && !sourcesInfo.r2.available) return;
  (window as unknown as Record<string, unknown>).__MOTION_READY__ = false;
  state.source = nextSource;
  renderSourceControl();
  const prevId = state.exerciseId;
  libraryIndex = await fetchCatalogForSource(nextSource);
  if (nextSource === "local") syncLocalRevisions(libraryIndex);
  updateCategoryFilter();
  const target = libraryIndex.find((e) => e.id === prevId) ?? libraryIndex[0];
  if (target) {
    await selectExerciseById(target.id, true, false);
    renderDrawerList(true);
  } else {
    activeExercise = null;
    activeBaked = null;
    state.exerciseId = "";
    $("picker-name").textContent = "No exercises yet";
    $("picker-count").textContent = "0 exercises";
    $("stage-title").textContent = "No exercises available";
    $("panel").innerHTML = `<p class="note">${
      nextSource === "local" && sourcesInfo?.local.building
        ? "Building local exercises in the background… They will load automatically as soon as the build finishes."
        : `No exercises found in ${nextSource === "r2" ? "R2" : "local build"}.`
    }</p>`;
    renderDrawerList(false);
  }
}

async function init() {
  await preloadFigureAssets(".");
  applyActiveSkin();

  const settingSelect = $<HTMLSelectElement>("setting");
  settingSelect.innerHTML = SETTINGS.map(
    (s) => `<option value="${s.id}">${s.label}</option>`,
  ).join("");
  settingSelect.value = state.setting;
  settingSelect.addEventListener("change", () => {
    applyStageSetting(settingSelect.value as SettingId);
  });

  const skinSelect = document.getElementById("skin") as HTMLSelectElement | null;
  if (skinSelect) {
    skinSelect.innerHTML = MACHINE_SKINS.map(
      (s) => `<option value="${s.id}">${s.label}</option>`,
    ).join("");
    skinSelect.value = state.skin;
    skinSelect.addEventListener("change", () => {
      state.skin = skinSelect.value;
      applyActiveSkin();
    });
  }

  if (isLibraryMode) {
    document.documentElement.classList.add("library-mode");
    $("exercises").hidden = true;
    $("library-picker").hidden = false;
    $("stage-title").hidden = false;
    $("library-drawer").hidden = false;
    if (embedded.mode === "embedded-library" && embedded.catalog && embedded.exercisesGz) {
      const binStr = atob(embedded.exercisesGz);
      const bytes = new Uint8Array(binStr.length);
      for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);
      const list = (await new Response(
        new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip")),
      ).json()) as ExerciseData[];
      for (const item of list) loadedCache.set(item.sequence.id, item);
      libraryIndex = [...embedded.catalog].toSorted((a, b) => a.name.localeCompare(b.name));
    } else {
      sourcesInfo = await fetchSources(false);
      if (sourcesInfo) {
        if (explicitSource === "r2" && !sourcesInfo.r2.available) {
          state.source = "local";
        } else {
          state.source = explicitSource ?? sourcesInfo.defaultSource;
        }
        renderSourceControl();
      }
      libraryIndex = await fetchCatalogForSource(state.source);
      if (state.source === "local") syncLocalRevisions(libraryIndex);
      const appVersion = async () =>
        ((await (await fetch("./version.json", { cache: "no-store" })).json()) as { app: string }).app;
      const loadedApp = await appVersion().catch(() => null);
      let pollTicks = 0;
      setInterval(async () => {
        try {
          pollTicks++;
          // A rebuilt viewer (new skins, rendering, materials) needs a reload, not just new exercise data.
          if (loadedApp && (await appVersion()) !== loadedApp) {
            // The page reads its state from the hash, so put the current one there to come back to the same spot.
            const keep = new URLSearchParams({
              source: state.source,
              id: state.exerciseId,
              view: state.view,
              skin: state.skin,
              setting: state.setting,
              mode: state.mode,
              tab: state.tab,
              speed: String(state.speed),
              frame: String(Math.round(state.frame)),
              play: state.playing ? "1" : "0",
              load: String(state.loadKg),
            });
            location.hash = keep.toString();
            location.reload();
            return;
          }
          if (sourcesInfo && pollTicks % 5 === 0) {
            const refreshed = await fetchSources(pollTicks % 20 === 0);
            if (refreshed) {
              const prevR2Version = sourcesInfo.r2.version;
              sourcesInfo = refreshed;
              renderSourceControl();
              if (state.source === "r2" && refreshed.r2.available && refreshed.r2.version !== prevR2Version) {
                bakedRepCache.clear();
                bakedMeshCache.clear();
                await switchSource("r2");
                return;
              }
            }
          }
          if (state.source !== "local") return;
          const r = await fetch("./catalog.json", { cache: "no-store" });
          if (!r.ok) return;
          const next = ((await r.json()) as CatalogSummary[]).toSorted((a, b) =>
            a.name.localeCompare(b.name),
          );
          const nextSig = sigOf(next);
          if (nextSig === lastLocalSig) return;
          const prevMap = syncLocalRevisions(next);
          libraryIndex = next;
          const listEl = $("drawer-list");
          const prevScroll = listEl.scrollTop;
          renderDrawerList(false);
          listEl.scrollTop = prevScroll;
          const activeMeta = libraryIndex.find((e) => e.id === state.exerciseId);
          if (!activeExercise && libraryIndex.length > 0) {
            void selectExerciseById(libraryIndex[0].id, true, false);
          } else if (activeMeta && prevMap.get(activeMeta.id) !== activeMeta.revision) {
            void selectExerciseById(activeMeta.id, true, true);
          } else if (activeExercise && !activeMeta) {
            activeExercise = null;
            state.exerciseId = "";
            $("picker-name").textContent = "No exercises yet";
            $("picker-count").textContent = "0 exercises";
            $("stage-title").textContent = "No exercises built yet";
            $("panel").innerHTML = `<p class="note">No exercises are built yet. New exercises will load automatically as they are added.</p>`;
          }
        } catch {
          // Ignore transient poll failure while build writes catalog.json.
        }
      }, 3000);
    }

    updateCategoryFilter();
    $<HTMLSelectElement>("filter-muscle").innerHTML =
      `<option value="">All muscles</option>` +
      MUSCLES.map((m) => `<option value="${m}">${MUSCLE_NAMES[m]}</option>`).join("");

    $("picker-trigger").addEventListener("click", () => {
      const drawer = $("library-drawer");
      const open = drawer.classList.toggle("open");
      $("picker-trigger").setAttribute("aria-expanded", String(open));
      if (open) $<HTMLInputElement>("library-search").focus();
    });
    $("library-search").addEventListener("input", () => renderDrawerList());
    $("filter-category").addEventListener("change", () => renderDrawerList());
    $("filter-muscle").addEventListener("change", () => renderDrawerList());

    const startItem =
      libraryIndex.find((e) => e.id === state.exerciseId) ??
      libraryIndex[state.exerciseIndex] ??
      libraryIndex[0];
    if (startItem) {
      await selectExerciseById(startItem.id, true, true);
      renderDrawerList(true);
    } else {
      $("picker-name").textContent = "No exercises yet";
      $("picker-count").textContent = "0 exercises";
      $("stage-title").textContent = "No exercises built yet";
      $("panel").innerHTML = `<p class="note">No exercises are built yet. New exercises will load automatically as they are added.</p>`;
      renderDrawerList(false);
    }
  } else {
    const list = embedded.exercises!;
    const startEx =
      list.find((e) => e.sequence.id === state.exerciseId) ?? list[state.exerciseIndex] ?? list[0];
    state.exerciseIndex = Math.max(0, list.indexOf(startEx));
    segmented(
      "exercises",
      list.map((_, i) => i),
      state.exerciseIndex,
      (i) => list[i].sequence.name,
      (i) => {
        state.exerciseIndex = i;
        void selectExerciseById(list[i].sequence.id, true);
      },
    );
    await selectExerciseById(startEx.sequence.id, true, true);
  }

  segmented("tabs", TABS, state.tab, (tab) => tab, (tab) => {
    state.tab = tab;
    renderPanel();
  });
  segmented("modes", MODES, state.mode, (mode) => mode, (mode) => {
    state.mode = mode;
    renderPanel();
  });
  segmented("speeds", SPEEDS, state.speed, (speed) => `${speed}x`, (speed) => (state.speed = speed));
  segmented("views", VIEWS, state.view, (view) => view, setView);
  renderPlay();

  $("play").addEventListener("click", () => {
    state.playing = !state.playing;
    renderPlay();
  });
  $<HTMLInputElement>("scrub").addEventListener("input", (event) => {
    state.playing = false;
    state.frame = Number((event.target as HTMLInputElement).value);
    renderPlay();
  });
  $<HTMLInputElement>("load").addEventListener("input", (event) => {
    if (!activeExercise) return;
    state.loadKg = Number((event.target as HTMLInputElement).value);
    buildProps();
    reanalyze();
    renderLoad();
    renderPanel();
  });
  document.addEventListener("keydown", (event) => {
    if (
      event.target instanceof HTMLInputElement ||
      event.target instanceof HTMLButtonElement ||
      event.target instanceof HTMLSelectElement
    )
      return;
    if (event.key === " ") {
      event.preventDefault();
      $("play").click();
    } else if (isLibraryMode && (event.key === "ArrowDown" || event.key === "ArrowUp") && filteredLibrary.length) {
      event.preventDefault();
      const idx = filteredLibrary.findIndex((e) => e.id === state.exerciseId);
      const next =
        event.key === "ArrowDown"
          ? filteredLibrary[(idx + 1) % filteredLibrary.length]
          : filteredLibrary[(idx - 1 + filteredLibrary.length) % filteredLibrary.length];
      if (next) {
        void selectExerciseById(next.id, true).then(() => renderDrawerList(true));
      }
    }
  });

  // Programmatic hook for headless multi-view, close-up & skin screenshot verification.
  (window as unknown as Record<string, unknown>).__MOTION_SET__ = async (opts: {
    source?: MotionSource;
    id?: string;
    frame?: number;
    view?: (typeof VIEWS)[number];
    setting?: SettingId;
    skin?: string;
    mode?: (typeof MODES)[number];
    tab?: (typeof TABS)[number];
    focus?: "full" | "hands" | "handL" | "handR" | "feet";
    /** Frames these body anchors instead of the whole scene, from `dir` (toward the camera) when given. */
    lookAt?: { anchors: string[]; dir?: [number, number, number]; radius?: number };
    opening?: boolean;
  }) => {
    if (opts.source && opts.source !== state.source && isLibraryMode && sourcesInfo) {
      await switchSource(opts.source);
    }
    if (opts.id && opts.id !== state.exerciseId) await selectExerciseById(opts.id, true);
    if (opts.setting) {
      settingSelect.value = opts.setting;
      applyStageSetting(opts.setting);
    }
    if (opts.skin) {
      state.skin = opts.skin;
      if (skinSelect) skinSelect.value = opts.skin;
      applyActiveSkin();
    }
    if (opts.mode) {
      state.mode = opts.mode;
      select("modes", opts.mode);
      renderPanel();
    }
    if (opts.tab) {
      state.tab = opts.tab;
      select("tabs", opts.tab);
      renderPanel();
    }
    if (opts.frame !== undefined) {
      state.playing = false;
      state.frame = opts.frame;
      renderPlay();
    }
    if (opts.view) setView(opts.view);
    if (opts.opening) showOpening();
    if (opts.focus && opts.focus !== "full" && activeExercise) {
      const fIdx = Math.min(sequence.poses.length - 1, Math.max(0, Math.round(state.frame)));
      const fr = kin.frames[fIdx];
      const names =
        opts.focus === "hands"
          ? ["grip_L", "grip_R"]
          : opts.focus === "handL"
            ? ["grip_L"]
            : opts.focus === "handR"
              ? ["grip_R"]
              : ["heel_L", "heel_R", "ballIn_L", "ballIn_R", "toe_L", "toe_R"];
      const box = new Box3();
      for (const name of names) {
        if (body.anchors[name]) box.expandByPoint(anchorPoint(body, fr, name));
      }
      if (!box.isEmpty()) {
        const center = box.getCenter(new Vector3());
        const size = box.getSize(new Vector3());
        const radius = Math.max(0.22, size.length() * 0.65);
        const dist = (radius / Math.sin((camera.fov * Math.PI) / 360)) * 1.15;
        const dirByView: Record<(typeof VIEWS)[number], Vector3> = {
          Side: new Vector3(-1, 0.14, 0.06).normalize(),
          Front: new Vector3(0, 0.22, 1).normalize(),
          Back: new Vector3(0, 0.22, -1).normalize(),
          Top: new Vector3(0, 1, 0.05).normalize(),
          // A hand is shot from its own side so the body doesn't hide it.
          Angle:
            opts.focus === "feet"
              ? new Vector3(-0.78, 0.34, 0.52).normalize()
              : new Vector3(opts.focus === "handL" ? 0.3 : -0.3, 0.4, 0.87).normalize(),
        };
        let dir = dirByView[opts.view ?? state.view] ?? dirByView.Angle;
        if (opts.focus === "feet") {
          // Look at the feet from their instep side, so a footplate or step never stands between the camera and the soles.
          const instep = new Vector3();
          for (const side of ["L", "R"] as const) instep.add(new Vector3(0, 1, 0.35).applyQuaternion(fr.rot[body.index[`ankle_${side}`]]));
          dir = instep.normalize().multiplyScalar(0.75).add(new Vector3(-0.6, 0.1, 0.25)).normalize();
        }
        controls.target.copy(center);
        camera.position.copy(center).addScaledVector(dir, dist);
        controls.update();
      }
    }
    if (opts.lookAt && activeExercise) {
      const fr = kin.frames[Math.min(sequence.poses.length - 1, Math.max(0, Math.round(state.frame)))];
      const box = new Box3();
      for (const name of opts.lookAt.anchors) if (body.anchors[name]) box.expandByPoint(anchorPoint(body, fr, name));
      if (!box.isEmpty()) {
        const center = box.getCenter(new Vector3());
        const radius = Math.max(opts.lookAt.radius ?? 0.25, box.getSize(new Vector3()).length() * 0.65);
        const dist = (radius / Math.sin((camera.fov * Math.PI) / 360)) * 1.15;
        const dir = opts.lookAt.dir
          ? new Vector3(...opts.lookAt.dir).normalize()
          : camera.position.clone().sub(controls.target).normalize();
        controls.target.copy(center);
        camera.position.copy(center).addScaledVector(dir, dist);
        controls.update();
      }
    }
    draw(performance.now());
  };

  requestAnimationFrame(draw);
}

void init();
