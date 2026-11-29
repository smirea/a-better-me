import type { FormCheck, Tempo } from "../exercise";

/**
 * A hypertrophy rep's timing: a 1.5 s lift, a short pause where the muscle is shortest, and a 2 s controlled lowering.
 * Hypertrophy is alike from 0.5 to 8 s a rep (Schoenfeld, Ogborn & Krieger 2015), and ACSM's 2009 position stand
 * asks for a moderate 1 to 2 s each way; coaching sources put the lowering at or slower than the lift.
 *
 * `lift` says which way the working muscle shortens: from the spec's start key to its end key (`toEnd`), or back.
 */
export function hypertrophyTempo(lift: "toEnd" | "toStart", pause = 0.4): Tempo {
  return lift === "toEnd"
    ? { lower: 1.5, bottom: pause, raise: 2, top: 0.3 }
    : { lower: 2, bottom: 0.3, raise: 1.5, top: pause };
}

/** The lowering is controlled: at least as long as the lift and 1.5 to 3 s, the lift 1 to 2 s. */
export function checkControlledLowering(cue: string, lift: "toEnd" | "toStart"): FormCheck {
  return {
    id: "controlled-lowering",
    label: "Lowered under control, no faster than the lift",
    cue,
    evaluate: ({ sequence }) => {
      const seconds = (name: string) => {
        const phase = sequence.phases.find((p) => p.name === name)!;
        return (phase.to - phase.from + 1) / sequence.fps;
      };
      const up = seconds(lift === "toEnd" ? "lower" : "raise");
      const down = seconds(lift === "toEnd" ? "raise" : "lower");
      return {
        pass: up >= 1 && up <= 2 && down >= up && down >= 1.5 && down <= 3,
        measured: `lifts in ${up.toFixed(1)} s, lowers in ${down.toFixed(1)} s`,
      };
    },
  };
}
