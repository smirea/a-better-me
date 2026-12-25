import { clamp, rad } from "../math";
import { specParam, turnAbout, type MachineSpec, type NodeState, pivotRange, railTravel } from "./core";

/**
 * A lever node turned `angleDeg` about its pivot's axis. Every arm machine's lever (`scripts/machines/defs/arm-machines.py`)
 * turns about its pivot's own axis, which the builder points so that a positive angle is the way the lifter moves it.
 */
export function leverNode(spec: MachineSpec, pivot: string, angleDeg: number): NodeState {
  const p = spec.anchors.pivots?.[pivot];
  if (!p) throw new Error(`${spec.id}: no pivot "${pivot}"`);
  return turnAbout(p.axis, rad(angleDeg));
}

export const clampLever = (spec: MachineSpec, pivot: string, angleDeg: number) => {
  const [lo, hi] = pivotRange(spec, pivot);
  return clamp(angleDeg, lo, hi);
};

export const seatTravel = (spec: MachineSpec, offset: number, rail = "seat") => railTravel(spec, rail, offset);

/**
 * How far a selector stack has risen (m) once its levers have turned `awayDeg` in all from where the pins rest them:
 * a fixed rise per radian, so the stack resists with the same moment at every angle (`leverLoad`).
 */
export function stackRise(spec: MachineSpec, awayDeg: number) {
  return clamp(specParam(spec, "stackLiftPerRad") * rad(Math.max(0, awayDeg)), 0, specParam(spec, "stackTravel"));
}

/**
 * The share of a pin-loaded machine's logged weight a hand feels along a handle's arc, `reach` metres from the
 * axle, when `levers` levers share the stack: the stack's moment (weight x lift per radian) over the reach.
 */
export function stackShare(spec: MachineSpec, reach: number, levers = 1) {
  return specParam(spec, "stackLiftPerRad") / reach / levers;
}
