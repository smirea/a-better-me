import { lyingChestPress } from "./_g17-lying-chest-press";

export const spec = lyingChestPress({
  id: "lying-single-arm-plate-loaded-machine-chest-press",
  catalogId: "3895c6f170d88001a6a1eaf6fcd1d32e",
  name: "Lying Single Arm Plate-Loaded Machine Chest Press",
  defaultLoadKg: 30,
  loadUnit: "total",
  machine: "plate",
  grip: "overhand",
  arms: "right",
  posture: "lying",
  pressCue: "Press the handle upward until you have straightened your elbow.",
  lowerCue: "Reverse the movement by lowering the handle in a controlled manner toward the starting position.",
  forearmCue: "While motion simultaneously occurs at your shoulder and elbow, your elbow should remain stacked under your wrist and the handle when viewed from the side.",
  wristCue: "Hold the handle on top of the base of your palm (AKA the heel of your hand) with a mostly straight wrist that allows for a comfortable and stable grip throughout your set.",
  bladesCue: "Throughout your set, continue keeping your shoulder blades pulled back together, back and buttocks snugly against the pad, and feet planted on the ground.",
  gripCue: { lo: 1.15, hi: 1.5, cue: "Grasping the handle where it would result in a moderately outside shoulder-width grip if you used both handles works well for many lifters." },
});
