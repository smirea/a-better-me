import { lyingDeclinePressMachine } from "../machines";
import { LYING, LYING_LOCKOUT, LYING_STRETCH } from "./lying-pin-loaded-machine-chest-press";
import { leverChestPress } from "./_lever-chest-press";

export const spec = leverChestPress({
  id: "lying-machine-decline-press",
  catalogId: "2a45c6f170d880959fb9f6d6dde7671b",
  name: "Lying Machine Decline Press",
  defaultLoadKg: 60,
  machine: lyingDeclinePressMachine,
  sign: -1,
  posture: "decline",
  style: "overhand",
  load: { plates: true },
  forearm: "plumb",
  hints: { body: { ...LYING, "root.y": 0.76, "root.z": 0.22, "root.pitch": -98, "hip.flex": 46, "knee.flex": 95 }, start: LYING_STRETCH, end: LYING_LOCKOUT },
  pressCue: "Press the handles up until you have straightened your elbows.",
  lowerCue: "Lower the handles in a controlled manner until they are back at your lower chest.",
});
