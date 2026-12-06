import { seatedLegPress } from "./_g18-seated-leg-press";

export const spec = seatedLegPress({
  id: "single-leg-leverage-leg-press",
  catalogId: "3895c6f170d880228be2f9b197f1e215",
  name: "Single Leg Leverage Leg Press",
  kg: 60,
  machine: "leverage",
  feet: "R",
  heelAlong: 0.14,
  stanceX: 0.1,
  toeOut: 0.05,
  bottom: { knee: 96, hip: 105, ankle: 14 },
  depth: {
    cue: "People can commonly lower the sled until reaching at least 90 degrees of knee bend.",
    lo: 85,
    hi: 120,
  },
  freeFoot: { x: 0.15, z: 0.25, cue: "Situating the resting leg’s foot on the ground with a bent knee is commonly a comfortable position for a variety of machines." },
  cues: {
    lockout: "Based on your preference, you can finish with your knee fully straightened or ever so slightly bent.",
    knees: "Strive to keep your knee aligned with your second toe (the toe next to your big toe) or third toe as you avoid letting your knee cave inward relative to your foot.",
    back: "Continue lowering the sled through the full range of motion you can while keeping your buttocks firmly on the seat, lower back flat against the backrest, and heel fully on the platform.",
    neck: "Regardless, keep your neck near a neutral position, like when you are normally looking straight ahead while standing upright.",
  },
});
