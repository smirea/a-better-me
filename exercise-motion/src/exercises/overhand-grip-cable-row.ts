import { cableRow, ROW_CUES, ROW_HINTS } from "./_g16-cable-row";

export const spec = cableRow({
  id: "overhand-grip-cable-row",
  catalogId: "1a15c6f170d8802facb6eb0a316ae895",
  name: "Overhand Grip Cable Row",
  loadKg: 50,
  // "A slightly outside shoulder-width overhand grip".
  hold: { kind: "lat-bar", grip: 0.24, style: "overhand" },
  flare: [35, 60],
  hints: ROW_HINTS.overhand,
  cues: { ...ROW_CUES, flare: "Let your elbows naturally flare out away from your sides in a way that feels comfortable to you." },
});
