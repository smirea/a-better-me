import { LYING_PRESS_LIFT, pinLoadedInclineBenchPressNeutralMachine } from "../machines";
import { POSTURE_HINTS } from "../postures";
import { leverChestPress } from "./_lever-chest-press";
const RECLINED = { ...POSTURE_HINTS.seated, "root.y": 0.54, "root.z": 0.08, "root.pitch": -50, "hip.flex": 42, "knee.flex": 80, "clavicle.prot": -12 };

export const spec = leverChestPress({
  id: "reclined-neutral-grip-pin-loaded-machine-incline-press",
  catalogId: "39d5c6f170d880458627c817d5bf4206",
  name: "Reclined Neutral Grip Pin-Loaded Machine Incline Press",
  defaultLoadKg: 45,
  machine: pinLoadedInclineBenchPressNeutralMachine,
  sign: -1,
  posture: "reclined",
  // Thumbs lead toward the head, which the world-fixed neutral style (thumbs forward) would flip.
  load: { lift: LYING_PRESS_LIFT },
  forearm: "plumb",
  hints: { body: RECLINED, start: { "shoulder.elev": 60, "shoulder.plane": -15, "shoulder.twist": 0, "elbow.flex": 105, "forearm.pron": 0 }, end: { "shoulder.elev": 120, "shoulder.plane": 15, "shoulder.twist": -5, "elbow.flex": 8, "forearm.pron": 0 } },
  stance: { x: 0.2, heelZ: 0.5 },
  pressCue: "Press the handles straight up until you have straightened your elbows, keeping your forearms vertical.",
  lowerCue: "Lower the handles in a controlled manner until they are back at your chest.",
});
