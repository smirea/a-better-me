import { seatedChestPress } from "./_g17-seated-chest-press";

export const spec = seatedChestPress({
  id: "seated-plate-loaded-machine-chest-press",
  catalogId: "1a05c6f170d8803da198c200611265c3",
  name: "Seated Plate-Loaded Machine Chest Press",
  defaultLoadKg: 30,
  loadUnit: "perSide",
  grip: "overhand",
  arms: "both",
  handleCue: "Adjust the machine’s seat to a height that situates the handles level with the lower half of your chest once you are seated.",
  pressCue: "Press the handles forward until you have straightened your elbows.",
  gripCue: { lo: 1.1, hi: 1.4, cue: "Placing your hands moderately outside shoulder width can work well for many people, but you can try out different grip widths to determine where you personally feel best." },
  lowerCue: "Reverse the movement by allowing the handles to move backward in a controlled manner toward the starting position.",
});
