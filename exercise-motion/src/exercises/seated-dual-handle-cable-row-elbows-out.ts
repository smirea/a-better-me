import { dualCableRow } from "./_g16-dual-row";

export const spec = dualCableRow({
  id: "seated-dual-handle-cable-row-elbows-out",
  catalogId: "3445c6f170d880118464dfb97c3e8b4a",
  name: "Seated Dual Handle Cable Row (Elbows-Out)",
  kgPerSide: 22.5,
  pron: [50, 75],
  flare: [37, 53],
  armElev: [40, 70],
  pulled: { "shoulder.elev": 60, "shoulder.plane": -40, "shoulder.twist": 10, "elbow.flex": 98 },
  cues: {
    flare: "Aim to flare your elbows about 45 degrees away from your sides as you move them equally backward and out to the side. Zero degrees of flare would mean arcing your elbows purely backward and keeping them completely tucked by your sides, while 90 degrees of flare would mean arcing your elbows straight out to the sides, which would result in your upper arms and torso forming a “T-shape” at the top.",
    palms: "Lean your torso backward at your hips until you are sitting with an upright torso as your arms are aligned with the cables and your palms are angled down.",
  },
});
