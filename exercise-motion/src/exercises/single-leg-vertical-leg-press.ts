import { verticalLegPress } from "./_g18-vertical-leg-press";

// The catalog has no instructions for this one; the cues are the standard vertical leg press cues.
export const spec = verticalLegPress({
  id: "single-leg-vertical-leg-press",
  catalogId: "3895c6f170d880dcbc39fedb90a94a74",
  name: "Single Leg Vertical Leg Press",
  kg: 40,
  foot: "R",
  heelAlong: 0.11,
  stanceX: 0.08,
  toeOut: 0.2,
  sledTop: 0.44,
  bottomKnee: 66,
  freeFoot: { x: 0.12, z: 0.58 },
  cues: {
    depth: "Lower the platform under control until your knee is bent to about 90 degrees, or as far as your hip allows with your lower back on the pad.",
    lockout: "Press the platform up until your knee is straight or just slightly bent, without locking it hard.",
    knees: "Keep your knee in line with your toes as you lower and press the platform.",
    range: "Lower the platform under control by bending your knee and hip.",
    back: "Keep your lower back and hips flat on the pad throughout the rep.",
    neck: "Rest your head on the pad and keep your neck relaxed and neutral.",
    rest: "Rest your other leg off the end of the pad with that foot on the floor.",
  },
});
