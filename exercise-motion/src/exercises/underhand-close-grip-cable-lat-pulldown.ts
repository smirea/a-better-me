import { cablePulldown, SHARED_CUES, UNDERHAND_HINTS } from "./_g16-cable-pulldown";

export const spec = cablePulldown({
  id: "underhand-close-grip-cable-lat-pulldown",
  catalogId: "1a15c6f170d880498730f15feec5e557",
  name: "Underhand Close Grip Cable Lat Pulldown",
  loadKg: 55,
  // "Clearly closer than" the standard underhand pulldown's hands at ±0.22: the hands' inner edges about a fist apart.
  hold: { kind: "lat-bar", grip: 0.13, style: "underhand" },
  finish: "chest",
  thighPadOffset: 0.005,
  hints: UNDERHAND_HINTS,
  elbowsBehind: [0, 0.06],
  armsPastRibs: true,
  softBlades: true,
  bendProgress: 0.15,
  cues: {
    ...SHARED_CUES,
    torso: "In the seated position, slightly lean your torso backward at your hips. Maintain this slight backward lean throughout your set.",
    armsUp:
      "From this position, your elbows should be straight, with your arms overhead and slightly forward (rather than completely vertical), and you should feel tension from the cable station holding your arms in this position.",
    finish: "Pull the bar down toward your upper chest by driving your elbows down toward your sides as you progressively bend them.",
    elbows:
      "During the second half of this pull, drive your elbows simultaneously backward and downward until they are in line with your torso or slightly behind it.",
    elbowPoint:
      "After the initial half of the pull, when your upper arms are approximately parallel with the ground, the bony prominence on the back of each elbow should be pointing predominantly forward as your upper arms are situated in front of your body, rather than having your elbows and upper arms predominantly flared out to your sides.",
  },
});
