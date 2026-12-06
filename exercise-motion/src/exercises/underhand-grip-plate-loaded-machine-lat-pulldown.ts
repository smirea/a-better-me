import { plateLoadedLeverPulldownMachine } from "../machines";
import { LEANING_UNDERHAND, leverPulldown } from "./_g16-lever-pulldown";

export const spec = leverPulldown({
  id: "underhand-grip-plate-loaded-machine-lat-pulldown",
  catalogId: "1d65c6f170d8806da486d7f5528de15f",
  name: "Underhand Grip Plate-Loaded Machine Lat Pulldown",
  defaultLoadKg: 25,
  machine: plateLoadedLeverPulldownMachine,
  load: { plates: true },
  // The catalog lists the chest-supported front pulldown first, but its photos show this machine, palms back on the
  // inner ends of the bars at about shoulder width.
  handle: "underhand",
  style: "underhand",
  kind: "lean",
  thighPadOffset: 0.012,
  seatOffset: 0,
  hints: LEANING_UNDERHAND,
  elbowsBehind: [0, 0.08],
  cues: {
    setup: "After loading your desired weight onto the machine, adjust the seat or thigh pad height to a level that allows you to position your thighs snugly against the thigh pad while sitting with your feet flat on the floor.",
    armsUp: "Finish with your arms overhead and your elbows fully straightened.",
    pull: "During the initial portion of the pull, you will drive your elbows downward, but you will drive your elbows simultaneously backward and downward during the second half of the pull.",
    bottom: "Pull through your available range of motion, which will typically leave your elbows level with or slightly behind your torso at the end of the pull.",
    torso: "Keep your torso in the same position throughout your set rather than progressively leaning backward during the pull.",
    scapulae: "Simultaneously pull your shoulder blades down away from your ears.",
    lower: "There is no need to perform this step extremely slowly, but you should avoid letting the machine’s resistance yank your arms up in an uncontrolled fashion.",
  },
});
