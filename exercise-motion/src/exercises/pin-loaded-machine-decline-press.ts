import { DECLINE_PRESS_LIFT, seatedDeclinePressMachine } from "../machines";
import { POSTURE_HINTS } from "../postures";
import { leverChestPress } from "./_lever-chest-press";
export const SEATED = { ...POSTURE_HINTS.seated, "root.y": 0.46 + 0.04 + 0.085, "root.z": 0.09, "root.pitch": -6, "hip.flex": 84, "knee.flex": 80, "clavicle.prot": -12 };
export const STRETCH = { "shoulder.elev": 62, "shoulder.plane": -10, "shoulder.twist": 40, "elbow.flex": 100, "forearm.pron": 75 };
export const LOCKOUT = { "shoulder.elev": 58, "shoulder.plane": 75, "shoulder.twist": 20, "elbow.flex": 8, "forearm.pron": 75 };

export const spec = leverChestPress({
  id: "pin-loaded-machine-decline-press",
  catalogId: "2f25c6f170d880ef9e70c815672c40d5",
  name: "Pin-Loaded Machine Decline Press",
  defaultLoadKg: 70,
  machine: seatedDeclinePressMachine,
  sign: -1,
  posture: "seated",
  style: "overhand",
  load: { lift: DECLINE_PRESS_LIFT },
  forearm: "level",
  hints: { body: SEATED, start: STRETCH, end: LOCKOUT },
  seatOffset: 0.04,
  stance: { x: 0.17, heelZ: 0.5 },
  pressCue: "Press the handles forward and down until you have straightened your elbows, keeping your elbows level with your wrists.",
  lowerCue: "Let the handles come back toward your lower chest in a controlled manner.",
});
