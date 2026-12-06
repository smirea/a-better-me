import { reclinedInclinePress } from "./_g17-reclined-incline-press";

export const spec = reclinedInclinePress({
  id: "single-arm-plate-loaded-machine-incline-bench-press",
  catalogId: "39b5c6f170d880c2a771ea514f221f2c",
  name: "Single Arm Plate-Loaded Machine Incline Bench Press",
  defaultLoadKg: 25,
  loadUnit: "total",
  machine: "plate",
  grip: "overhand",
  arms: "right",
  band: "middleToUpper",
  handleCue: "Adjust the machine’s seat to a height that situates the handles level with your middle-to-upper chest once you are seated.",
  pressCue: "While keeping your forearm aligned with the angle at which you are pressing, press the handle upward until you have straightened your elbow.",
  lowerCue: "Reverse the movement by lowering the handle in a controlled manner toward the starting position.",
  forearmCue: "Let your elbow naturally flare out away from your side to the degree that keeps your elbows vertically stacked under your wrist and the handle.",
  wristCue: "Hold the handle on top of the base of your palm (AKA the heel of your hand) with a mostly straight wrist that allows for a comfortable and stable grip throughout your set.",
  bladesCue: "Throughout your set, continue keeping your shoulder blades pulled back together, buttocks on the seat, back against the back pad, and feet planted on the ground.",
  gripCue: { lo: 1.1, hi: 1.5, cue: "Grasping the handle where it would result in a moderately outside shoulder-width grip if you used both handles works well for many lifters." },
});
