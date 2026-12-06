import { Quaternion, Vector3 } from "three";

const DOWN = new Vector3(0, -1, 0);
const dir = new Vector3();
const flat = new Vector3();
const cross = new Vector3();
const back = new Quaternion();
const relative = new Quaternion();

/**
 * The great circle an upper arm or thigh sweeps along, from the limb's turn against the trunk at the start of a
 * stretch of motion. A ball joint's own angles mix with one another as the limb travels (an arm pressing from beside
 * the chest to in front of it dips 13° in elevation while its elbow stays 13 cm below the shoulder), so the limb is
 * read the way a viewer sees it: how far it has swung along the circle, how far off the circle it sits, and how far
 * it has rolled about its own length beyond what swinging along the circle turns it.
 */
export interface LimbSweep {
  from: Vector3;
  normal: Vector3;
  start: Quaternion;
  /** True when the circle runs through the start and end directions, which lie at least `SWEEP_SPAN` apart. */
  swept: boolean;
}

/** Turns closer than this are no sweep: the limb is read against the farthest it gets instead. */
const SWEEP_SPAN = (10 * Math.PI) / 180;

/** The sweep through `turns`' first and last directions, or through the farthest one when the ends nearly agree. */
export function limbSweep(turns: Quaternion[]): LimbSweep {
  const from = DOWN.clone().applyQuaternion(turns[0]);
  let to = DOWN.clone().applyQuaternion(turns[turns.length - 1]);
  const swept = from.angleTo(to) >= SWEEP_SPAN;
  if (!swept)
    for (const turn of turns) {
      dir.copy(DOWN).applyQuaternion(turn);
      if (from.angleTo(dir) > from.angleTo(to)) to = dir.clone();
    }
  const normal = new Vector3().crossVectors(from, to);
  if (normal.lengthSq() < 1e-12) normal.set(1, 0, 0).cross(from);
  if (normal.lengthSq() < 1e-12) normal.set(0, 0, 1).cross(from);
  return { from, normal: normal.normalize(), start: turns[0].clone().invert(), swept };
}

/** Radians: `swing` along the sweep from its start, `off` it toward the normal, and `roll` about the limb's length. */
export function onSweep(sweep: LimbSweep, turn: Quaternion, out = { swing: 0, off: 0, roll: 0 }) {
  const { from, normal } = sweep;
  dir.copy(DOWN).applyQuaternion(turn);
  const along = dir.dot(normal);
  out.off = Math.asin(Math.max(-1, Math.min(1, along)));
  flat.copy(dir).addScaledVector(normal, -along);
  out.swing = Math.atan2(cross.crossVectors(from, flat).dot(normal), from.dot(flat));
  back.setFromAxisAngle(normal, -out.swing);
  relative.multiplyQuaternions(back, turn).multiply(sweep.start);
  const w = relative.w;
  const v = relative.x * from.x + relative.y * from.y + relative.z * from.z;
  let roll = 2 * Math.atan2(v, w);
  if (roll > Math.PI) roll -= 2 * Math.PI;
  if (roll < -Math.PI) roll += 2 * Math.PI;
  out.roll = roll;
  return out;
}
