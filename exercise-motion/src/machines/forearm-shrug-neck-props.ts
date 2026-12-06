import { Quaternion, Vector3 } from "three";
import type { Body, Frame, Side } from "../body";
import { platesFor, type Part, type PropDef, type PropState } from "../equipment";
import type { Vec3 } from "../math";
import { machineSpec, specParam } from "./core";

function colliders(glb: string, propId: string): Part[] {
  return machineSpec(glb).parts.map((p) => ({
    id: `${propId}.${p.id}`,
    shape: p.shape,
    size: p.size as Vec3,
    pos: p.pos as Vec3,
    quat: p.quat as [number, number, number, number],
    material: p.material as Part["material"],
    collide: p.collide,
  }));
}

const glbProp = (glb: string) => (id: string): PropDef => ({ id, kind: "glb", glbId: `machines/${glb}`, colliders: colliders(glb, id) });

/** A torsion-spring hand gripper, held by its back handle (`propHandles("prop-hand-gripper").grip`). */
export const handGripperProp = glbProp("prop-hand-gripper");
/** A wrist roller: two Ø51 mm handles (`handle_L/R`) either side of the spool the strap winds on. */
export const wristRollerProp = glbProp("prop-wrist-roller");
/** The loading pin hung on the wrist roller's strap: plates sit flat on its flange. */
export const wristRollerPinProp = glbProp("prop-wrist-roller-pin");

/** The head harness, worn on the head; its state comes from `headHarnessState`. */
export function headHarnessProp(id: string): PropDef {
  return { id, kind: "glb", glbId: "machines/prop-head-harness", colliders: [] };
}

/** The harness rides the head: it is authored in the `neck` joint's frame, so it takes that joint's place and turn. */
export function headHarnessState(body: Body, frame: Frame): PropState {
  const i = body.index.neck;
  const p = frame.pos[i];
  const q = frame.rot[i];
  return { pos: [p.x, p.y, p.z], quat: [q.x, q.y, q.z, q.w] };
}

/** Where a chain or band clips onto the harness's D-ring on `side`, in the world, for the harness's state. */
export function harnessRing(state: PropState, side: Side): Vector3 {
  const ring = machineSpec("prop-head-harness").anchors.points![`ring_${side}`].pos as Vec3;
  return new Vector3(...ring).applyQuaternion(new Quaternion(...state.quat)).add(new Vector3(...state.pos));
}

/** The wrist roller's spool radius, where its strap leaves it. */
export const wristRollerSpool = () => specParam(machineSpec("prop-wrist-roller"), "spoolRadius");

/**
 * Where the strap leaves the spool toward `eye`: the tangent point on the spool's circle about its axis, on the side
 * `toward` (a world direction across the roller, e.g. toward the lifter for a curl's near-side strap).
 */
export function wristRollerStrapPoint(roller: PropState, eye: Vec3, toward: Vec3): Vector3 {
  const q = new Quaternion(...roller.quat);
  const c = new Vector3(...roller.pos);
  const axis = new Vector3(1, 0, 0).applyQuaternion(q);
  const r = wristRollerSpool();
  const d = new Vector3(...eye).sub(c);
  d.addScaledVector(axis, -d.dot(axis));
  const dist = d.length();
  if (dist <= r) throw new Error("wrist roller strap: the pin's eye is inside the spool");
  const along = d.clone().normalize();
  const across = axis.clone().cross(along).normalize();
  if (across.dot(new Vector3(...toward)) < 0) across.negate();
  const a = Math.acos(r / dist);
  return c.addScaledVector(along, r * Math.cos(a)).addScaledVector(across, r * Math.sin(a));
}

/** Plates stacked flat on the loading pin's flange, `kg` in all: list `props` and expand the pin's state with `states`. */
export function pinPlates(id: string, kg: number): { props: PropDef[]; states(pin: PropState): PropState[] } {
  const seat = machineSpec("prop-wrist-roller-pin").anchors.points!.plateSeat.pos as Vec3;
  const stack = platesFor(kg);
  const props: PropDef[] = [];
  const offsets: number[] = [];
  let y = seat[1];
  stack.forEach(([plateKg, , thickness], n) => {
    const glb = `prop-plate-${String(plateKg).replace(".", "_")}`;
    machineSpec(glb);
    props.push({ id: `${id}.${n}`, kind: "glb", glbId: `machines/${glb}`, colliders: [] });
    offsets.push(y + thickness / 2);
    y += thickness + 0.002;
  });
  // A plate's disc axis is its local X: stand it on the pin's Y.
  const flat = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), Math.PI / 2);
  return {
    props,
    states: (pin) => {
      const q = new Quaternion(...pin.quat);
      const quat = q.clone().multiply(flat);
      return offsets.map((oy) => {
        const p = new Vector3(0, oy, 0).applyQuaternion(q).add(new Vector3(...pin.pos));
        return { pos: [p.x, p.y, p.z], quat: [quat.x, quat.y, quat.z, quat.w] };
      });
    },
  };
}
