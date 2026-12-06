import { lyingChestPress } from "./_g17-lying-chest-press";

export const spec = lyingChestPress({
  id: "lying-feet-up-plate-loaded-machine-chest-press",
  catalogId: "2ab5c6f170d880b9b0f7e988c9ad46c5",
  name: "Lying Feet-Up Plate-Loaded Machine Chest Press",
  defaultLoadKg: 25,
  loadUnit: "perSide",
  machine: "plate",
  grip: "overhand",
  arms: "both",
  posture: "feetUp",
  pressCue: "Press the handles upward until you have straightened your elbows.",
  lowerCue: "Reverse the movement by lowering the handles in a controlled manner toward the starting position.",
  forearmCue: "While motion simultaneously occurs at your shoulders and elbows, your elbows should remain stacked under your wrists and the handles when viewed from the side.",
  wristCue: "Hold the handles on top of the bases of your palms (AKA heels of your hands) with mostly straight wrists that allow for a comfortable and stable grip that you will maintain throughout your set.",
  bladesCue: "Throughout your set, continue keeping your shoulder blades pulled back together, back and buttocks snugly against the pad, and feet off the ground.",
  gripCue: { lo: 1.15, hi: 1.5, cue: "Placing your hands moderately outside shoulder width can work well for many people." },
});
