import { cablePulldown, NEUTRAL_HINTS, SHARED_CUES } from "./_g16-cable-pulldown";

export const spec = cablePulldown({
  id: "neutral-shoulder-width-grip-cable-lat-pulldown",
  catalogId: "1ca5c6f170d88029b5f6c3464d50ea03",
  name: "Neutral Shoulder Width Grip Cable Lat Pulldown",
  loadKg: 55,
  // The parallel-grip bar's shoulder-width pair, 0.42 m apart, palms facing each other.
  hold: { kind: "parallel-bar", pair: "mid" },
  finish: "chest",
  thighPadOffset: 0.005,
  hints: NEUTRAL_HINTS,
  elbowsBehind: [0, 0.06],
  armsPastRibs: true,
  forearmsStacked: [-0.03, 0.05],
  bendProgress: 0.15,
  cues: {
    ...SHARED_CUES,
    torso: "Maintain the slight backward lean of your torso you adopted while setting up, rather than leaning further backward.",
    armsUp:
      "From this position, your elbows should be straight, with your arms overhead and slightly forward (rather than completely vertical), and you should feel tension from the cable station holding your arms in this position.",
    finish: "Pull the handles down toward your upper chest by driving your elbows down toward your sides as you progressively bend them.",
    elbows: "Pull through your full range of motion, which should result in your elbows finishing in line with your torso or slightly behind it at the bottom.",
    elbowsOverWrists: "Predominantly keep your elbows aligned with your wrists, rather than meaningfully flaring them out away from your sides.",
  },
});
