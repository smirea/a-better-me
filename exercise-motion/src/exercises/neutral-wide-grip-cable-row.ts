import { cableRow, ROW_CUES, ROW_HINTS } from "./_g16-cable-row";

export const spec = cableRow({
  id: "neutral-wide-grip-cable-row",
  catalogId: "1d15c6f170d880809990ccd6b1a0cac0",
  name: "Neutral Wide Grip Cable Row",
  loadKg: 45,
  hold: { kind: "parallel-bar" },
  flare: [30, 50],
  hints: ROW_HINTS.neutralWide,
  cues: {
    ...ROW_CUES,
    upright: "While holding the bar with straight elbows, lean your torso backward at your hips until you are sitting with an upright torso.",
    flare:
      "Allow your elbows naturally to flare out away from your sides in a manner that feels comfortable to you, rather than trying to keep them tucked close to your sides (which is typically more comfortable with a closer grip).",
  },
});
