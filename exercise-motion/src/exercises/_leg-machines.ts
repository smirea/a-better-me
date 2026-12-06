import { Matrix4, Vector3 } from "three";
import { anchorPoint, worldPoint, type Body, type Frame } from "../body";
import type { Goal } from "../solver";

/** Where a machine node has moved to for a candidate pose. */
export type NodeMotion = (frame: Frame, q: Float64Array, body: Body, out: Matrix4) => Matrix4;

/** A carriage sliding `dir` by the first extra unknown, in metres. */
export const slideBy =
  (dir: number[]): NodeMotion =>
  (_frame, q, body, out) =>
    out.makeTranslation(dir[0] * q[body.dofCount], dir[1] * q[body.dofCount], dir[2] * q[body.dofCount]);

/**
 * How far a back pad has turned from bind (radians, positive X rotation) for a back lying flat on it: the line from
 * the sacrum to the upper back runs up the pad, so the pad turns as the trunk does. An arm that follows the trunk
 * this way stays on the lifter through the whole rep, where an arm angle interpolated on its own drifts off him.
 */
export function trunkTurn(body: Body, padUp: number[]): (frame: Frame) => number {
  const bind = Math.atan2(padUp[2], padUp[1]);
  return (frame) => {
    const a = anchorPoint(body, frame, "sacrum");
    const b = anchorPoint(body, frame, "upperBack");
    return Math.atan2(b.z - a.z, b.y - a.y) - bind;
  };
}

/** An arm turning about world X through `pivot` by `angle` (radians, positive X rotation). */
export function turnAbout(pivot: number[], angle: (frame: Frame) => number): NodeMotion {
  const to = new Matrix4();
  const back = new Matrix4().makeTranslation(-pivot[0], -pivot[1], -pivot[2]);
  const there = new Matrix4().makeTranslation(pivot[0], pivot[1], pivot[2]);
  return (frame, _q, _body, out) => out.copy(there).multiply(to.makeRotationX(angle(frame))).multiply(back);
}

/**
 * Rests a body anchor on a pad that rides a driven node. The engine carries feet and hands on moving equipment but not
 * the trunk's pad contacts yet, so the pad's plane is moved here by the same extra unknown that drives the node.
 */
export function restOnMovingPad(
  body: Body,
  anchor: string,
  surface: { origin: number[]; normal: number[] },
  motion: NodeMotion,
  weight = 38,
  sink = 0.008,
): Goal {
  const { joint, local } = body.anchors[anchor];
  const origin = new Vector3(...surface.origin);
  const normal = new Vector3(...surface.normal);
  const m = new Matrix4();
  const o = new Vector3();
  const n = new Vector3();
  const p = new Vector3();
  return ({ frame, q, push }) => {
    motion(frame, q, body, m);
    o.copy(origin).applyMatrix4(m);
    n.copy(normal).transformDirection(m);
    worldPoint(frame, joint, local, p);
    push(weight * (p.sub(o).dot(n) + sink));
  };
}

/** Back, sacrum and both shoulder tops on a back-and-shoulder-pad assembly that rides one node. */
export function rideBackAndShoulderPads(
  body: Body,
  surfaces: Record<string, { origin: number[]; normal: number[] }>,
  motion: NodeMotion,
): Goal[] {
  return [
    restOnMovingPad(body, "upperBack", surfaces.back, motion),
    restOnMovingPad(body, "sacrum", surfaces.back, motion),
    restOnMovingPad(body, "shoulderTop_L", surfaces.shoulder_L, motion, 40, 0.01),
    restOnMovingPad(body, "shoulderTop_R", surfaces.shoulder_R, motion, 40, 0.01),
  ];
}

/** Fists beside the head on handles that stand out from the shoulder pads, elbows out, as in a hack squat. */
export const HANDS_BY_HEAD = {
  "clavicle.elev": 8,
  "clavicle.prot": 0,
  "shoulder.elev": 85,
  "shoulder.plane": 10,
  "shoulder.twist": -70,
  "elbow.flex": 120,
  "forearm.pron": 0,
};
