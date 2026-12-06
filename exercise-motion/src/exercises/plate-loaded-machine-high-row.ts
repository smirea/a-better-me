import { leverRowHighMachine } from "../machines";
import { seatedLeverRow } from "./_lever-rows";

export const spec = seatedLeverRow({
  id: "plate-loaded-machine-high-row",
  catalogId: "2e75c6f170d8804c8a2bdfec2fab3fc8",
  name: "Plate-Loaded Machine High Row",
  defaultLoadKg: 30,
  loadUnit: "perSide",
  machine: leverRowHighMachine,
  handle: "handle",
  load: "plates",
  seatZ: -0.27,
  thighPad: true,
  start: {
    "clavicle.elev": 20,
    "clavicle.prot": 15,
    "shoulder.elev": 145,
    "shoulder.plane": 60,
    "shoulder.twist": 10,
    "elbow.flex": 5,
    "forearm.pron": 40,
  },
  end: { "clavicle.elev": 0, "clavicle.prot": -15, "shoulder.elev": 35, "shoulder.plane": -65, "shoulder.twist": 20, "elbow.flex": 110 },
  startElev: [130, 160],
  checks: [],
  cue: {
    chest: "While holding the handles, sit down on the seat with the lower portion of your thighs snugly pressed against the thigh pad and your torso contacting the torso pad.",
    reach: "Finish with your elbows fully straightened and the handles fully returned to the starting position.",
    apart: "Let your shoulder blades move naturally forward as they elevate with your arms.",
    together: "Simultaneously pull your shoulder blades down and back together. At the end of the pull, you can think about squeezing them together as if you were trying to pinch a pencil between your shoulder blades.",
    finish: "Pull through your full range of motion, which will typically result in your elbows finishing slightly behind your torso.",
    back: "There is no need to perform this step extremely slowly, but you should avoid letting the machine’s resistance yank your arms up in an uncontrolled fashion.",
  },
});
