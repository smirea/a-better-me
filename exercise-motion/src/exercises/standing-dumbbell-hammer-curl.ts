import { standingCurl } from "./_standing-curl";

export const spec = standingCurl({
  id: "standing-dumbbell-hammer-curl",
  catalogId: "1a15c6f170d880868c06f216e31047c3",
  name: "Standing Dumbbell Hammer Curl",
  loadKg: 10,
  pronation: [-20, 20],
  handle: [65, 90],
  stanceX: 0.12,
  gripLabel: "Neutral grip throughout",
  armOut: 8,
  fullFlexDeg: 130,
  cues: {
    stance:
      "Pick up a pair of dumbbells and stand upright with approximately a hip-width stance while holding the dumbbells at your sides with extended elbows.",
    grip: "Direct your palms so that they are facing in toward your sides (i.e., in a neutral grip position). Maintain this neutral grip on the dumbbells throughout the set.",
    upperArms:
      "Curl both dumbbells upward by fully bending your elbows while keeping your upper arms fixed at your sides (rather than allowing your upper arms to swing forward).",
    full: "Curl both dumbbells upward by fully bending your elbows",
    extended: "lowering the dumbbells in a controlled manner until your elbows have returned to an extended position.",
    sides: "During the lowering phase, continue to keep your upper arms positioned by your sides.",
  },
});
