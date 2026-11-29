import { Vector3 } from "three";
import type { Vec3 } from "./math";

/** A handle on a machine arm that turns about an axle, and what loads the arm. See `LoadAttachment.lever`. */
export interface Lever {
  pivot: Vec3;
  axis: Vec3;
  /** Plates on a horn of the arm: where they sit, and where the handle is, at the same moment of the arm's turn. */
  horn?: { at: Vec3; handle: Vec3 };
}

/**
 * How far, in radians about `axis` (right-handed), an arm turning about `origin` has to turn to carry a point it
 * holds at `from` round to where `to` lies. Both points are projected onto the plane of the turn, so a hand that
 * sits off the handle's plane still reads the angle it is at. Drives a lever from the hand that holds it.
 */
export function leverAngle(origin: Vec3, axis: Vec3, from: Vec3, to: Vec3): number {
  const a = new Vector3(...axis).normalize();
  const o = new Vector3(...origin);
  const u = new Vector3(...from).sub(o);
  const v = new Vector3(...to).sub(o);
  u.addScaledVector(a, -u.dot(a));
  v.addScaledVector(a, -v.dot(a));
  return Math.atan2(a.dot(new Vector3().crossVectors(u, v)), u.dot(v));
}

const a = new Vector3();
const r = new Vector3();
const h = new Vector3();

/**
 * The push a lever load puts on a hand at `at` carrying `kg` of it, into `out`, in newtons. It runs along the
 * handle's arc. A stack the arm lifts at a fixed rate per radian resists with the same turning moment at every angle,
 * so the push is `kg`'s weight, the way the arm falls back. Plates on a horn resist with their weight times how far
 * out from the axle they hang, which changes as the arm turns: none with the horn straight above or below the axle,
 * and a push the other way once it has gone past.
 */
export function leverForce(lever: Lever, at: Vector3, kg: number, g: number, out: Vector3): Vector3 {
  a.set(lever.axis[0], lever.axis[1], lever.axis[2]).normalize();
  r.set(at.x - lever.pivot[0], at.y - lever.pivot[1], at.z - lever.pivot[2]);
  r.addScaledVector(a, -r.dot(a));
  const reach = r.lengthSq();
  out.crossVectors(a, r);
  if (reach < 1e-8) return out.set(0, -kg * g, 0);
  if (!lever.horn) return out.multiplyScalar((kg * g) / Math.sqrt(reach));
  const turn = leverAngle(lever.pivot, lever.axis, lever.horn.handle, [at.x, at.y, at.z]);
  h.set(lever.horn.at[0] - lever.pivot[0], lever.horn.at[1] - lever.pivot[1], lever.horn.at[2] - lever.pivot[2]).applyAxisAngle(a, turn);
  // The plates' turning moment about the axle, (h × down)·a, carried to the hand as a push along its arc.
  const moment = kg * g * (h.z * a.x - h.x * a.z);
  return out.multiplyScalar(moment / reach);
}
