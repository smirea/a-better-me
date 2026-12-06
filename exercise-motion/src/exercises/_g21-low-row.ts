import { SIDES, type Side } from "../body";
import type { FormCheck } from "../exercise";
import { leverRowLowMachine } from "../machines";
import { deg } from "../math";
import { gripRise, seatedRow } from "./_g21-seated-rows";

/**
 * The seated low-to-high lever low row (`lever-row-low`): chest on the pad, feet flat, the handles swinging back and up
 * from low in front to beside the lower ribs. `single` rows the right arm with the left hand on the centre handle.
 */
export function lowRow(variant: {
  id: string;
  catalogId: string;
  name: string;
  defaultLoadKg: number;
  underhand?: boolean;
  single?: boolean;
}) {
  const one = variant.single === true;
  const sides: Side[] = one ? ["R"] : [...SIDES];
  const your = (two: string, single: string) => (one ? single : two);
  const finish = your(
    "Pull through your full range of motion, which will typically result in your elbows being slightly behind your torso or at least level with your torso at the end of the lifting phase.",
    "Pull through your full range of motion, which will typically result in your elbow being slightly behind your torso or at least level with your torso at the end of the lifting phase.",
  );
  const seat = your(
    "The appropriate seat height often naturally allows you to finish the lifting phase with your elbows bent by about 90 degrees.",
    "The appropriate seat height often naturally allows you to finish the lifting phase with your elbow bent by about 90 degrees.",
  );
  const checks: FormCheck[] = [
    {
      id: "upward-path",
      label: "Handles rise as they come back",
      cue: your(
        "Instead of moving straight backward in a fully horizontal direction, this machine type will normally have its handles move at an upward angle while you pull them backward.",
        "Instead of moving straight backward in a fully horizontal direction, this machine type will normally have its handle move at an upward angle while you pull it backward.",
      ),
      evaluate: ({ body, frames, top, bottom }) => {
        const rise = Math.min(...sides.map((side) => gripRise(body, frames, top, bottom, side)));
        return { pass: rise >= 8 && rise <= 20, measured: `handles rise ${rise.toFixed(1)} cm over the pull` };
      },
    },
    {
      id: "elbow-90",
      label: "Elbows bent about 90° at the finish",
      cue: seat,
      evaluate: ({ angles, bottom }) => {
        const bend = sides.map((side) => deg(angles[bottom][`elbow_${side}.flex`]));
        return { pass: bend.every((b) => b >= 75 && b <= 105), measured: `elbows bent ${bend.map((b) => b.toFixed(0)).join("° and ")}° at the finish` };
      },
    },
    {
      id: "no-shrug",
      label: "Shoulders not shrugged",
      cue: your(
        "If the seat is too low, the upward angle in which the handles move during the lifting phase can cause the row to feel awkward as you have to shrug your shoulders up and/or meaningfully flare your elbows out away from your sides.",
        "If the seat is too low, the upward angle in which the handle moves during the lifting phase can cause the row to feel awkward as you have to shrug your shoulder up and/or meaningfully flare your elbow out away from your side.",
      ),
      evaluate: ({ angles, bottom }) => {
        const shrug = Math.max(...sides.map((side) => deg(angles[bottom][`clavicle_${side}.elev`])));
        return { pass: shrug <= 10, measured: `collarbone raised ${shrug.toFixed(0)}° at the finish` };
      },
    },
  ];
  return seatedRow({
    id: variant.id,
    catalogId: variant.catalogId,
    name: variant.name,
    defaultLoadKg: variant.defaultLoadKg,
    loadUnit: one ? "total" : "perSide",
    machine: leverRowLowMachine,
    handle: variant.underhand ? "underhand" : "neutral",
    style: variant.underhand ? "underhand" : "neutral",
    load: "plates",
    seatZ: -0.27,
    // "Set the seat 2–3 cm higher" for the underhand grip, so the horizontal handles meet the hands as high.
    seatOffset: variant.underhand ? 0.025 : 0,
    single: one ? "R" : undefined,
    start: {
      "clavicle.prot": 15,
      "shoulder.elev": 70,
      "shoulder.plane": 90,
      "shoulder.twist": 0,
      "elbow.flex": 5,
      "forearm.pron": variant.underhand ? -80 : 10,
    },
    end: { "clavicle.prot": -15, "shoulder.elev": 40, "shoulder.plane": -70, "shoulder.twist": 5, "elbow.flex": 90 },
    startElev: [60, 80],
    endElbow: [80, 100],
    endClavicle: [-8, 8],
    endFlare: [0, 28],
    checks,
    cue: {
      chest: "Keep your torso in contact with the chest pad throughout the set.",
      feet: "Based on your preference, you can position your feet against the machine’s foot plates (if your machine model has foot plates), or you can place your feet flat on the floor.",
      reach: your("Hold the handles with straight wrists and elbows.", "Hold the handle with a straight wrist and elbow."),
      apart: your(
        "Your shoulder blades will naturally move apart from one another, but you can exaggerate this motion by intentionally allowing the weight to pull them further apart than your resting position at the end, which will stretch your upper back muscles.",
        "Your shoulder blade will naturally move forward and away from the center of your back, but you can exaggerate this motion by intentionally allowing the weight to pull it further forward than your resting position at the end, which will stretch your upper back muscles.",
      ),
      together: your(
        "Pull the handles back toward you by driving your elbows backward while bending them. Simultaneously pull your shoulder blades back together.",
        "Pull the handle back toward you by driving your elbow backward while bending it. Simultaneously pull your shoulder blade fully back.",
      ),
      finish,
      back: your(
        "While you do not have to perform this step extremely slowly, you should avoid letting the weight abruptly yank your arms forward in an uncontrolled fashion.",
        "While you do not have to perform this step extremely slowly, you should avoid letting the weight abruptly yank your arm forward in an uncontrolled fashion.",
      ),
    },
  });
}
