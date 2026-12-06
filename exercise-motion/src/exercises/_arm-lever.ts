import { Vector3 } from "three";
import { SIDES, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { PivotSpec } from "../contracts";
import type { FormCheck, LoadAttachment } from "../exercise";
import type { Grasp } from "../grasp";
import { handOnLever, leverLoad } from "../levers";
import { deg } from "../math";
import { machineSpec, stackShare, type MachineInstance } from "../machines";
import { within, type Goal } from "../solver";

// oxlint-disable-next-line typescript/no-explicit-any -- each machine's own state stays behind its factory.
export type AnyMachine = MachineInstance<any>;

/**
 * The arm machines of `scripts/machines/defs/arm-machines.py` turn each lever positively the way the lifter first
 * moves it. `pivot` names each side's pivot. Both hands share one lever, or one cam, when the pivots share a name or
 * `shared` says so: the lever then follows their mean.
 */
export interface LeverRig {
  still: AnyMachine;
  pivot: Record<Side, string>;
  handle: Record<Side, string>;
  shared?: boolean;
}

const isShared = (rig: LeverRig) => rig.shared ?? rig.pivot.L === rig.pivot.R;

export const pivotOf = (rig: LeverRig, side: Side) => rig.still.pivots![rig.pivot[side]];

/** Each side's lever angle (deg) that keeps its handle in that hand, from the machine at rest. */
export function leverAngles(body: Body, rig: LeverRig): (frame: Frame) => Record<Side, number> {
  const [l, r] = SIDES.map((side) => handOnLever(body, rig.still.grasp(side, rig.handle[side]), pivotOf(rig, side), rig.still.handles![rig.handle[side]].pos));
  const shared = isShared(rig);
  return (frame) => {
    const a = deg(l(frame));
    const b = deg(r(frame));
    return shared ? { L: (a + b) / 2, R: (a + b) / 2 } : { L: a, R: b };
  };
}

/** How far a joint centre sits from a lever's axle line (m). */
export function offAxle(body: Body, frame: Frame, joint: string, pivot: PivotSpec) {
  const p = frame.pos[body.index[joint]].clone().sub(new Vector3(...pivot.origin));
  const axis = new Vector3(...pivot.axis).normalize();
  return p.addScaledVector(axis, -p.dot(axis)).length();
}

/** Each side's `joint` held on its lever's axle. */
export function holdOnAxle(body: Body, rig: LeverRig, joint: "elbow" | "shoulder", max = 0.012, weight = 600, sides: Side[] = SIDES): Goal[] {
  return sides.map((side) => within(({ frame }) => offAxle(body, frame, `${joint}_${side}`, pivotOf(rig, side)), 0, max, weight));
}

export function checkOnAxle(body: Body, rig: LeverRig, joint: "elbow" | "shoulder", cue: string, limitCm = 4, sides: Side[] = SIDES): FormCheck {
  const one = sides.length === 1;
  return {
    id: `${joint}s-on-axle`,
    label: `${joint === "elbow" ? "Elbow" : "Shoulder"}${one ? "" : "s"} in line with the lever${one ? "'s pivot" : "s' pivots"}`,
    cue,
    evaluate: (context) =>
      everyFrame(context, (frame) => Math.max(...sides.map((s) => offAxle(body, frame, `${joint}_${s}`, pivotOf(rig, s)))) * 100, limitCm, " cm from the axle"),
  };
}

/**
 * What each hand carries on a pin-loaded arm machine: the stack's share at the handle's reach, pushing the hand back
 * the way the lever falls. `falls` is -1 when the stack lifts as the lever turns positively.
 */
export function stackLoads(rig: LeverRig, machineId: string, grasps: Grasp[], reach: number, falls: 1 | -1, grip?: "hang" | "press"): LoadAttachment[] {
  const levers = isShared(rig) ? 2 : 1;
  const share = stackShare(machineSpec(machineId), reach, levers);
  return grasps.map((g) => leverLoad(g, share, pivotOf(rig, g.side), falls, grip));
}

/** A machine's handle reach (m) from its axle, as the still machine places them. */
export function handleReach(rig: LeverRig, side: Side) {
  const h = rig.still.handles![rig.handle[side]].pos;
  const p = pivotOf(rig, side);
  const v = new Vector3(h[0] - p.origin[0], h[1] - p.origin[1], h[2] - p.origin[2]);
  const axis = new Vector3(...p.axis).normalize();
  return v.addScaledVector(axis, -v.dot(axis)).length();
}
