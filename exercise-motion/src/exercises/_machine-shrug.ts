import { SIDES } from "../body";
import type { FormCheck } from "../exercise";
import { deg } from "../math";
import { checkNeutralNeck } from "../postures";
import { checkControlledLowering } from "./_tempo";

const SHRUG_CUE = "Shrug your shoulders upward through your available range of motion while keeping your elbows extended, which will lift the handles upward.";

/** The form checks every lever-arm shrug shares: the catalog's technique section reads the same for each machine. */
export function leverShrugChecks(): FormCheck[] {
  return [
    {
      id: "elbows-straight",
      label: "Elbows stay extended",
      cue: SHRUG_CUE,
      evaluate: ({ angles }) => {
        const worst = Math.max(...angles.flatMap((a) => SIDES.map((s) => deg(a[`elbow_${s}.flex`]))));
        return { pass: worst <= 10, measured: `elbows bend at most ${worst.toFixed(0)}°` };
      },
    },
    {
      id: "shrug-range",
      label: "Shoulders shrug through their range",
      cue: SHRUG_CUE,
      evaluate: ({ angles, top, bottom }) => {
        const rise = Math.min(...SIDES.map((side) => deg(angles[bottom][`clavicle_${side}.elev`] - angles[top][`clavicle_${side}.elev`])));
        const peak = Math.min(...SIDES.map((side) => deg(angles[bottom][`clavicle_${side}.elev`])));
        return { pass: rise >= 25 && peak >= 22, measured: `shoulder blades rise ${rise.toFixed(0)}° to ${peak.toFixed(0)}°` };
      },
    },
    {
      id: "stretched-bottom",
      label: "Shoulders drop below rest at the bottom",
      cue: "At the end of this motion, your shoulders should ideally be positioned a little lower than where they are normally situated while standing at rest due to the downward stretch that the weight can provide.",
      evaluate: ({ angles, top }) => {
        const elev = Math.max(...SIDES.map((side) => deg(angles[top][`clavicle_${side}.elev`])));
        return { pass: elev <= -3, measured: `shoulder blades ${elev.toFixed(0)}° from rest at the bottom` };
      },
    },
    {
      id: "body-still",
      label: "Only the shoulders move",
      cue: SHRUG_CUE,
      evaluate: ({ angles, top }) => {
        let worst = 0;
        for (const a of angles)
          for (const key of ["hip_L.flex", "hip_R.flex", "knee_L.flex", "knee_R.flex", "lumbar.flex", "thoracic.flex"])
            worst = Math.max(worst, Math.abs(deg(a[key] - angles[top][key])));
        return { pass: worst <= 5, measured: `legs and trunk move up to ${worst.toFixed(1)}°` };
      },
    },
    checkNeutralNeck("While doing so, keep your neck in a neutral position, like you have when you are normally standing upright and looking straight ahead."),
    checkControlledLowering("Reverse the motion by allowing your shoulders to descend in a controlled manner through your available range of motion, which will lower the handles.", "toEnd"),
  ];
}
