import type { ExerciseSpec } from "../exercise";
import {
  LYING_PRESS_LIFT,
  lyingChestPressMachine,
  lyingChestPressNeutralMachine,
  lyingDeclinePressMachine,
  plateLoadedLyingChestPressMachine,
  plateLoadedLyingChestPressNeutralMachine,
} from "../machines";
import { checkJointWithinAt, POSTURE_HINTS } from "../postures";
import { leverPress, type LeverPressConfig } from "./_g17-lever-press";

const MACHINES = {
  pin: { machine: lyingChestPressMachine, load: { lift: LYING_PRESS_LIFT } },
  pinNeutral: { machine: lyingChestPressNeutralMachine, load: { lift: LYING_PRESS_LIFT } },
  plate: { machine: plateLoadedLyingChestPressMachine, load: { plates: true } },
  plateNeutral: { machine: plateLoadedLyingChestPressNeutralMachine, load: { plates: true } },
  decline: { machine: lyingDeclinePressMachine, load: { plates: true } },
} as const;

const BODY = {
  lying: { ...POSTURE_HINTS.supineFlat, "root.y": 0.55, "root.z": 0.17, "hip.flex": 20, "knee.flex": 80, "clavicle.prot": -12 },
  feetUp: { ...POSTURE_HINTS.supineFlat, "root.y": 0.55, "root.z": 0.17, "hip.flex": 5, "hip.abd": 0, "hip.rot": 0, "knee.flex": 4, "ankle.dorsi": -20, "clavicle.prot": -12 },
  decline: { ...POSTURE_HINTS.supineFlat, "root.y": 0.76, "root.z": 0.22, "root.pitch": -98, "hip.flex": 46, "knee.flex": 95, "clavicle.prot": -12 },
};

const ARMS = {
  overhand: {
    start: { "shoulder.elev": 70, "shoulder.plane": 0, "shoulder.twist": 40, "elbow.flex": 95, "forearm.pron": 80 },
    end: { "shoulder.elev": 85, "shoulder.plane": 85, "shoulder.twist": 10, "elbow.flex": 6, "forearm.pron": 80 },
    elev: undefined,
  },
  neutral: {
    start: { "shoulder.elev": 52, "shoulder.plane": 0, "shoulder.twist": 0, "elbow.flex": 100, "forearm.pron": 5 },
    end: { "shoulder.elev": 85, "shoulder.plane": 88, "shoulder.twist": 0, "elbow.flex": 6, "forearm.pron": 5 },
    // "Aligning your elbows directly under (rather than being in front of or behind when viewed from the side) the handles will naturally promote the appropriate degree of elbow tuck."
    elev: [45, 60] as [number, number],
  },
};

/**
 * The lying chest presses: supine on the bench, the lower-to-middle chest under the handles, forearms plumb under them
 * from the stretch to lockout. Flat with the feet on the floor or the legs held straight, or declined with the shins
 * hooked under the rollers.
 */
export function lyingChestPress(config: {
  id: string;
  catalogId: string;
  name: string;
  defaultLoadKg: number;
  loadUnit: "total" | "perSide";
  machine: keyof typeof MACHINES;
  grip: "overhand" | "neutral";
  arms: "both" | "right";
  posture: "lying" | "feetUp" | "decline";
  at?: number;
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
    // "Some people like to grasp the non-working side's handle without moving it during the set."
    idle: "handle",
    load,
    posture: config.posture,
    stance: { x: 0.27, heelZ: 0.62 },
    forearm: "plumb",
    hints: { body: { ...BODY[config.posture], ...idle }, start: side(arms.start), end: side(arms.end) },
    // "At the end range, you can lightly tap the machine's arms against the stoppers under them."
    startPress: [0, 2],
    ...(arms.elev ? { startElev: arms.elev } : {}),
    // No plane window: on the pad the elbows can't drop behind the trunk, and with the forearms plumb under handles
    // at the lower chest the stops leave the upper arms 10–15° ahead of its sides.
    handleBand: {
      lo: 0.04,
      hi: 0.17,
      label: "Lower-to-middle chest under the handles",
      cue:
        config.posture === "decline"
          ? "Lie down with your back and head on the pad. Ideally align your lower chest with the handles if you can do so."
          : "Position yourself so that your lower-to-middle chest is aligned with the handles.",
      // The arms press plumb in the room, so on the declined bench the handles stand over the chest, not square to it.
      ...(config.posture === "decline" ? { along: [0, 1, 0] as [number, number, number] } : {}),
    },
    cues: {
      press: config.pressCue,
      lower: config.lowerCue,
      wrists: config.wristCue,
      blades: config.bladesCue,
      forearm: config.forearmCue,
      ...(config.posture === "lying" ? { feet: "Your feet should be flat on the ground in a stable position, stacked under your bent knees." } : {}),
      neck: "Lie down with your back, buttocks, and head on the pad.",
      grip: config.gripCue,
    },
    ...(config.posture === "feetUp"
      ? {
          extraChecks: () =>
            (["L", "R"] as const).map((s) =>
              checkJointWithinAt(
                `legs-straight-${s}`,
                `${s === "L" ? "Left" : "Right"} knee straight`,
                "One at a time, lift your feet off the ground and straighten your knees with your legs close together.",
                `knee_${s}.flex`,
                "peak",
                0,
                10,
              ),
            ),
        }
      : {}),
    cameraHint: { view: "Angle", azimuthDeg: -40, elevationDeg: 35 },
  });
}
