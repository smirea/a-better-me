import { anchorPoint } from "../body";
import type { FormCheck } from "../exercise";

/**
 * Researched form shared by several lifts, as checks. Sources for each are in `docs/form/`; the catalog's own cue is
 * quoted where it says the same thing less precisely.
 */

/**
 * The lifter's shoulder breadth across the acromions, in metres: the measure grip widths are given in. ANSUR II puts
 * it at 40 to 41 cm for men of 1.78 m; the rig has no acromion anchor, so it is a constant.
 */
export const BIACROMIAL = 0.405;

/**
 * Hands on a bar between `lo` and `hi` shoulder breadths apart, measured between the middles of the hands. A medium
 * bench grip is about 1.5 (Green & Comfort 2007; Noteboom et al. 2024, where grips under 1.5 lowered the load on
 * the collarbone's joint).
 */
export function gripWidthCheck(cue: string, lo: number, hi: number): FormCheck {
  return {
    id: "grip-width",
    label: `Grip ${lo}-${hi} shoulder widths`,
    cue,
    evaluate: ({ body, frames, top }) => {
      const width = anchorPoint(body, frames[top], "press_L").distanceTo(anchorPoint(body, frames[top], "press_R"));
      const ratio = width / BIACROMIAL;
      return {
        pass: ratio >= lo && ratio <= hi,
        measured: `hands ${(width * 100).toFixed(0)} cm apart, ${ratio.toFixed(2)} shoulder widths`,
      };
    },
  };
}
