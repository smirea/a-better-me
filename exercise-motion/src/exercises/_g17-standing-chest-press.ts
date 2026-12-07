import type { ExerciseSpec } from "../exercise";
import { standingChestPressMachine, standingChestPressNeutralMachine } from "../machines";
import { POSTURE_HINTS } from "../postures";
import { CHEST_BANDS, leverPress, type LeverPressConfig } from "./_g17-lever-press";

const STANDING = { ...POSTURE_HINTS.standing, "root.y": 1.04, "root.z": 0.13, "clavicle.prot": -12 };

const ARMS = {
  overhand: {
    start: { "shoulder.elev": 72, "shoulder.plane": -10, "shoulder.twist": 40, "elbow.flex": 105, "forearm.pron": 80 },
    end: { "shoulder.elev": 82, "shoulder.plane": 75, "shoulder.twist": 20, "elbow.flex": 6, "forearm.pron": 80 },
    plane: [-15, 8] as [number, number],
  },
  neutral: {
    start: { "shoulder.elev": 55, "shoulder.plane": -25, "shoulder.twist": 0, "elbow.flex": 105, "forearm.pron": 5 },
    end: { "shoulder.elev": 78, "shoulder.plane": 85, "shoulder.twist": 0, "elbow.flex": 6, "forearm.pron": 5 },
    plane: [-35, 0] as [number, number],
  },
};

const COMMON = {
  press: "Press the handles forward until you have straightened your elbows, which will disengage the safety arm (i.e., what the machine lever arms initially rest upon).",
  lower: "Let the handles move backward in a controlled manner through the full range of motion your shoulder mobility comfortably permits.",
  wrists:
    "Hold the handles on top of the bases of your palms (AKA heels of your hands) with mostly straight wrists that allow for a comfortable and stable grip you will maintain throughout your set.",
  blades: "Throughout your set, continue keeping your shoulder blades pulled back together, back snugly against the back pad, and feet planted on the footplate.",
  feet: "Step on the footplate and stand upright in a hip-width to shoulder-width stance with your back fully against the back pad.",
  neck: "If the pad is long enough for you to do so, rest your head and/or the back of your hip bones against the pad as well.",
};

/**
 * The standing chest press: on the footplate with the back on the tall pad, the arms rising from low axles in front to
 * handles beside the chest. The range limiter is set under the deepest point the lifter's shoulders reach, so the
 * stretch is the lifter's, not the arms' stop.
 */
export function standingChestPress(config: {
  id: string;
  catalogId: string;
  name: string;
  defaultLoadKg: number;
  grip: "overhand" | "neutral";
  at?: number;
  forearmCue: string;
  handleCue: string;
  gripCue?: { lo: number; hi: number; cue: string };
}): ExerciseSpec {
  const neutral = config.grip === "neutral";
  const arms = ARMS[config.grip];
  return leverPress({
    id: config.id,
    catalogId: config.catalogId,
    name: config.name,
    defaultLoadKg: config.defaultLoadKg,
    loadUnit: "total",
    machine: (neutral ? standingChestPressNeutralMachine : standingChestPressMachine) as unknown as LeverPressConfig["machine"],
    sign: 1,
    stop: 0,
    handle: "handle",
    style: config.grip,
    at: config.at ?? 0,
    arms: "both",
    load: { plates: true },
    posture: "standing",
    stance: { x: 0.14, heelZ: -0.04 },
    forearm: "level",
    hints: { body: STANDING, start: arms.start, end: arms.end },
    // "People commonly have the mobility to reach at least the point at which the handles are horizontally near chest level."
    startPress: [0, 15],
    startElbow: [95, 125],
    startPlane: arms.plane,
    handleBand: { ...CHEST_BANDS.lowerHalf, label: "Handles level with the lower chest", cue: config.handleCue },
    cues: { ...COMMON, forearm: config.forearmCue, grip: config.gripCue },
    cameraHint: { view: "Angle", azimuthDeg: -30, elevationDeg: 20 },
  });
}
