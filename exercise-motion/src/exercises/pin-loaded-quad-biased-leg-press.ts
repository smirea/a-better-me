import { seatedLegPressMachine } from "../machines";
import { checkHeelsOnPlate, checkStanceWidth } from "./_g18-press-common";
import { seatedLegPress } from "./_g18-seated-leg-press";

const plate = seatedLegPressMachine().footplates!.sled;
const STANCE = "Place your feet fully on the lower half of the platform, near shoulder width apart, with your toes pointing slightly outward.";

export const spec = seatedLegPress({
  id: "pin-loaded-quad-biased-leg-press",
  catalogId: "2aa5c6f170d8805592e1d2bcf9f94ff8",
  name: "Pin-Loaded Quad-Biased Leg Press",
  kg: 80,
  machine: "pin",
  feet: "both",
  heelAlong: 0.08,
  stanceX: 0.16,
  toeOut: 0.22,
  bottom: { knee: 100, hip: 108, ankle: 22 },
  depth: {
    cue: "As a general starting point, you can find the seat setting that allows your knees to be bent by about 90 degrees when your feet are on the platform.",
    lo: 85,
    hi: 112,
  },
  cues: {
    lockout: "Based on your preference, you can finish with your knees fully straightened or ever so slightly bent.",
    knees: "Strive to keep each knee aligned with the second toe (the toe next to your big toe) or the third toe of that side’s foot as you avoid letting your knees cave inward relative to your feet.",
    back: "Continue keeping your feet fully on the platform, buttocks on the seat, back against the back rest, and knees aligned over your feet.",
    neck: "Regardless, keep your neck near a neutral position, like when you are normally looking straight ahead while standing upright.",
  },
  extraChecks: (body) => [
    checkStanceWidth(body, STANCE, "Feet near shoulder width", 0.8, 1.2),
    checkHeelsOnPlate(body, ["L", "R"], plate.surface, plate.maxAlong, "sled", STANCE, "Feet on the lower half of the plate", 0.05, 0.5),
  ],
});
