import { Euler, Quaternion, Vector3 } from "three";
import { clamp, deg, rad } from "../math";
import { BACK_PAD, defineMachine, FEET, HANDS, type NodeState, type NodeStates, rotX, SEAT_PAD, slideAlong, specParam } from "./core";

export interface LegPress45State {
  /** Sled travel up the rail from the bottom stop (m, 0..0.62). */
  sledTravel: number;
  /** Backrest angle above level (deg, 30..50); 30 is the most reclined notch. */
  backDeg?: number;
  /** Safety stops engaged under the sled's bearings, catching it `safetyTravel` above the bottom stop. */
  safetyEngaged?: boolean;
}

const turnAbout = (axis: number[], angle: number): NodeState => {
  const q = new Quaternion().setFromAxisAngle(new Vector3(axis[0], axis[1], axis[2]).normalize(), angle);
  const e = new Euler().setFromQuaternion(q, "XYZ");
  return { rotOffset: [e.x, e.y, e.z] };
};

export const legPress45Machine = defineMachine<LegPress45State>({
  id: "leg-press-45",
  defaults: { sledTravel: 0.3 },
  normalize: (s, spec) => {
    const r = spec.anchors.rails!.sled;
    const p = spec.anchors.pivots!.back;
    const base = specParam(spec, "backDeg");
    return {
      ...s,
      sledTravel: clamp(s.sledTravel, r.minTravel, r.maxTravel),
      backDeg: clamp(s.backDeg ?? base, base + deg(p.minAngleRad), base + deg(p.maxAngleRad)),
    };
  },
  nodes: (s, spec) => {
    const nodes: NodeStates = { sled: slideAlong(spec.anchors.rails!.sled.dir, s.sledTravel) };
    // Only a changed setting gets a node state: under `drive` every listed node becomes a moving prop.
    const back = (s.backDeg ?? specParam(spec, "backDeg")) - specParam(spec, "backDeg");
    if (Math.abs(back) > 1e-9) nodes.back = rotX(rad(back));
    if (s.safetyEngaged) {
      for (const side of ["L", "R"] as const) {
        const p = spec.anchors.pivots![`stop_${side}`];
        nodes[`stop_${side}`] = turnAbout(p.axis, side === "L" ? p.minAngleRad : p.maxAngleRad);
      }
    }
    return nodes;
  },
  contacts: (p) => ({
    [`${p}.back_pad`]: BACK_PAD,
    [`${p}.seat_pad`]: SEAT_PAD,
    [`${p}.footplate`]: FEET,
    [`${p}.grip_`]: HANDS,
  }),
  cameraHint: { view: "Side" },
});
