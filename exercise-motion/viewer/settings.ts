import {
  AmbientLight,
  CanvasTexture,
  CircleGeometry,
  Color,
  DirectionalLight,
  Fog,
  GridHelper,
  Group,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  PMREMGenerator,
  RepeatWrapping,
  Scene,
  SRGBColorSpace,
  WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { STAGE_LIGHTS, STAGES, type SettingId, type StageSurface, type StageTexture } from "./look";

export type { SettingId } from "./look";
/** The stages a rep can be shown on; their looks are data in `look.ts`, which the app's export shares. */
export const SETTINGS = STAGES;

function makeRubberTexture(): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#1c1e22";
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4200; i++) {
    const x = (i * 73) % 256;
    const y = (i * 151) % 256;
    const bright = i % 11 === 0 ? "#4a5364" : i % 5 === 0 ? "#2a2e36" : "#14161a";
    ctx.fillStyle = bright;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.strokeStyle = "rgba(0,0,0,0.45)";
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 254, 254);
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.wrapS = tex.wrapT = RepeatWrapping;
  return tex;
}

function makeTurfTexture(): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#1f2e24";
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5000; i++) {
    const x = (i * 97) % 256;
    const y = (i * 193) % 256;
    ctx.fillStyle = i % 3 === 0 ? "#293d30" : "#18241c";
    ctx.fillRect(x, y, 2, 3);
  }
  ctx.fillStyle = "rgba(235, 240, 232, 0.25)";
  ctx.fillRect(0, 124, 256, 6);
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.wrapS = tex.wrapT = RepeatWrapping;
  return tex;
}

function makeWoodTexture(): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#b89670";
  ctx.fillRect(0, 0, 256, 256);
  const planks = 6;
  const h = 256 / planks;
  for (let i = 0; i < planks; i++) {
    ctx.fillStyle = i % 2 === 0 ? "#be9c76" : "#af8c66";
    ctx.fillRect(0, i * h, 256, h - 1);
    ctx.fillStyle = "rgba(80,55,30,0.22)";
    ctx.fillRect(0, (i + 1) * h - 1, 256, 1);
  }
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.wrapS = tex.wrapT = RepeatWrapping;
  return tex;
}

const TEXTURES: Record<StageTexture, () => CanvasTexture> = {
  rubber: makeRubberTexture,
  turf: makeTurfTexture,
  wood: makeWoodTexture,
};

function surfaceMesh(surface: StageSurface): Mesh {
  const geometry =
    surface.shape === "circle" ? new CircleGeometry(surface.size[0], surface.size[1]) : new PlaneGeometry(...surface.size);
  const material = new MeshStandardMaterial({ color: surface.color, roughness: surface.roughness, metalness: surface.metalness });
  if (surface.texture) {
    material.map = TEXTURES[surface.texture.name]();
    material.map.repeat.set(surface.texture.repeat, surface.texture.repeat);
  }
  if (surface.emissive) {
    material.emissive = new Color(surface.emissive.color);
    material.emissiveIntensity = surface.emissive.intensity;
  }
  const mesh = new Mesh(geometry, material);
  mesh.position.set(...surface.position);
  mesh.rotation.x = surface.rotationX;
  return mesh;
}

/**
 * Self-contained swappable environment/stage manager.
 * Exercises live purely at local y = 0; switching settings swaps floor, backdrop, walls, fog,
 * and lighting without ever touching or recomputing the exercise animation.
 */
export class StageEnvironment {
  readonly group = new Group();
  private readonly lights = new Group();
  readonly undersideLight: DirectionalLight;
  private currentId: SettingId = "studio-light";
  private hiddenForUnderside = false;
  private envApplied = false;

  constructor(
    private readonly scene: Scene,
    private readonly renderer: WebGLRenderer,
  ) {
    this.undersideLight = new DirectionalLight(STAGE_LIGHTS.underside.color, STAGE_LIGHTS.underside.intensity);
    this.undersideLight.position.set(...STAGE_LIGHTS.underside.position);
    this.undersideLight.visible = false;
    this.scene.add(this.group, this.lights, this.undersideLight);
    this.ensureEnvironment();
    this.apply("studio-light");
  }

  private ensureEnvironment() {
    if (this.envApplied) return;
    this.envApplied = true;
    const pmrem = new PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), STAGE_LIGHTS.environmentSigma).texture;
    this.scene.environmentIntensity = 0.45;
    pmrem.dispose();
  }

  get id(): SettingId {
    return this.currentId;
  }

  setUnderside(enabled: boolean) {
    this.hiddenForUnderside = enabled;
    this.group.visible = !enabled;
    this.undersideLight.visible = enabled;
  }

  apply(id: SettingId) {
    const stage = STAGES.find((item) => item.id === id);
    if (!stage) throw new Error(`Unknown stage "${id}"`);
    this.currentId = id;
    this.group.clear();
    this.lights.clear();
    this.renderer.setClearAlpha(stage.background ? 1 : 0);
    this.scene.background = stage.background ? new Color(stage.background) : null;
    this.scene.fog = stage.fog && stage.background ? new Fog(stage.background, stage.fog.near, stage.fog.far) : null;
    this.scene.environmentIntensity = stage.environmentIntensity;

    const { hemisphere, rim, fill } = stage;
    this.lights.add(
      new HemisphereLight(hemisphere.sky, hemisphere.ground, hemisphere.intensity),
      new AmbientLight(STAGE_LIGHTS.ambient.color, STAGE_LIGHTS.ambient.intensity),
    );
    const key = new DirectionalLight(STAGE_LIGHTS.key.color, stage.key);
    key.position.set(...STAGE_LIGHTS.key.position);
    const rimLight = new DirectionalLight(rim.color, rim.intensity);
    rimLight.position.set(...STAGE_LIGHTS.rim.position);
    this.lights.add(key, rimLight);
    if (fill) {
      const fillLight = new DirectionalLight(fill.color, fill.intensity);
      fillLight.position.set(...fill.position);
      this.lights.add(fillLight);
    }

    for (const surface of stage.surfaces) this.group.add(surfaceMesh(surface));
    if (stage.grid) {
      const grid = new GridHelper(stage.grid.size, stage.grid.divisions, stage.grid.center, stage.grid.line);
      grid.position.y = stage.grid.y;
      this.group.add(grid);
    }

    this.group.visible = !this.hiddenForUnderside;
  }
}
