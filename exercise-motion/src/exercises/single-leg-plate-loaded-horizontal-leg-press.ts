import { seatedLegPress } from "./_g18-seated-leg-press";

// The catalog's machine has plate horns and no stack; the library has no plate-loaded horizontal press, so it runs on
// the pin-loaded seated press, whose posture and footplate path the instructions match.
export const spec = seatedLegPress({
  id: "single-leg-plate-loaded-horizontal-leg-press",
  catalogId: "3895c6f170d88062aee4dcdb24332442",
  name: "Single Leg Plate-Loaded Horizontal Leg Press",
  kg: 60,
  machine: "pin",
  feet: "R",
  heelAlong: 0.08,
  seatOffset: -0.03,
  stanceX: 0.16,
  toeOut: 0.22,
  bottom: { knee: 100, hip: 108, ankle: 22 },
  depth: {
    cue: "As a general starting point, you can find the seat setting that allows your knee to be bent by about 90 degrees when your foot is on the footplate.",
    lo: 80,
    hi: 110,
  },
  freeFoot: { x: 0.42, z: 0.32, cue: "Situate your non-working side’s foot in a comfortable position that will keep that leg from contacting the platform throughout your set." },
  cues: {
    lockout: "Based on your preference, you can finish with your knee fully straightened or ever so slightly bent.",
    knees: "Strive to keep your knee aligned with your second toe (the toe next to your big toe) or third toe as you avoid letting your knee cave inward relative to your foot.",
    back: "Continue keeping your foot fully on the footplate, buttocks on the seat, back against the backrest, and knee aligned over your foot.",
    neck: "Regardless, keep your neck near a neutral position, like when you are normally looking straight ahead while standing upright.",
  },
});
