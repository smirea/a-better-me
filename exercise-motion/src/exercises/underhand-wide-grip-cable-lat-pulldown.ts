import { cablePulldown, SHARED_CUES, UNDERHAND_HINTS } from "./_g16-cable-pulldown";

export const spec = cablePulldown({
  id: "underhand-wide-grip-cable-lat-pulldown",
  catalogId: "1ca5c6f170d880de9d4efa853805659e",
  name: "Underhand Wide Grip Cable Lat Pulldown",
  loadKg: 50,
  // The standard underhand grip's ±0.22 moved out a hand's width, "your index finger on the bar just outside where you
  // would otherwise place your little finger".
  hold: { kind: "lat-bar", grip: 0.27, style: "underhand" },
  finish: "chest",
  armsPastRibs: true,
  softBlades: true,
  elbowLane: [0, 0.16],
  thighPadOffset: 0.005,
  hints: { up: { ...UNDERHAND_HINTS.up, "shoulder.plane": 50 }, down: { ...UNDERHAND_HINTS.down, "shoulder.plane": 0, "elbow.flex": 110 } },
  cues: {
    ...SHARED_CUES,
    torso: "Maintain the slight backward lean of your torso you adopted while setting up, rather than leaning further backward.",
    armsUp:
      "From this position, your elbows should be straight, with your arms overhead and slightly forward (rather than completely vertical), and you should feel tension from the cable station holding your arms in this position.",
    finish: "When pulling through your full range of motion, you should finish with the bar touching your upper chest or very close to doing so.",
    elbows: "Pull the bar down toward your upper chest by driving your elbows down toward your sides as you progressively bend them.",
  },
});
