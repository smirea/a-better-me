import { Matrix4, Quaternion, Vector3 } from "three";
import { anchorPoint, type Body, type Frame, type Side } from "../body";
import type { Part, PropDef, PropState, TetherDef, TetherState } from "../equipment";
import { propPointWorld } from "../grasp";
import type { Vec3 } from "../math";
import { machineSpec } from "./core";

export const SMALL_PROPS = [
  "prop-gym-ring",
  "prop-suspension-handle",
  "prop-suspension-anchor",
  "prop-weighted-vest",
  "prop-ankle-weight",
  "prop-slider",
  "prop-bench-board-half",
  "prop-bench-board-1",
  "prop-bench-board-2",
  "prop-bench-board-3",
  "prop-bench-board-4",
  "prop-push-up-handle",
  "prop-battle-rope-end",
  "prop-band-grip",
  "prop-wrist-roller",
  "prop-wrist-roller-pin",
] as const;
export type SmallProp = (typeof SMALL_PROPS)[number];

/** One of the small canonical props, with the GLB's measured parts as its colliders. */
export function smallProp(id: string, glb: SmallProp, options: { colliders?: boolean } = {}): PropDef {
  const spec = machineSpec(glb);
  if (spec.kind !== "prop") throw new Error(`${glb} is not a prop`);
  const colliders: Part[] =
    options.colliders === false
      ? []
      : spec.parts.map((p) => ({
          id: `${id}.${p.id}`,
          shape: p.shape,
          size: p.size as Vec3,
          pos: p.pos as Vec3,
          quat: p.quat as [number, number, number, number],
          material: p.material as Part["material"],
          collide: p.collide,
        }));
  return { id, kind: "glb", glbId: `machines/${glb}`, colliders };
}

/** A stack of bench-press boards: "half" (3/4 in) or 1 to 4 boards of 1.5 in. */
export const benchBoardProp = (id: string, boards: "half" | 1 | 2 | 3 | 4): PropDef => smallProp(id, `prop-bench-board-${boards}`);

/** A point of a small prop in its own frame (`eye`, `touch`, `rope`...). */
export function smallPropPoint(glb: SmallProp, name: string): Vec3 {
  const p = machineSpec(glb).anchors.points?.[name];
  if (!p) throw new Error(`${glb} has no point "${name}"`);
  return p.pos as Vec3;
}

const jointState = (body: Body, frame: Frame, joint: string, offset: Vec3 = [0, 0, 0]): PropState => {
  const i = body.index[joint];
  if (i === undefined) throw new Error(`no joint ${joint}`);
  const q = frame.rot[i];
  const at = new Vector3(...offset).applyQuaternion(q).add(frame.pos[i]);
  return { pos: [at.x, at.y, at.z], quat: [q.x, q.y, q.z, q.w] };
};

/** The weighted vest rides the thoracic joint: it is modelled in that joint's frame on the lifter's chest and back. */
export const weightedVestState = (body: Body, frame: Frame): PropState => jointState(body, frame, "thoracic");

/** An ankle weight round the lower shin, just above the ankle, riding the knee joint's frame. */
export function ankleWeightState(body: Body, frame: Frame, side: Side): PropState {
  const below = machineSpec("prop-ankle-weight").params.kneeOffset as number;
  return jointState(body, frame, `knee_${side}`, [0, below, 0]);
}

/**
 * A strap hanging from a fixed point (a pull-up bar, a ceiling beam) to a hanging prop's eye: a gymnastic ring, a
 * suspension trainer's anchor. Return `state` from the exercise's `tetherState` with the prop's state for the frame.
 * Straps don't stretch: keep the eye a strap's length from `top` with `strapGoal`.
 */
export function hangingStrap(id: string, prop: PropDef, top: Vec3): { def: TetherDef; state: (prop: PropState) => TetherState } {
  if (prop.kind !== "glb") throw new Error(`hangingStrap ${id}: ${prop.id} is not a canonical prop`);
  const eye = machineSpec(prop.glbId.replace(/^machines\//, "")).anchors.points?.eye;
  if (!eye) throw new Error(`hangingStrap ${id}: ${prop.glbId} has no eye`);
  return {
    def: { id, kind: "cable", radius: 0.006, attach: { prop: prop.id } },
    state: (s) => {
      const p = propPointWorld(prop, s, eye.pos);
      return { points: [top, [p.x, p.y, p.z]] };
    },
  };
}

/** A strap from a prop's eye to a body anchor it is fixed to (a band's grip, an ankle strap). */
export function anchorStrap(id: string, from: () => Vec3, anchor: string, kind: TetherDef["kind"] = "cable"): {
  def: TetherDef;
  state: (body: Body, frame: Frame) => TetherState;
} {
  return {
    def: { id, kind, attach: { anchor } },
    state: (body, frame) => {
      const end = anchorPoint(body, frame, anchor);
      return { points: [from(), [end.x, end.y, end.z]] };
    },
  };
}

/** Rotation that turns the prop's local +Y onto `dir`, keeping its X as near `x` as it can. */
export function quatAlong(dir: Vec3, x: Vec3 = [1, 0, 0]): [number, number, number, number] {
  const y = new Vector3(...dir).normalize();
  const xx = new Vector3(...x);
  xx.addScaledVector(y, -xx.dot(y)).normalize();
  const q = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(xx, y, new Vector3().crossVectors(xx, y)));
  return [q.x, q.y, q.z, q.w];
}
