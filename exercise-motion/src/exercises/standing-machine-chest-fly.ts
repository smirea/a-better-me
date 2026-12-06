import { STANDING_FLY_LIFT, standingPecFlyMachine } from "../machines";
import { POSTURE_HINTS } from "../postures";
import { machineFly } from "./_machine-fly";

export const spec = machineFly({
  id: "standing-machine-chest-fly",
  catalogId: "33e5c6f170d880e0922cc677a863e2a4",
  name: "Standing Machine Chest Fly",
  defaultLoadKg: 40,
  machine: standingPecFlyMachine,
  posture: "standing",
  // The handles run fore and aft, so the thumb leads forward as in a neutral grip; their palm-down normal makes it overhand.
  style: "neutral",
  load: { lift: STANDING_FLY_LIFT },
  hints: {
    body: { ...POSTURE_HINTS.standing, "root.y": 1.03, "root.z": -0.1, "root.pitch": 15, "hip.flex": 15, "knee.flex": 10, "ankle.dorsi": 6 },
    start: { "shoulder.elev": 90, "shoulder.plane": 20, "shoulder.twist": 0, "elbow.flex": 12, "forearm.pron": 80 },
    end: { "shoulder.elev": 25, "shoulder.plane": 70, "shoulder.twist": 0, "elbow.flex": 12, "forearm.pron": 80 },
  },
  stance: { x: 0.14, heelZ: -0.1 },
  closeCue: "Sweep the handles down and together in front of your hips, keeping a slight bend in your elbows.",
  openCue: "Let the handles rise back out to your sides in a controlled manner.",
});
