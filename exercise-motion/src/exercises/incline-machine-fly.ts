import { inclineFlyMachine } from "../machines";
import { POSTURE_HINTS } from "../postures";
import { machineFly } from "./_machine-fly";

export const spec = machineFly({
  id: "incline-machine-fly",
  catalogId: "2f15c6f170d8804ca94be396d74adb8b",
  name: "Incline Machine Fly",
  defaultLoadKg: 30,
  machine: inclineFlyMachine,
  posture: "reclined",
  // The handles run along the backrest with the thumbs toward the head, which no world-fixed style expresses.
  load: { plates: true },
  hints: {
    body: { ...POSTURE_HINTS.seated, "root.y": 0.53, "root.z": 0.1, "root.pitch": -50, "hip.flex": 42, "knee.flex": 80, "clavicle.prot": -14 },
    start: { "shoulder.elev": 88, "shoulder.plane": -2, "shoulder.twist": -80, "elbow.flex": 15, "forearm.pron": 5 },
    end: { "shoulder.elev": 88, "shoulder.plane": 86, "shoulder.twist": -10, "elbow.flex": 15, "forearm.pron": 5 },
  },
  stance: { x: 0.2, heelZ: 0.5 },
  closeCue: "Bring the handles up and together over your chest, keeping a slight bend in your elbows.",
  openCue: "Let the handles open back out to your sides in a controlled manner.",
});
