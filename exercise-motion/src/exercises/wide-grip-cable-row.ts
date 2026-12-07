import { cableRow, ROW_CUES, ROW_HINTS } from "./_g16-cable-row";

export const spec = cableRow({
  id: "wide-grip-cable-row",
  catalogId: "1d15c6f170d880a886e3e2426f08d7eb",
  name: "Wide Grip Cable Row",
  loadKg: 40,
  // "Place your index fingers on the bar where you would otherwise place your little fingers" of the ±0.24 grip; the
  // lat bar's straight grip ends at ±0.33, so the hands sit just inside its cranks.
  hold: { kind: "lat-bar", grip: 0.31, style: "overhand" },
  flare: [65, 85],
  finish: "chest",
  hints: ROW_HINTS.wide,
  cues: {
    ...ROW_CUES,
    flare:
      "At the end of your row, this should result in your upper arms being closer to forming a “T-shape” with your torso when viewed from behind, rather than being closer to being tucked by your sides (which can naturally occur with a closer grip).",
  },
});
