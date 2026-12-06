import { Vector3 } from "three";
import { anchorPoint, centerOfMass, type Body } from "../body";
import type { Goal } from "../solver";

/** A point counts as on the floor this close to it, in metres, as the engine's standing balance counts a foot. */
const PLANTED = 0.03;

/**
 * Keeps the centre of mass over what of the body is on the floor, along the body (z), `margin` in from the ends of
 * the anchors resting on it: a lifter balanced on the buttocks in a V-up, or on the upper back in a candlestick, has
 * nothing else to hold the weight over. The engine only does this for a standing lifter.
 */
export function overFloorBase(body: Body, anchors: string[], margin = 0.02, weight = 300): Goal {
  const com = new Vector3();
  const p = new Vector3();
  return ({ frame, push }) => {
    centerOfMass(body, frame, com);
    let lo = Infinity;
    let hi = -Infinity;
    for (const name of anchors) {
      anchorPoint(body, frame, name, p);
      if (p.y > PLANTED) continue;
      lo = Math.min(lo, p.z);
      hi = Math.max(hi, p.z);
    }
    if (lo === Infinity) {
      push(0);
      return;
    }
    const mid = (lo + hi) / 2;
    const room = Math.max(0, (hi - lo) / 2 - margin);
    push(weight * (Math.max(0, com.z - mid - room) + Math.min(0, com.z - mid + room)));
  };
}
