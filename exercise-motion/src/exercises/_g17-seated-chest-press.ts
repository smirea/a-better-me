import type { ExerciseSpec } from "../exercise";
import { chestPressMachine } from "../machines";
import { CHEST_BANDS, leverPress, type LeverPressConfig } from "./_g17-lever-press";

/**
 * The seated chest press on `chest-press-machine`: the arms hang from overhead axles and swing the handles forward at
 * the lower chest. The model has a selector stack and no horns, so the plate-loaded presses load each hand with the
 * stack's share of its side's plates (the dossier's depiction compromise until the machine gets horns).
 */
const machine = chestPressMachine as unknown as LeverPressConfig["machine"];
/** Stack lift per radian of the arms' mean swing (`chest-press-machine.ts`). */
const LIFT = 0.42;
/** The arms' stop, where the stack rests on its pin (`chest-press-machine.ts`). */
const STOP = -10;

const SITTING = { "root.pitch": -6, "hip.flex": 84, "hip.abd": 10, "knee.flex": 80, "ankle.dorsi": 4, "clavicle.prot": -12 };

const ARMS = {
  overhand: {
    start: { "shoulder.elev": 60, "shoulder.plane": -6, "shoulder.twist": 40, "elbow.flex": 100, "forearm.pron": 80 },
    end: { "shoulder.elev": 80, "shoulder.plane": 75, "shoulder.twist": 20, "elbow.flex": 6, "forearm.pron": 80 },
    plane: [-10, 0] as [number, number],
  },
  wide: {
    start: { "shoulder.elev": 80, "shoulder.plane": -8, "shoulder.twist": 45, "elbow.flex": 95, "forearm.pron": 80 },
    end: { "shoulder.elev": 82, "shoulder.plane": 65, "shoulder.twist": 25, "elbow.flex": 6, "forearm.pron": 80 },
    plane: [-12, -2] as [number, number],
  },
  neutral: {
    start: { "shoulder.elev": 55, "shoulder.plane": -25, "shoulder.twist": 0, "elbow.flex": 105, "forearm.pron": 5 },
    end: { "shoulder.elev": 78, "shoulder.plane": 86, "shoulder.twist": 0, "elbow.flex": 6, "forearm.pron": 5 },
    plane: [-35, -10] as [number, number],
  },
};

export type SeatedGrip = keyof typeof ARMS;

const CUES = {
  overhand: {
    forearm:
      "While motion simultaneously occurs at your shoulders and elbows, your elbows should remain level with your wrists and the handles when viewed from the side.",
    single: "While keeping your forearm aligned with the angle at which you are pressing, drive the handle forward until your elbow is straight.",
  },
  neutral: {
    forearm: "Keep your elbows stacked behind your wrists and the handles while driving your elbows forward.",
    single: "While keeping your forearm aligned with the angle at which you are pressing, drive the handle forward until your elbow is straight.",
  },
};

export function seatedChestPress(config: {
  id: string;
  catalogId: string;
  name: string;
  defaultLoadKg: number;
  loadUnit: "total" | "perSide";
  grip: SeatedGrip;
  arms: "both" | "right";
  seatOffset?: number;
  /** Where the hand sits along a horizontal handle, outward positive. */
  at?: number;
  band?: keyof typeof CHEST_BANDS;
  handleCue: string;
  pressCue: string;
  lowerCue: string;
  gripCue?: { lo: number; hi: number; cue: string };
}): ExerciseSpec {
  const arms = ARMS[config.grip];
  const single = config.arms === "right";
  const side = (hints: Record<string, number>) =>
    single ? Object.fromEntries(Object.entries(hints).map(([k, v]) => [k.replace(".", "_R."), v])) : hints;
  // The free hand rests on the left thigh.
  const idle: Record<string, number> = single ? { "shoulder_L.elev": 30, "shoulder_L.plane": 45, "shoulder_L.twist": 20, "elbow_L.flex": 50, "forearm_L.pron": 80 } : {};
  const neutral = config.grip === "neutral";
  const band = CHEST_BANDS[config.band ?? "lowerHalf"];
  return leverPress({
    id: config.id,
    catalogId: config.catalogId,
    name: config.name,
    defaultLoadKg: config.defaultLoadKg,
    loadUnit: config.loadUnit,
    machine,
    sign: -1,
    stop: STOP,
    handle: neutral ? "neutral" : "handle",
    style: neutral ? "neutral" : "overhand",
    at: config.at ?? 0,
    arms: config.arms,
    idle: "thigh",
    // The idle arm rests where the lifter set the arms' start, in front of the chest, clear of the arm beside it.
    idleAt: -2,
    load: { lift: LIFT },
    seatOffset: config.seatOffset ?? 0.08,
    posture: "seated",
    stance: { x: 0.16, heelZ: 0.38 },
    forearm: "level",
    hints: {
      body: { "root.y": 0.46 + (config.seatOffset ?? 0.08) + 0.085, "root.z": 0.02, ...SITTING, ...idle },
      start: side(arms.start),
      end: side(arms.end),
    },
    startPress: [STOP, 20],
    startElbow: [100, 135],
    // "Aligning your elbows directly behind the handles will naturally promote the appropriate degree of elbow tuck."
    ...(neutral ? { startElev: [40, 55] as [number, number] } : {}),
    startPlane: arms.plane,
    handleBand: { ...band, label: "Handles level with the chest", cue: config.handleCue },
    cues: {
      press: config.pressCue,
      lower: config.lowerCue,
      wrists: single
        ? "Hold the handle on top of the base of your palm (AKA heel of your hand) with a mostly straight wrist that allows for a comfortable and stable grip throughout your set."
        : "Hold the handles on top of the bases of your palms (AKA heels of your hands) with mostly straight wrists that allow for a comfortable and stable grip that you will maintain throughout your set.",
      blades: single
        ? "Throughout your set, continue keeping your shoulder blades pulled back together, back snugly against the back pad, and feet stationary."
        : "Throughout your set, continue keeping your shoulder blades pulled back together, back snugly against the back pad, and feet planted on the ground.",
      forearm: single ? CUES[neutral ? "neutral" : "overhand"].single : CUES[neutral ? "neutral" : "overhand"].forearm,
      feet: "Your feet should be flat on the ground.",
      neck: "You can optionally rest your head against the back pad if it is tall enough, or you can simply keep your neck near a neutral position, like when you are normally looking straight ahead.",
      grip: config.gripCue,
    },
    cameraHint: { view: "Angle", azimuthDeg: -25, elevationDeg: 28 },
  });
}

