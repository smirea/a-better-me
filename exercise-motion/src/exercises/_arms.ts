import type { Body, Side } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck, Tempo } from "../exercise";
import { deg } from "../math";
import { angleWithin, type Goal } from "../solver";

/**
 * Form shared by the biceps and triceps isolation reps; the sources are in `docs/form/arms.md`.
 *
 * Tempo: a slower lowering than lifting (Wilk, Zajac & Tufano 2021), inside the 0.5 to 8 s per rep that grows muscle
 * alike (Schoenfeld, Ogborn & Krieger 2015), with a short pause at each end. `lower` is the first phase of the
 * timeline, whichever way the rep moves first.
 */
export const LIFT_FIRST: Tempo = { lower: 1.3, bottom: 0.3, raise: 2, top: 0.35 };
/** For a rep whose start pose is the top of the lift (a skull crusher at lockout): lowering first. */
export const LOWER_FIRST: Tempo = { lower: 2, bottom: 0.3, raise: 1.3, top: 0.35 };

/** Shoulder girdle held set: no shrug, and the shoulder blades neither rolling forward nor pinching back. */
export interface ShouldersSet {
  elev: [number, number];
  prot: [number, number];
}

export const SHOULDERS_SET: ShouldersSet = { elev: [-6, 10], prot: [-14, 8] };

export function holdShouldersSet(body: Body, sides: Side[], set = SHOULDERS_SET, weight = 60): Goal[] {
  return sides.flatMap((side) => [
    angleWithin(body, `clavicle_${side}.elev`, set.elev[0] + 2, set.elev[1] - 2, weight),
    angleWithin(body, `clavicle_${side}.prot`, set.prot[0] + 2, set.prot[1] - 2, weight),
  ]);
}

export function checkShouldersSet(sides: Side[], set = SHOULDERS_SET): FormCheck {
  return {
    id: "shoulders-set",
    label: "Shoulders stay down and set",
    cue: "Keep the shoulders down and still; only the elbows move (no shrugging the weight up or rolling the shoulders forward).",
    evaluate: (context) =>
      everyFrame(
        context,
        (_frame, a) =>
          Math.max(
            0,
            ...sides.flatMap((side) => {
              const elev = deg(a[`clavicle_${side}.elev`]);
              const prot = deg(a[`clavicle_${side}.prot`]);
              return [elev - set.elev[1], set.elev[0] - elev, prot - set.prot[1], set.prot[0] - prot];
            }),
          ),
        0,
        "° outside a set shoulder girdle",
      ),
  };
}

/** Wrists in line with the forearms through the set: bent back or curled at most `limit` degrees. */
export function checkWristsNeutral(cue: string, sides: Side[], limit = 20): FormCheck {
  return {
    id: "wrists-neutral",
    label: "Wrists stay in line with the forearms",
    cue,
    evaluate: (context) =>
      everyFrame(
        context,
        (_frame, a) => Math.max(...sides.map((side) => Math.abs(deg(a[`wrist_${side}.flex`])))),
        limit,
        "° of wrist bend",
      ),
  };
}

/**
 * The lowering is controlled: at least 1.5 s, and slower than the lift. `liftFirst` says which phase of the timeline
 * is the lift: the first for a rep that starts at the stretch (a curl, a pushdown), the third for one that starts at
 * lockout (a skull crusher).
 */
export function checkControlledLowering(cue: string, liftFirst = true): FormCheck {
  return {
    id: "controlled-lowering",
    label: "Controlled lowering",
    cue,
    evaluate: ({ sequence }) => {
      const seconds = (name: string) => {
        const phase = sequence.phases.find((p) => p.name === name)!;
        return (phase.to - phase.from + 1) / sequence.fps;
      };
      const lift = seconds(liftFirst ? "lower" : "raise");
      const lower = seconds(liftFirst ? "raise" : "lower");
      return { pass: lower >= 1.5 && lower > lift, measured: `lifts in ${lift.toFixed(1)} s, lowers in ${lower.toFixed(1)} s` };
    },
  };
}
