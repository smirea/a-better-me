import { LYING_PRESS_LIFT, lyingChestPressMachine } from "../machines";
import { POSTURE_HINTS } from "../postures";
import { leverChestPress } from "./_lever-chest-press";

export const LYING = { ...POSTURE_HINTS.supineFlat, "root.y": 0.55, "root.z": 0.17, "hip.flex": 20, "knee.flex": 80, "clavicle.prot": -12 };
export const LYING_STRETCH = { "shoulder.elev": 60, "shoulder.plane": 0, "shoulder.twist": 40, "elbow.flex": 95, "forearm.pron": 80 };
export const LYING_LOCKOUT = { "shoulder.elev": 80, "shoulder.plane": 30, "shoulder.twist": -10, "elbow.flex": 8, "forearm.pron": 80 };

export const spec = leverChestPress({
  id: "lying-pin-loaded-machine-chest-press",
  catalogId: "2695c6f170d8800798edcc4962b408a1",
  name: "Lying Pin-Loaded Machine Chest Press",
  defaultLoadKg: 60,
  machine: lyingChestPressMachine,
  sign: -1,
  posture: "lying",
  style: "overhand",
  load: { lift: LYING_PRESS_LIFT },
  forearm: "plumb",
  hints: { body: LYING, start: LYING_STRETCH, end: LYING_LOCKOUT },
  stance: { x: 0.27, heelZ: 0.62 },
  pressCue: "Press the handles up until you have straightened your elbows, keeping your forearms vertical.",
  lowerCue: "Lower the handles in a controlled manner until they are back at your lower chest.",
});
