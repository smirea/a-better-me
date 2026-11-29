import { anchorPoint } from "../body";
import type { CheckContext, FormCheck, Phase } from "../exercise";

/**
 * Researched form shared by several lifts, as checks. Sources for each are in `docs/form/`; the catalog's own cue is
 * quoted where it says the same thing less precisely.
 */

const seconds = (context: CheckContext, name: Phase["name"]) => {
  const phase = context.sequence.phases.find((p) => p.name === name);
  if (!phase) throw new Error(`no ${name} phase`);
  return (phase.to - phase.from + 1) / context.sequence.fps;
};

/**
 * The lowering takes at least 1.5 s and no less time than the lift. Hypertrophy work is done at moderate speed, 1 to
 * 2 s each way with the lowering never the quicker half (ACSM 2009); 0.5 to 8 s a rep all grow muscle alike
 * (Schoenfeld et al. 2015), so this guards the "controlled" lowering, not a precise tempo.
 */
export function controlledLowering(cue: string, eccentric: "lower" | "raise" = "lower"): FormCheck {
  return {
    id: "controlled-lowering",
    label: "Lowers under control",
    cue,
    evaluate: (context) => {
      const down = seconds(context, eccentric);
      const up = seconds(context, eccentric === "lower" ? "raise" : "lower");
      return {
        pass: down >= 1.5 && down >= up,
        measured: `lowers in ${down.toFixed(1)} s, lifts in ${up.toFixed(1)} s`,
      };
    },
  };
}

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
