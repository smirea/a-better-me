import { plateLoadedFrontPulldownMachine } from "../machines";
import { leverPulldown } from "./_g16-lever-pulldown";

const UP = {
  "root.pitch": 2,
  "hip.flex": 88,
  "hip.abd": 6,
  "knee.flex": 80,
  "lumbar.flex": 2,
  "thoracic.flex": 2,
  "clavicle.prot": 0,
  "shoulder_R.elev": 160,
  "shoulder_R.plane": 80,
  "shoulder_R.twist": 0,
  "elbow_R.flex": 6,
  "forearm_R.pron": -70,
  "shoulder_L.elev": 20,
  "shoulder_L.plane": 40,
  "shoulder_L.twist": 0,
  "elbow_L.flex": 95,
  "forearm_L.pron": 0,
};

export const spec = leverPulldown({
  id: "single-arm-front-lat-pulldown",
  catalogId: "3895c6f170d880ae9888d61b42758fe5",
  name: "Single Arm Front Lat Pulldown",
  defaultLoadKg: 20,
  machine: plateLoadedFrontPulldownMachine,
  load: { plates: true },
  handle: "handle",
  style: "underhand",
  kind: "chest",
  arms: "right",
  thighPadOffset: 0,
  seatOffset: 0,
  hints: {
    up: UP,
    down: { ...UP, "clavicle_R.elev": 0, "clavicle_R.prot": -10, "shoulder_R.elev": 35, "shoulder_R.plane": 20, "elbow_R.flex": 115, "forearm_R.pron": -80 },
  },
  cues: {
    setup: "After loading your desired weight onto the machine, adjust the seat or thigh pad height to a level that allows you to position your thighs snugly against the thigh pad while sitting with your feet flat on the floor.",
    armsUp: "Finish with your arm overhead and your elbow fully straightened.",
    pull: "Drive your elbow down toward your side while progressively bending it to pull the handle downward.",
    bottom: "Pull through your available range of motion, which will typically leave your elbow level with or slightly behind your torso at the end of the pull.",
    torso: "Keep your torso in the same position throughout your set rather than progressively leaning backward during the pull.",
    scapulae: "Simultaneosuly pull your shoulder blade down away from your ear.",
    lower: "There is no need to perform this step extremely slowly, but you should avoid letting the machine’s resistance yank your arm up in an uncontrolled fashion.",
    square: "Keep your torso in the same position throughout your set rather than progressively leaning backward during the pull.",
  },
});
