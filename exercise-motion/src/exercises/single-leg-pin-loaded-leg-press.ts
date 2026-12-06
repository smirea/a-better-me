import { seatedLegPress } from "./_g18-seated-leg-press";

export const spec = seatedLegPress({
  id: "single-leg-pin-loaded-leg-press",
  catalogId: "1a25c6f170d880f6b70ce6d1eb56e712",
  name: "Single Leg Pin-Loaded Leg Press",
  kg: 40,
  machine: "pin",
  feet: "R",
  heelAlong: 0.08,
  seatOffset: -0.03,
  stanceX: 0.16,
  toeOut: 0.22,
  bottom: { knee: 100, hip: 108, ankle: 22 },
  depth: {
    cue: "As a general starting point, you can find the seat setting that allows your knee to be bent by about 90 degrees when your foot is on the platform.",
    lo: 80,
    hi: 110,
  },
  freeFoot: { x: 0.42, z: 0.32, cue: "Situating the resting leg’s foot under the platform with a bent knee is commonly a comfortable position for a variety of machines." },
  cues: {
    lockout: "Based on your preference, you can finish with your knee fully straightened or ever so slightly bent.",
    knees: "Strive to keep your knee aligned with your second toe (the toe next to your big toe) or third toe as you avoid letting your knee cave inward relative to your foot.",
    back: "Continue keeping your foot fully on the platform, buttocks on the seat, back against the back rest, and knee aligned over your foot.",
    neck: "Regardless, keep your neck near a neutral position, like when you are normally looking straight ahead while standing upright.",
  },
});
