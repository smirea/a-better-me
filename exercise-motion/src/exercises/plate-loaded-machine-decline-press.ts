import { plateLoadedSeatedDeclinePressMachine } from "../machines";
import { leverChestPress } from "./_lever-chest-press";
import { SEATED, STRETCH, LOCKOUT } from "./pin-loaded-machine-decline-press";

export const spec = leverChestPress({
  id: "plate-loaded-machine-decline-press",
  catalogId: "2a25c6f170d88035b867d3bd6d5e1ecc",
  name: "Plate-Loaded Machine Decline Press",
  defaultLoadKg: 70,
  machine: plateLoadedSeatedDeclinePressMachine,
  sign: -1,
  posture: "seated",
  style: "overhand",
  load: { plates: true },
  forearm: "level",
  hints: { body: SEATED, start: STRETCH, end: LOCKOUT },
  seatOffset: 0.04,
  stance: { x: 0.17, heelZ: 0.5 },
  pressCue: "Press the handles forward and down until you have straightened your elbows, keeping your elbows level with your wrists.",
  lowerCue: "Let the handles come back toward your lower chest in a controlled manner.",
});
