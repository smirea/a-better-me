import type { Body, Frame } from "./body";
import type { PivotSpec } from "./contracts";
import type { LoadAttachment } from "./exercise";
import { gripAnchor, gripCenter, type Grasp } from "./grasp";
import { leverAngle } from "./lever-force";
import type { Vec3 } from "./math";

/**
 * A machine arm that follows the hand holding it, as the lat pulldown's stack follows its bar: the turn about the
 * arm's axle, in radians, that carries the handle from where it sits at bind round to the hand's grip centre. Drive
 * the arm with it and hold the handle with `holdGrasp`: the hand then sets how far the arm has turned and the grasp
 * keeps the hand on the handle's arc.
 */
export function handOnLever(body: Body, grasp: Grasp, pivot: PivotSpec, bindHandle: Vec3) {
  return (frame: Frame): number => {
    const c = gripCenter(body, frame, grasp.side, grasp.grip, grasp.handle.radius);
    return leverAngle(pivot.origin, pivot.axis, bindHandle, [c.x, c.y, c.z]);
  };
}

/**
 * What a hand on a lever's handle carries: `share` of the logged weight, pushing the hand along the handle's arc the
 * way the arm falls back. `falls` is +1 when the arm falls back by turning positively about its pivot's axis. A
 * hand that pushes the handle (`press`) leans on it; one that pulls it (`hang`) has to hold on.
 */
export function leverLoad(
  grasp: Grasp,
  share: number,
  pivot: PivotSpec,
  falls: 1 | -1,
  grip: "hang" | "press" = grasp.grip === "press" ? "press" : "hang",
): LoadAttachment {
  const a = pivot.axis;
  return {
    anchor: gripAnchor(grasp.grip, grasp.side),
    share,
    grip,
    lever: { pivot: pivot.origin, axis: [falls * a[0], falls * a[1], falls * a[2]] },
  };
}

/**
 * What a hand on a plate-loaded arm carries: `share` of the plates' weight, hung on the horn that sits at `horn` while
 * the handle sits at `handle` (both read from the same still machine). The push follows the plates' moment about the
 * axle as the arm turns, so it fades where the horn passes over the axle.
 */
export function hornLoad(
  grasp: Grasp,
  share: number,
  pivot: PivotSpec,
  horn: Vec3,
  handle: Vec3,
  grip: "hang" | "press" = grasp.grip === "press" ? "press" : "hang",
): LoadAttachment {
  return { anchor: gripAnchor(grasp.grip, grasp.side), share, grip, lever: { pivot: pivot.origin, axis: pivot.axis, horn: { at: horn, handle } } };
}
