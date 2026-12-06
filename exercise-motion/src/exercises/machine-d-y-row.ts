import { leverRowDyMachine } from "../machines";
import { seatedLeverRow } from "./_lever-rows";

export const spec = seatedLeverRow({
  id: "machine-d-y-row",
  catalogId: "33c5c6f170d8800c96aff8711b3ab9a8",
  name: "Machine D.Y. Row",
  defaultLoadKg: 30,
  loadUnit: "perSide",
  machine: leverRowDyMachine,
  handle: "handle",
  load: "plates",
  seatZ: -0.27,
  start: {
    "clavicle.prot": 20,
    "shoulder.elev": 85,
    "shoulder.plane": 90,
    "shoulder.twist": -5,
    "elbow.flex": 5,
    "forearm.pron": -55,
  },
  end: { "clavicle.prot": -18, "shoulder.elev": 30, "shoulder.plane": -80, "shoulder.twist": 0, "elbow.flex": 95 },
  startElev: [75, 95],
  checks: [],
  cue: {
    chest: "Keep your chest in contact with the chest pad throughout the set.",
    reach: "Reach fully forward and firmly grasp the handles with straight elbows and your palms angled upward.",
    apart: "If your machine has an adjustable chest pad, set it to a position that lets you grasp the handles with straight elbows only when your shoulders are fully rounded forward.",
    together: "Pull the handles back toward the sides of your torso by driving your elbows backward while simultaneously pulling your shoulder blades together.",
    finish: "Pull through your full range of motion, which will typically result in your elbows being slightly behind your torso at the end of the lifting phase.",
    back: "While you do not have to perform this step extremely slowly, you should avoid letting the weight abruptly yank your arms forward in an uncontrolled fashion.",
  },
});
