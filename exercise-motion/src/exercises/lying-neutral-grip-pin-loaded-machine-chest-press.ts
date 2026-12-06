import { LYING_PRESS_LIFT, lyingChestPressNeutralMachine } from "../machines";
import { LYING, LYING_LOCKOUT, LYING_STRETCH } from "./lying-pin-loaded-machine-chest-press";
import { leverChestPress } from "./_lever-chest-press";

export const spec = leverChestPress({
  id: "lying-neutral-grip-pin-loaded-machine-chest-press",
  catalogId: "39d5c6f170d880e2bb3ccc67aa1c3276",
  name: "Lying Neutral Grip Pin-Loaded Machine Chest Press",
  defaultLoadKg: 55,
  machine: lyingChestPressNeutralMachine,
  sign: -1,
  posture: "lying",
  // Thumbs lead toward the head, which the world-fixed neutral style (thumbs forward) would flip.
  load: { lift: LYING_PRESS_LIFT },
  forearm: "plumb",
  hints: { body: LYING, start: { ...LYING_STRETCH, "shoulder.plane": -15, "shoulder.twist": 0, "forearm.pron": 0 }, end: { ...LYING_LOCKOUT, "shoulder.plane": 10, "shoulder.twist": -5, "forearm.pron": 0 } },
  stance: { x: 0.27, heelZ: 0.62 },
  pressCue: "Press the handles up until you have straightened your elbows, keeping your forearms vertical.",
  lowerCue: "Lower the handles in a controlled manner until they are back at your lower chest.",
});
