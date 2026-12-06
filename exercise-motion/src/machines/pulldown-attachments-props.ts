import { Quaternion, Vector3 } from "three";
import type { Body, Frame, Side } from "../body";
import type { PropDef, PropState } from "../equipment";
import { propPointWorld } from "../grasp";
import type { Vec3 } from "../math";
import { machineSpec } from "./core";
import { specColliders } from "./free-weights";

/** How far above the wrist joint a wrist cuff sits, on the forearm's axis. */
const WRIST_CUFF_UP = 0.05;

const q = new Quaternion();
const turn = new Quaternion();
const at = new Vector3();
const Y = new Vector3(0, 1, 0);

/**
 * A wrist cuff strapped 5 cm above the wrist of `side`, its D-ring on the palm side as the catalog asks, turning with
 * the forearm's pronation. The body has no `wristCuff_*` anchor yet; a cable load needs one to pull on the forearm.
 */
export function wristCuffState(body: Body, frame: Frame, side: Side): PropState {
  const s = side === "L" ? 1 : -1;
  const forearm = frame.rot[body.index[`forearm_${side}`]];
  at.set(0, WRIST_CUFF_UP, 0).applyQuaternion(forearm).add(frame.pos[body.index[`wrist_${side}`]]);
  q.copy(forearm).multiply(turn.setFromAxisAngle(Y, (-s * Math.PI) / 2));
  return { pos: [at.x, at.y, at.z], quat: [q.x, q.y, q.z, q.w] };
}

/** The dip belt worn on the hips: it is fitted to the skin round the pelvis joint, so it rides the pelvis frame. */
export function beltState(body: Body, frame: Frame): PropState {
  const p = frame.pos[body.index.pelvis];
  const r = frame.rot[body.index.pelvis];
  return { pos: [p.x, p.y, p.z], quat: [r.x, r.y, r.z, r.w] };
}

export function beltProp(id: string): PropDef {
  return { id, kind: "glb", glbId: "machines/prop-belt", colliders: specColliders("prop-belt", id) };
}

export function dualCableBarProp(id: string): PropDef {
  return { id, kind: "glb", glbId: "machines/prop-dual-cable-bar", colliders: specColliders("prop-dual-cable-bar", id) };
}

/** World position of one end eye of the dual cable bar, where that side's cable clips on. */
export function dualCableBarEyeAt(prop: PropDef, state: PropState, side: Side): Vec3 {
  const eye = machineSpec("prop-dual-cable-bar").anchors.points?.[`eye_${side}`];
  if (!eye) throw new Error(`prop-dual-cable-bar has no eye_${side}`);
  const p = propPointWorld(prop, state, eye.pos as Vec3);
  return [p.x, p.y, p.z];
}

/** World position of one front D-ring of the belt, where the chain clips on. */
export function beltRingAt(prop: PropDef, state: PropState, side: Side): Vec3 {
  const ring = machineSpec("prop-belt").anchors.points?.[`ring_${side}`];
  if (!ring) throw new Error(`prop-belt has no ring_${side}`);
  const p = propPointWorld(prop, state, ring.pos as Vec3);
  return [p.x, p.y, p.z];
}
