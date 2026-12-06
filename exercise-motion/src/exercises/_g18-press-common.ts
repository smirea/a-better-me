import { anchorPoint, SIDES, type Body, type Side } from "../body";
import { everyFrame } from "../checks";
import { deg } from "../math";
import type { FormCheck } from "../exercise";
import { checkJointWithinAt } from "../postures";
import { kneeOffFootLine } from "../solver";

export const sideName = (side: Side) => (side === "L" ? "Left" : "Right");
export const otherSide = (side: Side): Side => (side === "L" ? "R" : "L");

/** The feet a press works: both, or the one on the plate. */
export type PressFeet = "both" | Side;
export const workingSides = (feet: PressFeet): Side[] => (feet === "both" ? [...SIDES] : [feet]);

export function checkKneesOverToes(body: Body, sides: Side[], cue: string): FormCheck {
  return {
    id: "knees-track-toes",
    label: sides.length > 1 ? "Knees track over the toes" : "Knee tracks over the toes",
    cue,
    evaluate: (context) =>
      everyFrame(context, (frame) => Math.max(...sides.map((s) => Math.abs(kneeOffFootLine(body, frame, s)))) * 100, 4, " cm off the foot line"),
  };
}

/** A knee window at the start or the peak, on every working side. */
export function checkKnees(sides: Side[], id: string, label: string, cue: string, at: "start" | "peak", lo: number, hi: number): FormCheck[] {
  return sides.map((side) => checkJointWithinAt(`${id}-${side}`, `${sideName(side)} ${label}`, cue, `knee_${side}.flex`, at, lo, hi));
}

/** Heels apart over shoulders apart at the start, inside the width the stance cue names. */
export function checkStanceWidth(body: Body, cue: string, label: string, lo: number, hi: number): FormCheck {
  return {
    id: "stance-width",
    label,
    cue,
    evaluate: ({ frames, top }) => {
      const f = frames[top];
      const heels = anchorPoint(body, f, "heel_L").x - anchorPoint(body, f, "heel_R").x;
      const shoulders = f.pos[body.index.shoulder_L].x - f.pos[body.index.shoulder_R].x;
      const ratio = heels / shoulders;
      return { pass: ratio >= lo && ratio <= hi, measured: `heels ${(ratio * 100).toFixed(0)}% of shoulder width apart` };
    },
  };
}

/**
 * How far up a sliding footplate the heels sit, as a share of its length, read in the plate's own frame: the plate
 * rides `node`, whose offset the rep's machine state records.
 */
export function checkHeelsOnPlate(
  body: Body,
  sides: Side[],
  plate: { origin: number[]; up: number[] },
  length: number,
  node: string,
  cue: string,
  label: string,
  lo: number,
  hi: number,
): FormCheck {
  return {
    id: "foot-height",
    label,
    cue,
    evaluate: ({ sequence, frames, top }) => {
      const offset = sequence.glbStates?.[top]?.[0]?.find((p) => p.node === node)?.posOffset ?? [0, 0, 0];
      const share = (side: Side) => {
        const heel = anchorPoint(body, frames[top], `heel_${side}`);
        const rel = [heel.x - offset[0] - plate.origin[0], heel.y - offset[1] - plate.origin[1], heel.z - offset[2] - plate.origin[2]];
        return (rel[0] * plate.up[0] + rel[1] * plate.up[1] + rel[2] * plate.up[2]) / length;
      };
      const shares = sides.map(share);
      const pass = shares.every((v) => v >= lo && v <= hi);
      return { pass, measured: `heels ${shares.map((v) => (v * 100).toFixed(0)).join("% and ")}% up the plate` };
    },
  };
}

/** The resting leg keeps one place through the set: its hip and knee hardly move. */
export function checkRestingLegStill(side: Side, cue: string): FormCheck {
  return {
    id: "resting-leg",
    label: `${sideName(side)} leg rests still, off the platform`,
    cue,
    evaluate: ({ angles }) => {
      const span = (key: string) => {
        const v = angles.map((a) => deg(a[key]));
        return Math.max(...v) - Math.min(...v);
      };
      const moved = Math.max(span(`hip_${side}.flex`), span(`knee_${side}.flex`));
      return { pass: moved <= 8, measured: `resting hip and knee move ${moved.toFixed(1)}°` };
    },
  };
}
