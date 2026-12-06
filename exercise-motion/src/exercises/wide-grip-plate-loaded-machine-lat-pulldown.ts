import { plateLoadedLeverPulldownMachine } from "../machines";
import { LEANING_WIDE, leverPulldown } from "./_g16-lever-pulldown";

export const spec = leverPulldown({
  id: "wide-grip-plate-loaded-machine-lat-pulldown",
  catalogId: "2ae5c6f170d8800eab34cca3ab2a2919",
  name: "Wide Grip Plate-Loaded Machine Lat Pulldown",
  defaultLoadKg: 22.5,
  machine: plateLoadedLeverPulldownMachine,
  load: { plates: true },
  handle: "wide",
  style: "overhand",
  kind: "lean",
  thighPadOffset: 0.012,
  seatOffset: 0,
  hints: LEANING_WIDE,
  cues: {
    setup: "After adding weight plates to the machine, adjust the seat or thigh pad height to a level that allows you to position your thighs snugly against the thigh pad while sitting with your feet flat on the floor.",
    armsUp: "You should finish with your arms positioned fully overhead with straight elbows.",
    pull: "Drive your elbows down toward the sides of your torso while progressively bending them to pull the handles downward.",
    bottom:
      "Pull through your available range of motion until you can no longer drive your elbows closer toward your torso, which often results in the handles finishing below the height of your ears and slightly above the tops of your shoulders.",
    torso: "Maintain the same slight backward lean of your torso that you adopted while setting up, rather than progressively leaning further backward.",
    lower: "There is no need to perform this step extremely slowly, but you should avoid letting the machine’s resistance swing your arms up in an uncontrolled fashion.",
    flare: "Allow your elbows to naturally flare outward from the midline of your body in a manner that feels comfortable to you during the initial portion of the pull.",
  },
});
