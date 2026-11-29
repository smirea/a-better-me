import { standingCurl } from "./_standing-curl";

export const spec = standingCurl({
  id: "standing-dumbbell-biceps-curl",
  catalogId: "1a15c6f170d880f1ba5ef781b583618a",
  name: "Standing Dumbbell Biceps Curl",
  loadKg: 10,
  pronation: [-85, -60],
  handle: [0, 30],
  stanceX: 0.17,
  gripLabel: "Underhand grip throughout",
  armOut: 16,
  fullFlexDeg: 130,
  cues: {
    stance:
      "Pick up a pair of dumbbells and stand upright with approximately a shoulder width stance while holding the dumbbells at your sides with extended elbows.",
    grip: "Direct your palms so that they are facing forward. Maintain this underhand grip on the dumbbells throughout the set.",
    upperArms:
      "Curl both dumbbells upward by bending at your elbows while keeping your upper arms fixed at your sides (rather than allowing your upper arms to swing forward).",
    full: "After your elbows have fully flexed, reverse the motion by lowering the dumbbells in a controlled manner",
    extended: "lowering the dumbbells in a controlled manner until your elbows have returned to an extended position.",
    sides: "During the lowering phase, continue to keep your upper arms positioned by your sides.",
  },
});
