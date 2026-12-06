import { standingChestPressNeutralMachine } from "../machines";
import { POSTURE_HINTS } from "../postures";
import { leverChestPress } from "./_lever-chest-press";
const STANDING = { ...POSTURE_HINTS.standing, "root.y": 1.04, "root.z": 0.13, "clavicle.prot": -12 };

export const spec = leverChestPress({
  id: "standing-neutral-grip-plate-loaded-machine-chest-press",
  catalogId: "3a15c6f170d8808e95b2d089c18b2823",
  name: "Standing Neutral Grip Plate-Loaded Machine Chest Press",
  defaultLoadKg: 50,
  machine: standingChestPressNeutralMachine,
  sign: 1,
  posture: "standing",
  style: "neutral",
  load: { plates: true },
  forearm: "level",
  hints: { body: STANDING, start: { "shoulder.elev": 60, "shoulder.plane": -20, "shoulder.twist": 20, "elbow.flex": 105, "forearm.pron": 5 }, end: { "shoulder.elev": 78, "shoulder.plane": 70, "shoulder.twist": 0, "elbow.flex": 8, "forearm.pron": 5 } },
  stance: { x: 0.14, heelZ: -0.04 },
  pressCue: "Press the handles forward until you have straightened your elbows, keeping your back against the pad.",
  lowerCue: "Let the handles come back toward your chest in a controlled manner.",
});
