import type { ExerciseSpec, FormCheck } from "../exercise";
import { gripCenter } from "../grasp";
import { pinLoadedInclinePressMachine, plateLoadedInclinePressMachine } from "../machines";
import { CHEST_BANDS, leverPress, type LeverPressConfig } from "./_g17-lever-press";

/** Stack lift per radian of the arms' mean press on the pin-loaded incline press (`lever-press.ts`). */
const PIN_LIFT = 0.3;
const SEAT_TOP = 0.44;

const ARMS = {
  incline: {
    start: { "shoulder.elev": 60, "shoulder.plane": 0, "shoulder.twist": 30, "elbow.flex": 110, "forearm.pron": 75 },
    end: { "shoulder.elev": 120, "shoulder.plane": 75, "shoulder.twist": 10, "elbow.flex": 6, "forearm.pron": 75 },
  },
  super: {
    start: { "shoulder.elev": 55, "shoulder.plane": 10, "shoulder.twist": 20, "elbow.flex": 120, "forearm.pron": 75 },
    end: { "shoulder.elev": 145, "shoulder.plane": 70, "shoulder.twist": 5, "elbow.flex": 6, "forearm.pron": 75 },
  },
};

/**
 * The seated incline press on `plate-loaded-incline-press` / `pin-loaded-incline-press`: the arms hang from axles above
 * and behind the head and swing the handles forward and up from the chest. The super incline is the same machine set
 * low, so its handles leave from the upper chest and the press rises more than it travels forward.
 */
export function seatedInclinePress(config: {
  id: string;
  catalogId: string;
  name: string;
  defaultLoadKg: number;
  loadUnit: "total" | "perSide";
  machine: "pin" | "plate";
  arms: "both" | "right";
  path: "incline" | "super";
  seatOffset?: number;
  at?: number;
  handleCue: string;
  forearmStartCue: string;
  pressCue: string;
  lowerCue: string;
  forearmCue: string;
  wristCue: string;
  bladesCue: string;
  neckCue: string;
  gripCue?: { lo: number; hi: number; cue: string };
  extraChecks?: LeverPressConfig["extraChecks"];
}): ExerciseSpec {
  const single = config.arms === "right";
  const superIncline = config.path === "super";
  const arms = ARMS[config.path];
  const side = (hints: Record<string, number>) =>
    single ? Object.fromEntries(Object.entries(hints).map(([k, v]) => [k.replace(".", "_R."), v])) : hints;
  // The reference photos rest the free hand on the hip.
  const idle: Record<string, number> = single ? { "shoulder_L.elev": 30, "shoulder_L.plane": 45, "shoulder_L.twist": 20, "elbow_L.flex": 60, "forearm_L.pron": 80 } : {};
  const seatOffset = config.seatOffset ?? 0;
  return leverPress({
    id: config.id,
    catalogId: config.catalogId,
    name: config.name,
    defaultLoadKg: config.defaultLoadKg,
    loadUnit: config.loadUnit,
    machine: (config.machine === "pin" ? pinLoadedInclinePressMachine : plateLoadedInclinePressMachine) as unknown as LeverPressConfig["machine"],
    sign: -1,
    stop: 0,
    handle: "handle",
    style: "overhand",
    at: config.at ?? 0,
    arms: config.arms,
    idle: "thigh",
    load: config.machine === "pin" ? { lift: PIN_LIFT } : { plates: true },
    seatOffset,
    posture: "seated",
    stance: { x: 0.17, heelZ: 0.38 },
    forearm: "press",
    hints: {
      body: {
        "root.y": SEAT_TOP + seatOffset + 0.085,
        "root.z": -0.01,
        "root.pitch": -14,
        "hip.flex": 80,
        "hip.abd": 10,
        "knee.flex": 82,
        "clavicle.prot": -14,
        ...idle,
      },
      start: side(arms.start),
      end: side(arms.end),
    },
    startForearm: {
      range: superIncline ? [45, 65] : [30, 45],
      cue: config.forearmStartCue,
    },
    handleBand: {
      ...(superIncline ? CHEST_BANDS.upper : CHEST_BANDS.middleToUpper),
      label: superIncline ? "Handles level with the upper chest" : "Handles level with the middle-to-upper chest",
      cue: config.handleCue,
    },
    cues: {
      press: config.pressCue,
      lower: config.lowerCue,
      wrists: config.wristCue,
      blades: config.bladesCue,
      forearm: config.forearmCue,
      feet: "Your feet should be flat on the ground under your bent knees.",
      neck: config.neckCue,
      grip: config.gripCue,
    },
    extraChecks: config.extraChecks,
    cameraHint: { view: "Angle", azimuthDeg: -30, elevationDeg: 15, zoom: 0.8 },
  });
}

/** The handle's travel from the stretch to lockout, rising more than it moves forward. */
export const mostlyUpward = (cue: string): NonNullable<LeverPressConfig["extraChecks"]> => (body, grasps) => {
  const g = grasps[grasps.length - 1];
  return [
    {
      id: "press-mostly-up",
      label: "Handles travel more up than forward",
      cue,
      evaluate: ({ frames, top }) => {
        const end = frames.reduce((best, f) => (gripCenter(body, f, g.side, g.grip, g.handle.radius).y > gripCenter(body, best, g.side, g.grip, g.handle.radius).y ? f : best), frames[top]);
        const a = gripCenter(body, frames[top], g.side, g.grip, g.handle.radius);
        const b = gripCenter(body, end, g.side, g.grip, g.handle.radius);
        const rise = b.y - a.y;
        const forward = b.z - a.z;
        return { pass: rise > forward, measured: `handles rise ${(rise * 100).toFixed(0)} cm and travel ${(forward * 100).toFixed(0)} cm forward` };
      },
    } satisfies FormCheck,
  ];
};
