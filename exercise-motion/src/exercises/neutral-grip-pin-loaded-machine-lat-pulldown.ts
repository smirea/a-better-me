import { leverPulldownMachine } from "../machines";
import { LEANING_NEUTRAL, leverPulldown } from "./_g16-lever-pulldown";

export const spec = leverPulldown({
  id: "neutral-grip-pin-loaded-machine-lat-pulldown",
  catalogId: "2ae5c6f170d8805da4e1d8dc785bc9ea",
  name: "Neutral Grip Pin-Loaded Machine Lat Pulldown",
  defaultLoadKg: 55,
  machine: leverPulldownMachine,
  load: { stackShare: 0.5, unit: "total" },
  handle: "neutral",
  style: "neutral",
  kind: "lean",
  thighPadOffset: 0.012,
  seatOffset: 0,
  hints: LEANING_NEUTRAL,
  cues: {
    setup: "After selecting your weight using the machine’s loading pin, adjust the seat or thigh pad height to a level that allows you to position your thighs snugly against the thigh pad while sitting with your feet flat on the floor.",
    armsUp: "You should finish with your arms positioned fully overhead with straight elbows.",
    pull: "Drive your elbows down toward your sides while progressively bending them to pull the handles downward.",
    bottom:
      "Pull through your full range of motion until you can no longer drive your elbows closer to your torso, which often results in the handles finishing below the height of your ears and slightly above the tops of your shoulders.",
    torso: "Maintain the same slight backward lean of your torso that you adopted while setting up, rather than progressively leaning further backward.",
    lower: "There is no need to perform this step extremely slowly, but you should avoid letting the machine’s resistance swing your arms up in an uncontrolled fashion.",
    tucked:
      "With a machine that has handles that remain closer together throughout the rep, it is typically most comfortable to keep your elbows tucked closer to shoulder width apart rather than meaningfully flaring them outward.",
  },
});
