import { checkStanceWidth } from "./_g18-press-common";
import { seatedLegPress } from "./_g18-seated-leg-press";

const STANCE = "Place your feet fully on the middle of the footplate, near shoulder width apart, with your toes pointing slightly outward.";

// The catalog's machine has plate horns and no stack; the library has no plate-loaded horizontal press, so it runs on
// the pin-loaded seated press, whose posture and footplate path the instructions match.
export const spec = seatedLegPress({
  id: "plate-loaded-horizontal-leg-press",
  catalogId: "3635c6f170d88026ad4aefea015a87a6",
  name: "Plate-Loaded Horizontal Leg Press",
  kg: 120,
  machine: "pin",
  feet: "both",
  heelAlong: 0.14,
  stanceX: 0.17,
  toeOut: 0.22,
  bottom: { knee: 95, hip: 115, ankle: 15 },
  depth: {
    cue: "As a general starting point, you can find the seat setting that allows your knees to be bent by about 90 degrees when your feet are on the footplate.",
    lo: 80,
    hi: 110,
  },
  cues: {
    lockout: "Based on your preference, you can finish with your knees fully straightened or ever so slightly bent.",
    knees: "Strive to keep each knee aligned with the second toe (the toe next to your big toe) or the third toe of that side’s foot as you avoid letting your knees cave inward relative to your feet.",
    back: "Continue keeping your feet fully on the footplate, buttocks on the seat, back against the backrest, and knees aligned over your feet.",
    neck: "Regardless, keep your neck near a neutral position, like when you are normally looking straight ahead while standing upright.",
  },
  extraChecks: (body) => [checkStanceWidth(body, STANCE, "Feet near shoulder width", 0.8, 1.3)],
});
