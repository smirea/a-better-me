import { cablePulldown, NEUTRAL_HINTS, SHARED_CUES } from "./_g16-cable-pulldown";

export const spec = cablePulldown({
  id: "neutral-close-grip-cable-lat-pulldown",
  catalogId: "1a15c6f170d8808bbb8ecd9aae199152",
  name: "Neutral Close Grip Cable Lat Pulldown",
  loadKg: 55,
  hold: { kind: "v-bar" },
  finish: "chest",
  thighPadOffset: 0.005,
  hints: NEUTRAL_HINTS,
  elbowsBehind: [0, 0.06],
  armsPastRibs: true,
  bendProgress: 0.15,
  // The elbows come down in front at shoulder width, pointing forward, not drawn in across the chest, and finish a
  // little out from the shoulders by the ribs.
  elbowLane: [-0.03, 0.07],
  elbowsTucked: [0.02, 0.07],
  cues: {
    ...SHARED_CUES,
    torso: "Maintain the slight backward lean of your torso you adopted while setting up, rather than leaning further backward.",
    finish: "Pull the bar down toward your upper chest by driving your elbows down toward your sides as you progressively bend them.",
    elbows:
      "During the second half of this pull, drive your elbows simultaneously backward and downward until they are in line with your torso or slightly behind it.",
    elbowPoint:
      "After the initial half of the pull, when your upper arms are approximately parallel with the ground, the bony prominence on the back of each elbow should be pointing predominantly forward as your upper arms are situated in front of your body, rather than having your elbows and upper arms predominantly flared out to your sides.",
  },
});
