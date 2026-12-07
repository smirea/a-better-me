import { frontPulldownMachine } from "../machines";
import { leverPulldown } from "./_g16-lever-pulldown";

const UP = {
  "root.pitch": 2,
  "hip.flex": 88,
  "hip.abd": 6,
  "knee.flex": 80,
  "lumbar.flex": 2,
  "thoracic.flex": 2,
  "clavicle.prot": 0,
  "shoulder.elev": 160,
  "shoulder.plane": 80,
  "shoulder.twist": 0,
  "elbow.flex": 6,
  "forearm.pron": -70,
};

export const spec = leverPulldown({
  id: "pin-loaded-machine-front-lat-pulldown",
  catalogId: "3375c6f170d880eaa42ced4d8bce4849",
  name: "Pin-Loaded Machine Front Lat Pulldown",
  defaultLoadKg: 25,
  machine: frontPulldownMachine,
  load: { stackShare: 1, unit: "perSide" },
  handle: "handle",
  style: "underhand",
  kind: "chest",
  thighPadOffset: 0,
  seatOffset: 0,
  hints: {
    up: UP,
    down: { ...UP, "clavicle.elev": 0, "clavicle.prot": -10, "shoulder.elev": 35, "shoulder.plane": 20, "elbow.flex": 115, "forearm.pron": -80 },
  },
  cues: {
    setup: "Adjust the thigh pad to a height that lets you position your thighs snugly against it while sitting with your feet flat on the floor.",
    armsUp: "Finish with your elbows fully straightened.",
    pull: "Pull your shoulder blades down away from your ears. Simultaneously drive your elbows down and back in an arcing manner to pull the handles toward you.",
    bottom: "Pull through your full range of motion, which will typically result in your elbows finishing slightly behind your torso.",
    torso: "Keep your torso upright against the chest pad throughout your set rather than leaning backward during the pull.",
    scapulae: "Pull your shoulder blades down away from your ears.",
    lower: "There is no need to perform this step extremely slowly, but you should avoid letting the machine’s resistance yank your arms up in an uncontrolled fashion.",
  },
});
