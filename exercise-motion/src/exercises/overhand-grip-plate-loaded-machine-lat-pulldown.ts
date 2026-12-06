import { plateLoadedLeverPulldownMachine } from "../machines";
import { LEANING_OVERHAND, leverPulldown } from "./_g16-lever-pulldown";

export const spec = leverPulldown({
  id: "overhand-grip-plate-loaded-machine-lat-pulldown",
  catalogId: "1a15c6f170d88014a0ccdeb82dfbc1f4",
  name: "Overhand Grip Plate-Loaded Machine Lat Pulldown",
  defaultLoadKg: 25,
  machine: plateLoadedLeverPulldownMachine,
  load: { plates: true },
  handle: "overhand",
  style: "overhand",
  kind: "lean",
  thighPadOffset: 0.012,
  seatOffset: 0,
  hints: LEANING_OVERHAND,
  cues: {
    setup: "Adjust the seat or thigh pad height to a level that allows you to position your thighs snugly against the thigh pad while sitting with your feet flat on the floor.",
    armsUp: "Finish with your arms overhead and your elbows fully straightened.",
    pull: "Drive your elbows down toward the sides of your torso while progressively bending them to pull the handles downward.",
    bottom:
      "Pull through your available range of motion until you can no longer drive your elbows closer toward your torso, which often results in the handles finishing below the height of your ears and a little higher than the top of your shoulders.",
    torso: "Maintain the same slight backward lean of your torso that you adopted while setting up, rather than progressively leaning further backward.",
    scapulae: "Simultaneously pull your shoulder blades down away from your ears.",
    flare: "Allow your elbows to naturally flare out from the midline of your body, in a manner that feels comfortable to you, during the initial portion of the pull.",
    lower: "There is no need to perform this step extremely slowly, but you should avoid letting the machine’s resistance yank your arms up in an uncontrolled fashion.",
  },
});
