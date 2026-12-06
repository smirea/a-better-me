import { plateLoadedLyingChestPressMachine } from "../machines";
import { LYING, LYING_LOCKOUT, LYING_STRETCH } from "./lying-pin-loaded-machine-chest-press";
import { leverChestPress } from "./_lever-chest-press";

export const spec = leverChestPress({
  id: "lying-plate-loaded-machine-chest-press",
  catalogId: "2695c6f170d880809556d02e4cf5e3da",
  name: "Lying Plate-Loaded Machine Chest Press",
  defaultLoadKg: 60,
  machine: plateLoadedLyingChestPressMachine,
  sign: -1,
  posture: "lying",
  style: "overhand",
  load: { plates: true },
  forearm: "plumb",
  hints: { body: LYING, start: LYING_STRETCH, end: LYING_LOCKOUT },
  stance: { x: 0.27, heelZ: 0.62 },
  pressCue: "Press the handles up until you have straightened your elbows, keeping your forearms vertical.",
  lowerCue: "Lower the handles in a controlled manner until they are back at your lower chest.",
});
