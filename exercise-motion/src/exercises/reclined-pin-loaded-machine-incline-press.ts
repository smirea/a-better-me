import { LYING_PRESS_LIFT, pinLoadedInclineBenchPressMachine } from "../machines";
import { POSTURE_HINTS } from "../postures";
import { leverChestPress } from "./_lever-chest-press";
const RECLINED = { ...POSTURE_HINTS.seated, "root.y": 0.54, "root.z": 0.08, "root.pitch": -50, "hip.flex": 42, "knee.flex": 80, "clavicle.prot": -12 };

export const spec = leverChestPress({
  id: "reclined-pin-loaded-machine-incline-press",
  catalogId: "26a5c6f170d880eb8aeccd0491568960",
  name: "Reclined Pin-Loaded Machine Incline Press",
  defaultLoadKg: 50,
  machine: pinLoadedInclineBenchPressMachine,
  sign: -1,
  posture: "reclined",
  style: "overhand",
  load: { lift: LYING_PRESS_LIFT },
  forearm: "plumb",
  hints: { body: RECLINED, start: { "shoulder.elev": 80, "shoulder.plane": 10, "shoulder.twist": 40, "elbow.flex": 100, "forearm.pron": 80 }, end: { "shoulder.elev": 125, "shoulder.plane": 35, "shoulder.twist": 0, "elbow.flex": 8, "forearm.pron": 80 } },
  stance: { x: 0.2, heelZ: 0.5 },
  pressCue: "Press the handles straight up until you have straightened your elbows, keeping your forearms vertical.",
  lowerCue: "Lower the handles in a controlled manner until they are back at your chest.",
});
