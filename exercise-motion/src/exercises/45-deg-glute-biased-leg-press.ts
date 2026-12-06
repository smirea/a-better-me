import { legPress45Machine } from "../machines";
import { legPress45 } from "./_g18-leg-press-45";
import { checkHeelsOnPlate, checkStanceWidth } from "./_g18-press-common";

const plate = legPress45Machine().footplates!.sled;
const STANCE = "Place your feet fully on the upper half of the foot platform, mildly outside shoulder width apart, with your toes pointing mildly outward.";

export const spec = legPress45({
  id: "45-deg-glute-biased-leg-press",
  catalogId: "2aa5c6f170d880c08fcbf27e03a0e2dc",
  name: "45° Glute-Biased Leg Press",
  kg: 100,
  feet: "both",
  heelAlong: 0.34,
  stanceX: 0.22,
  toeOut: 0.48,
  sledTop: 0.5,
  bottom: { knee: 72, hip: 118, ankle: 10 },
  depth: {
    cue: "Continue lowering the sled through the full range of motion you can while keeping your buttocks firmly on the seat, lower back flat against the back rest, and heels fully on the platform.",
    lo: 65,
    hi: 100,
  },
  cues: {
    lockout: "Based on your preference, you can finish with your knees fully straightened or ever so slightly bent.",
    knees: "Strive to keep each knee aligned with the second toe (the toe next to your big toe) or the third toe of that side’s foot as you avoid letting your knees cave inward relative to your feet.",
    range: "Lower the sled toward you in a controlled manner by simultaneously bending at your knees and hips.",
    back: "Continue keeping your buttocks on the seat, back against the back rest, and knees aligned over your feet.",
    neck: "Regardless, keep your neck near a neutral position, like when you are normally looking straight ahead while standing upright.",
  },
  extraChecks: (body) => [
    checkStanceWidth(body, STANCE, "Feet mildly outside shoulder width", 1.05, 1.5),
    checkHeelsOnPlate(body, ["L", "R"], plate.surface, plate.maxAlong, "sled", STANCE, "Feet on the upper half of the plate", 0.5, 0.75),
  ],
});
