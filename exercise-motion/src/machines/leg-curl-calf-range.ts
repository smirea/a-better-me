import { clamp, deg } from "../math";
import type { MachineSpec } from "./core";

/** A pivot's limits in degrees, for a state angle that turns the node by `sign` times itself about world X. */
export function legCalfPivotRange(spec: MachineSpec, pivot: string, sign: 1 | -1): [number, number] {
  const p = spec.anchors.pivots![pivot];
  const ends = [sign * deg(p.minAngleRad), sign * deg(p.maxAngleRad)];
  return [Math.min(...ends), Math.max(...ends)];
}

/** A rail's travel clamped to its limits, and its direction for `slideAlong`. */
export function legCalfRail(spec: MachineSpec, rail: string, t: number): { dir: number[]; t: number } {
  const r = spec.anchors.rails![rail];
  return { dir: r.dir, t: clamp(t, r.minTravel, r.maxTravel) };
}
