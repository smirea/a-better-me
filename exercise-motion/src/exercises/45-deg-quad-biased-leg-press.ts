import { legPress45Machine } from "../machines";
import { legPress45 } from "./_g18-leg-press-45";
import { checkHeelsOnPlate, checkStanceWidth } from "./_g18-press-common";

const plate = legPress45Machine().footplates!.sled;
const STANCE = "Place your feet fully on the lower half of the foot platform, near shoulder width apart, with your toes pointing slightly outward.";

export const spec = legPress45({
  id: "45-deg-quad-biased-leg-press",
  catalogId: "2aa5c6f170d880b9ac35f31351088d34",
  name: "45° Quad-Biased Leg Press",
  kg: 100,
  feet: "both",
  heelAlong: 0.24,
  stanceX: 0.2,
  toeOut: 0.3,
  sledTop: 0.6,
  bottom: { knee: 92, hip: 112, ankle: 22 },
  depth: {
    cue: "Continue lowering the sled through the full range of motion you can while keeping your buttocks firmly on the seat, lower back flat against the back rest, and heels fully on the platform.",
    lo: 85,
    hi: 118,
  },
  cues: {
    lockout: "Based on your preference, you can finish with your knees fully straightened or ever so slightly bent.",
    knees: "Strive to keep each knee aligned with the second toe (the toe next to your big toe) or the third toe of that side’s foot as you avoid letting your knees cave inward relative to your feet.",
    range: "Lower the sled toward you in a controlled manner by simultaneously bending at your knees and hips.",
    back: "Continue keeping your feet fully on the platform, buttocks on the seat, back against the back rest, and knees aligned over your feet.",
    neck: "Regardless, keep your neck in a neutral position, like when you are normally looking straight ahead while standing upright.",
  },
  extraChecks: (body) => [
    checkStanceWidth(body, STANCE, "Feet near shoulder width", 0.8, 1.2),
    checkHeelsOnPlate(body, ["L", "R"], plate.surface, plate.maxAlong, "sled", STANCE, "Feet on the lower half of the plate", 0.1, 0.5),
  ],
});
