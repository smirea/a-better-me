import { machineSpec, PIN_ROW_LIFT, pinRowHighMachine } from "../machines";
import { seatedLeverRow } from "./_lever-rows";

const spec_ = machineSpec("pin-row-high");
const pivot = spec_.anchors.pivots!.lever_L.origin;
const handle = spec_.anchors.handles!.handle_L.pos;
/** Each arm lifts its own stack `PIN_ROW_LIFT` metres per radian, so a hand at the handle's radius carries that ratio of it. */
const SHARE = PIN_ROW_LIFT["pin-row-high"] / Math.hypot(handle[1] - pivot[1], handle[2] - pivot[2]);

export const spec = seatedLeverRow({
  id: "pin-loaded-machine-high-row",
  catalogId: "30f5c6f170d88010a9c0dc8c3f5f33c4",
  name: "Pin-Loaded Machine High Row",
  defaultLoadKg: 35,
  loadUnit: "perSide",
  machine: pinRowHighMachine,
  handle: "handle",
  load: SHARE,
  // The levers draw the handles down by turning negatively about +X, so they fall back by turning positively.
  falls: 1,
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
    chest: "Keep your torso upright against the chest pad throughout your set rather than leaning backward during the row.",
    reach: "Finish with your elbows fully straightened.",
    apart: "Let your shoulder blades move fully forward as they elevate with your arms.",
    together: "As a cue for training your upper back muscles, you can think about squeezing your shoulder blades together at the end of the pull as if you were trying to pinch a pencil between them.",
    finish: "Pull through your full range of motion, which will typically result in your elbows finishing slightly behind your torso.",
    back: "There is no need to perform this step extremely slowly, but you should avoid letting the machine’s resistance yank your arms up in an uncontrolled fashion.",
  },
});
