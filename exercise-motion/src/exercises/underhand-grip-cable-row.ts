import { cableRow, ROW_CUES, ROW_HINTS } from "./_g16-cable-row";

export const spec = cableRow({
  id: "underhand-grip-cable-row",
  catalogId: "1a15c6f170d880e89f71c03312fd37ba",
  name: "Underhand Grip Cable Row",
  loadKg: 50,
  // "A near shoulder-width underhand grip".
  hold: { kind: "lat-bar", grip: 0.21, style: "underhand" },
  flare: [0, 25],
  hints: ROW_HINTS.underhand,
  cues: {
    ...ROW_CUES,
    flare:
      "Move your elbows through a path of motion that feels comfortable to you, which will typically involve keeping them tucked fairly close to your sides with this underhand grip rather than notably flaring your elbows away from your sides (which is typically more comfortable with a wider overhand grip).",
  },
});
