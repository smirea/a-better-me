import { cablePulldown, SHARED_CUES, WIDE_HINTS } from "./_g16-cable-pulldown";

export const spec = cablePulldown({
  id: "neutral-wide-grip-cable-lat-pulldown",
  catalogId: "1ca5c6f170d880a3bd11ce80391ac1ef",
  name: "Neutral Wide Grip Cable Lat Pulldown",
  loadKg: 50,
  // "A pair of parallel handles that are outside shoulder-width apart": the parallel-grip bar's wide pair, 0.72 m apart.
  hold: { kind: "parallel-bar", pair: "wide" },
  finish: "chest",
  thighPadOffset: 0.005,
  hints: WIDE_HINTS,
  forearmsStacked: [-0.04, 0.04],
  cues: {
    ...SHARED_CUES,
    torso: "Maintain the slight backward lean of your torso you adopted while setting up, rather than leaning further backward.",
    armsUp:
      "From this position, your elbows should be straight with your arms situated overhead and slightly forward (rather than being completely vertical), and you should feel tension from the cable station holding your arms in this position.",
    finish: "When pulling through your full range of motion, you should finish with the bar touching your upper chest or very close to doing so.",
    elbows: "Pull the bar down toward your upper chest by driving your elbows down toward your sides as you progressively bend them.",
  },
});
