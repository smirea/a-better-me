import { dualCableRow } from "./_g16-dual-row";

export const spec = dualCableRow({
  id: "seated-dual-handle-cable-row-elbows-in",
  catalogId: "33c5c6f170d88097a179d6e74e09af7b",
  name: "Seated Dual Handle Cable Row (Elbows In)",
  kgPerSide: 25,
  pron: [0, 25],
  flare: [0, 20],
  pulled: { "shoulder.elev": 35, "shoulder.plane": -70, "elbow.flex": 100 },
  cues: {
    flare: "Keep your elbows tucked close to your sides, rather than flaring them out away from your sides.",
    palms: "Lean your torso backward at your hips until you are sitting with an upright torso as your arms are aligned with the cables and your palms are angled in toward each other.",
  },
});
