import { standingChestPressMachine } from "../machines";
import { POSTURE_HINTS } from "../postures";
import { leverChestPress } from "./_lever-chest-press";
const STANDING = { ...POSTURE_HINTS.standing, "root.y": 1.04, "root.z": 0.13, "clavicle.prot": -12 };

export const spec = leverChestPress({
  id: "standing-plate-loaded-machine-chest-press",
  catalogId: "29a5c6f170d88008b547f7c6d41acbbc",
  name: "Standing Plate-Loaded Machine Chest Press",
  defaultLoadKg: 50,
  machine: standingChestPressMachine,
  sign: 1,
  posture: "standing",
  style: "overhand",
  load: { plates: true },
  forearm: "level",
  hints: { body: STANDING, start: { "shoulder.elev": 72, "shoulder.plane": -10, "shoulder.twist": 40, "elbow.flex": 105, "forearm.pron": 80 }, end: { "shoulder.elev": 82, "shoulder.plane": 75, "shoulder.twist": 20, "elbow.flex": 8, "forearm.pron": 80 } },
  stance: { x: 0.14, heelZ: -0.04 },
  pressCue: "Press the handles forward until you have straightened your elbows, keeping your back against the pad.",
  lowerCue: "Let the handles come back toward your chest in a controlled manner.",
});
