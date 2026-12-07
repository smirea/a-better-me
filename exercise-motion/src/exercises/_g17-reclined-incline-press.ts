import type { ExerciseSpec } from "../exercise";
import { inclineBenchPressMachine, LYING_PRESS_LIFT, pinLoadedInclineBenchPressMachine, pinLoadedInclineBenchPressNeutralMachine } from "../machines";
import { POSTURE_HINTS } from "../postures";
import { CHEST_BANDS, leverPress, type LeverPressConfig } from "./_g17-lever-press";

const MACHINES = {
  plate: { machine: inclineBenchPressMachine, load: { plates: true } },
  pin: { machine: pinLoadedInclineBenchPressMachine, load: { lift: LYING_PRESS_LIFT } },
  pinNeutral: { machine: pinLoadedInclineBenchPressNeutralMachine, load: { lift: LYING_PRESS_LIFT } },
} as const;


/** The seat set low, so the lifter lies lower on the backrest under the handles, which stand over his chest. */
const SEAT = -0.05;

const RECLINED = { ...POSTURE_HINTS.seated, "root.y": 0.54 + SEAT, "root.z": 0.08, "root.pitch": -50, "hip.flex": 42, "knee.flex": 80, "clavicle.prot": -12 };

/** Arms vertical in the room at lockout: on a trunk 40° above level that is about 130° of elevation. */
const ARMS = {
  overhand: {
    start: { "shoulder.elev": 80, "shoulder.plane": 0, "shoulder.twist": 40, "elbow.flex": 95, "forearm.pron": 80 },
    end: { "shoulder.elev": 128, "shoulder.plane": 85, "shoulder.twist": 5, "elbow.flex": 6, "forearm.pron": 80 },
    elev: [75, 90] as [number, number],
  },
  neutral: {
    start: { "shoulder.elev": 58, "shoulder.plane": 0, "shoulder.twist": 0, "elbow.flex": 100, "forearm.pron": 5 },
    end: { "shoulder.elev": 128, "shoulder.plane": 88, "shoulder.twist": 0, "elbow.flex": 6, "forearm.pron": 5 },
    elev: [50, 65] as [number, number],
  },
};

/**
 * The reclined incline press: lying back on a 40° backrest, buttocks on the seat, the arms rising from low axles behind
 * the head to press the handles straight up in the room with the forearms plumb under them.
 */
export function reclinedInclinePress(config: {
  id: string;
  catalogId: string;
  name: string;
  defaultLoadKg: number;
  loadUnit: "total" | "perSide";
  machine: keyof typeof MACHINES;
  grip: "overhand" | "neutral";
  arms: "both" | "right";
  band: "middle" | "middleToUpper";
  at?: number;
  handleCue: string;
  pressCue: string;
  lowerCue: string;
  forearmCue: string;
  wristCue: string;
  bladesCue: string;
  gripCue?: { lo: number; hi: number; cue: string };
}): ExerciseSpec {
  const arms = ARMS[config.grip];
  const single = config.arms === "right";
  const side = (hints: Record<string, number>) =>
    single ? Object.fromEntries(Object.entries(hints).map(([k, v]) => [k.replace(".", "_R."), v])) : hints;
  const idle = single ? Object.fromEntries(Object.entries(arms.start).map(([k, v]) => [k.replace(".", "_L."), v])) : {};
  const { machine, load } = MACHINES[config.machine];
  return leverPress({
    id: config.id,
    catalogId: config.catalogId,
    name: config.name,
    defaultLoadKg: config.defaultLoadKg,
    loadUnit: config.loadUnit,
    machine: machine as unknown as LeverPressConfig["machine"],
    sign: -1,
    stop: 0,
    handle: "handle",
    style: config.grip,
    at: config.at ?? 0,
    arms: config.arms,
    idle: "handle",
    load,
    // "approximately level with your middle chest": the neutral handles sit lower, so the seat goes to its bottom.
    seatOffset: config.grip === "neutral" ? -0.06 : SEAT,
    posture: "reclined",
    stance: { x: 0.2, heelZ: 0.5 },
    forearm: "plumb",
    hints: { body: { ...RECLINED, ...(config.grip === "neutral" ? { "root.y": 0.48 } : {}), ...idle }, start: side(arms.start), end: side(arms.end) },
    startPress: [0, 15],
    startElbow: [85, 110],
    startElev: arms.elev,
    // No plane window: with the forearms plumb under the handles the upper arms settle where the backrest lets them.
    handleBand: {
      ...CHEST_BANDS[config.band],
      // "approximately level with your middle chest": a centimetre under the band still reads as the middle chest.
      ...(config.band === "middle" ? { lo: CHEST_BANDS.middle.lo - 0.01 } : {}),
      label: config.band === "middle" ? "Handles level with the middle chest" : "Handles level with the middle-to-upper chest",
      cue: config.handleCue,
      // The forearms stand plumb, so the handles are over the chest seen from the side, not square to the trunk.
      along: [0, 1, 0],
    },
    cues: {
      press: config.pressCue,
      lower: config.lowerCue,
      wrists: config.wristCue,
      blades: config.bladesCue,
      forearm: config.forearmCue,
      feet: "Your buttocks should be resting on the seat, and your feet should be flat on the ground under your bent knees.",
      neck: "If the back pad is sufficiently tall, rest your head against it. Otherwise, keep your neck near a neutral position, like when you are normally looking straight ahead.",
      grip: config.gripCue,
    },
    cameraHint: { view: "Angle", azimuthDeg: -45, elevationDeg: 20 },
  });
}
