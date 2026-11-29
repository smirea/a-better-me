import { BoxGeometry, BufferGeometry, CapsuleGeometry, CylinderGeometry, SphereGeometry } from "three";
import type { Material, Part } from "../src/equipment";

/**
 * Everything about how a rep looks that is not three.js code: colours, material numbers, the camera and the stages.
 * The web viewer draws from it and `scripts/export-app.ts` writes it into the app's assets, so the phone shows the
 * same thing without a second copy of any number.
 */

export interface MaterialLook {
  color: string;
  roughness: number;
  metalness: number;
}

/** The materials of parametric parts: equipment and props drawn from primitives instead of a GLB. */
export const PART_MATERIALS: Record<Material, MaterialLook> = {
  steel: { color: "#444850", roughness: 0.52, metalness: 0.55 },
  chrome: { color: "#c4c8cf", roughness: 0.25, metalness: 0.86 },
  pad: { color: "#23252a", roughness: 0.88, metalness: 0.04 },
  plate: { color: "#191a1e", roughness: 0.58, metalness: 0.22 },
  rubber: { color: "#8b4334", roughness: 0.9, metalness: 0 },
  cable: { color: "#9da6b5", roughness: 0.35, metalness: 0.72 },
  band: { color: "#e06d53", roughness: 0.75, metalness: 0.02 },
  wood: { color: "#9e7a52", roughness: 0.78, metalness: 0.04 },
  accent: { color: "#3b82f6", roughness: 0.48, metalness: 0.3 },
};

export function partGeometry(part: Part): BufferGeometry {
  if (part.shape === "box") return new BoxGeometry(...part.size);
  if (part.shape === "sphere") return new SphereGeometry(part.size[0], 24, 18);
  if (part.shape === "capsule") return new CapsuleGeometry(part.size[0], part.size[1], 8, 20).rotateZ(Math.PI / 2);
  return new CylinderGeometry(part.size[0], part.size[0], part.size[1], 32).rotateZ(Math.PI / 2);
}

/** A tether segment: a unit cylinder along Y, scaled to the segment's radius and length. */
export const TETHER_SIDES = 12;
export const TETHER_RADIUS = { cable: 0.004, band: 0.01 };

export const FIGURE_LOOK = {
  body: "#2e2e2e",
  plate: "#4a4a4a",
  roughness: 0.66,
  metalness: 0.02,
  bumpScale: 1.6,
  /** Where a plate's colour fades in across its relief, so the grooves between plates stay the body's colour. */
  rise: [0.12, 0.55] as [number, number],
};

// Each ramp starts at the resting plate and climbs in both hue and lightness, so two muscles a fifth apart read as
// different colours and not two shades of one blue.
export const ENGAGE_STOPS = ["#4a4a4a", "#34508f", "#276ef1", "#35c3ff", "#f1fdff"];
export const STRETCH_STOPS = ["#4a4a4a", "#7c4a2b", "#f0883a", "#ffcb7d", "#fff4dc"];

export const CAMERA = { fov: 32, near: 0.1, far: 60, minDistance: 1.0, maxDistance: 12 };

export const VIEWS = ["Front", "Back", "Side", "Angle", "Top"] as const;
export type View = (typeof VIEWS)[number];
type Offset = [number, number, number];

/** Where the camera sits from the fit centre for each view, before normalising; a lying lifter is seen from above. */
export const VIEW_OFFSETS: Record<View, { upright: Offset; lying: Offset }> = {
  Front: { upright: [0, 0, 1], lying: [0, 0.3, 1] },
  Back: { upright: [0, 0, -1], lying: [0, -1, -0.02] },
  Side: { upright: [-1, 0.06, 0], lying: [-1, 0.06, 0] },
  Angle: { upright: [-0.66, 0.22, 0.72], lying: [-0.7, 0.45, 0.62] },
  Top: { upright: [0, 1, 0.02], lying: [0, 1, 0.02] },
};

export interface Opening {
  view?: View;
  azimuthDeg?: number;
  elevationDeg?: number;
  zoom?: number;
}

/** A rep's opening camera: the unit direction from the fit centre to the camera, and how many times closer than the fit. */
export function openingCamera(hint: Opening | undefined, lying: boolean) {
  const [x, y, z] = VIEW_OFFSETS[hint?.view ?? "Angle"][lying ? "lying" : "upright"];
  const azimuth = hint?.azimuthDeg === undefined ? Math.atan2(x, z) : (hint.azimuthDeg * Math.PI) / 180;
  const elevation = hint?.elevationDeg === undefined ? Math.asin(y / Math.hypot(x, y, z)) : (hint.elevationDeg * Math.PI) / 180;
  return {
    direction: [Math.cos(elevation) * Math.sin(azimuth), Math.sin(elevation), Math.cos(elevation) * Math.cos(azimuth)] as Offset,
    zoom: hint?.zoom ?? 1,
    named: hint?.azimuthDeg === undefined && hint?.elevationDeg === undefined && (hint?.zoom ?? 1) === 1,
  };
}

export type SettingId = "studio-dark" | "studio-light" | "gym-floor" | "turf-arena" | "warm-loft" | "transparent";

export type StageTexture = "rubber" | "turf" | "wood";

/** A lit surface of a stage. A plane faces +Z before `rotationX` turns it, as three's `PlaneGeometry` does. */
export type StageSurface = {
  shape: "circle" | "plane";
  /** A circle's radius, or a plane's width and height. */
  size: [number, number];
  position: [number, number, number];
  rotationX: number;
  color: string;
  texture?: { name: StageTexture; repeat: number };
  roughness: number;
  metalness: number;
  emissive?: { color: string; intensity: number };
};

export interface StageLook {
  id: SettingId;
  label: string;
  lightUi?: boolean;
  /** Null draws nothing behind the scene. */
  background: string | null;
  fog?: { near: number; far: number };
  environmentIntensity: number;
  hemisphere: { sky: string; ground: string; intensity: number };
  key: number;
  rim: { color: string; intensity: number };
  fill?: { color: string; intensity: number; position: [number, number, number] };
  surfaces: StageSurface[];
  grid?: { size: number; divisions: number; center: string; line: string; y: number };
}

export const STAGE_LIGHTS = {
  ambient: { color: "#ffffff", intensity: 0.25 },
  key: { color: "#ffffff", position: [-2.6, 4.4, 3.6] as [number, number, number] },
  rim: { position: [3, 2.6, -3.5] as [number, number, number] },
  /** Lights a lying lifter seen from below, when the stage and the equipment are hidden. */
  underside: { color: "#ffffff", intensity: 1.5, position: [-2, -4, 1.5] as [number, number, number] },
  /** `RoomEnvironment` blurred by this sigma is every stage's environment map (`scripts/env-asset.ts` bakes it for the app). */
  environmentSigma: 0.04,
};

const FLOOR_TURN = -Math.PI / 2;
const floor = (texture: StageTexture, repeat: number, roughness: number, metalness: number): StageSurface => ({
  shape: "plane",
  size: [26, 26],
  position: [0, -0.002, 0],
  rotationX: FLOOR_TURN,
  color: "#ffffff",
  texture: { name: texture, repeat },
  roughness,
  metalness,
});

export const STAGES: readonly StageLook[] = [
  {
    id: "studio-light",
    label: "Pure White",
    lightUi: true,
    background: "#ffffff",
    environmentIntensity: 0.62,
    hemisphere: { sky: "#ffffff", ground: "#e5e7eb", intensity: 1.55 },
    key: 1.95,
    rim: { color: "#dbeafe", intensity: 1.05 },
    fill: { color: "#f8fafc", intensity: 0.55, position: [2.8, 1.8, 3.0] },
    surfaces: [],
  },
  {
    id: "studio-dark",
    label: "Studio Dark",
    background: "#151414",
    environmentIntensity: 0.4,
    hemisphere: { sky: "#ffffff", ground: "#2a2622", intensity: 1.4 },
    key: 2.0,
    rim: { color: "#9db8ff", intensity: 1.15 },
    surfaces: [
      { shape: "circle", size: [3.4, 64], position: [0, -0.002, 0], rotationX: FLOOR_TURN, color: "#1c1b1b", roughness: 0.96, metalness: 0.04 },
    ],
    grid: { size: 6, divisions: 12, center: "#2b2929", line: "#242222", y: -0.001 },
  },
  {
    id: "gym-floor",
    label: "Gym Floor",
    background: "#1c2028",
    fog: { near: 9, far: 24 },
    environmentIntensity: 0.55,
    hemisphere: { sky: "#eef4ff", ground: "#252932", intensity: 1.25 },
    key: 2.0,
    rim: { color: "#7dd3fc", intensity: 1.0 },
    surfaces: [
      floor("rubber", 16, 0.88, 0.06),
      { shape: "plane", size: [26, 7], position: [0, 3.5, -5.5], rotationX: 0, color: "#252a34", roughness: 0.9, metalness: 0.05 },
      { shape: "plane", size: [26, 0.14], position: [0, 0.07, -5.49], rotationX: 0, color: "#14171d", roughness: 0.7, metalness: 0 },
      {
        shape: "plane",
        size: [5.5, 0.14],
        position: [0, 4.4, -0.5],
        rotationX: Math.PI / 2,
        color: "#ffffff",
        roughness: 1,
        metalness: 0,
        emissive: { color: "#dbeafe", intensity: 1.6 },
      },
    ],
  },
  {
    id: "turf-arena",
    label: "Turf Arena",
    background: "#181e1c",
    fog: { near: 9, far: 24 },
    environmentIntensity: 0.5,
    hemisphere: { sky: "#f8fafc", ground: "#1d2c22", intensity: 1.3 },
    key: 2.0,
    rim: { color: "#a7f3d0", intensity: 0.95 },
    surfaces: [floor("turf", 10, 0.96, 0)],
  },
  {
    id: "warm-loft",
    label: "Warm Loft",
    lightUi: true,
    background: "#ebe5dc",
    fog: { near: 9, far: 24 },
    environmentIntensity: 0.6,
    hemisphere: { sky: "#fffaf0", ground: "#b89f82", intensity: 1.5 },
    key: 1.9,
    rim: { color: "#fde68a", intensity: 0.85 },
    surfaces: [
      floor("wood", 10, 0.72, 0.04),
      { shape: "plane", size: [26, 7], position: [0, 3.5, -5.5], rotationX: 0, color: "#e3dcd2", roughness: 0.94, metalness: 0 },
    ],
  },
  {
    id: "transparent",
    label: "Transparent",
    background: null,
    environmentIntensity: 0.5,
    hemisphere: { sky: "#ffffff", ground: "#30343c", intensity: 1.45 },
    key: 2.0,
    rim: { color: "#9db8ff", intensity: 1.1 },
    surfaces: [],
  },
];

export const DEFAULT_STAGE: SettingId = "studio-light";
