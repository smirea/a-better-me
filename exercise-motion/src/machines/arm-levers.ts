import { Euler, Quaternion, Vector3 } from "three";
import { clamp, deg, rad } from "../math";
import { specParam, type MachineSpec, type NodeState } from "./core";

/**
 * Shared kinematics of the arm machines (`scripts/machines/defs/arm-machines.py`): every lever turns about its
 * pivot's own axis, which the builder points so that a positive angle is the way the lifter moves it.
 */
export function turnAbout(axis: number[], angleRad: number): NodeState {
  const q = new Quaternion().setFromAxisAngle(new Vector3(axis[0], axis[1], axis[2]).normalize(), angleRad);
  const e = new Euler().setFromQuaternion(q, "XYZ");
  return { rotOffset: [e.x, e.y, e.z] };
}

/** A lever node turned `angleDeg` about its pivot's axis. */
export function leverNode(spec: MachineSpec, pivot: string, angleDeg: number): NodeState {
  const p = spec.anchors.pivots?.[pivot];
  if (!p) throw new Error(`${spec.id}: no pivot "${pivot}"`);
  return turnAbout(p.axis, rad(angleDeg));
}

/** A pivot's limits in degrees. */
export function leverRange(spec: MachineSpec, pivot: string): [number, number] {
  const p = spec.anchors.pivots?.[pivot];
  if (!p) throw new Error(`${spec.id}: no pivot "${pivot}"`);
  return [deg(p.minAngleRad), deg(p.maxAngleRad)];
}

export const clampLever = (spec: MachineSpec, pivot: string, angleDeg: number) => {
  const [lo, hi] = leverRange(spec, pivot);
  return clamp(angleDeg, lo, hi);
};

export function seatTravel(spec: MachineSpec, offset: number, rail = "seat") {
  const r = spec.anchors.rails?.[rail];
  if (!r) throw new Error(`${spec.id}: no rail "${rail}"`);
  return clamp(offset, r.minTravel, r.maxTravel);
}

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
