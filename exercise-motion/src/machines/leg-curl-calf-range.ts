import { railTravel, type MachineSpec } from "./core";

/** A rail's travel clamped to its limits, and its direction for `slideAlong`. */
export function legCalfRail(spec: MachineSpec, rail: string, t: number): { dir: number[]; t: number } {
  return { dir: spec.anchors.rails![rail].dir, t: railTravel(spec, rail, t) };
}
