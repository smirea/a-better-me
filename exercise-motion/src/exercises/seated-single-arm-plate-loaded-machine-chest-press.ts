import { seatedChestPress } from "./_g17-seated-chest-press";

export const spec = seatedChestPress({
  id: "seated-single-arm-plate-loaded-machine-chest-press",
  catalogId: "3895c6f170d8800fa56ccb8180ff6c5b",
  name: "Seated Single Arm Plate-Loaded Machine Chest Press",
  defaultLoadKg: 30,
  loadUnit: "total",
  grip: "overhand",
  arms: "right",
  handleCue: "Adjust the machine’s seat to a height that situates the handles level with the lower half of your chest once you are seated.",
  pressCue: "While keeping your forearm aligned with the angle at which you are pressing, drive the handle forward until your elbow is straight.",
  lowerCue: "Reverse the movement by allowing the handle to move backward in a controlled manner toward the starting position.",
  gripCue: { lo: 1.1, hi: 1.4, cue: "Grasping the handle where it would result in a moderately outside shoulder-width grip if you used both handles works well for many lifters, but you can try out different grip widths to determine where you personally feel best while being able to achieve the aforementioned stacking of your elbow and wrist." },
});
