import { Euler, Quaternion, Vector3 } from "three";
import { clamp, rad, type Vec3 } from "../math";
import { BACK_PAD, defineMachine, FEET, HANDS, PRESS_BACK_PAD, SEAT_PAD, slideY, specParam, type MachineSpec, type NodeState } from "./core";

export interface FlyState {
  /** How far each arm has turned from its bind position toward the middle (deg). */
  closeDeg: number;
  closeDegL?: number;
  closeDegR?: number;
}

/** The node turn of `angle` radians about a tilted axle, as the Euler XYZ offset nodes take. */
function turnAbout(axis: number[], angle: number): NodeState {
  const q = new Quaternion().setFromAxisAngle(new Vector3(axis[0], axis[1], axis[2]).normalize(), angle);
  const e = new Euler().setFromQuaternion(q, "XYZ");
  return { rotOffset: [e.x, e.y, e.z] as Vec3 };
}

/** arm_L closes turning negatively about its axle and arm_R positively, so the close range is arm_R's limits. */
const closeRange = (spec: MachineSpec): [number, number] => {
  const p = spec.anchors.pivots!.arm_R;
  return [(p.minAngleRad * 180) / Math.PI, (p.maxAngleRad * 180) / Math.PI];
};

function flyArms(id: string, lift: number, contacts: (p: string) => Record<string, Record<string, number>>) {
  return defineMachine<FlyState>({
    id,
    defaults: { closeDeg: 0 },
    normalize: (s, spec) => {
      const [lo, hi] = closeRange(spec);
      return {
        closeDeg: clamp(s.closeDeg, lo, hi),
        closeDegL: clamp(s.closeDegL ?? s.closeDeg, lo, hi),
        closeDegR: clamp(s.closeDegR ?? s.closeDeg, lo, hi),
      };
    },
    nodes(s, spec) {
      const l = rad(s.closeDegL ?? s.closeDeg);
      const r = rad(s.closeDegR ?? s.closeDeg);
      const pivots = spec.anchors.pivots!;
      return {
        arm_L: turnAbout(pivots.arm_L.axis, -l),
        arm_R: turnAbout(pivots.arm_R.axis, r),
        ...(spec.nodes.stack ? { stack: slideY(clamp((lift * (Math.max(0, l) + Math.max(0, r))) / 2, 0, specParam(spec, "stackTravel"))) } : {}),
      };
    },
    contacts,
    cameraHint: { view: "Front" },
  });
}

/**
 * Incline fly: the arms turn about axles along the 40° backrest through the lifter's shoulders. `closeDeg` 0 holds the
 * handles out to the sides in the backrest's plane, 90 over the chest. Plate horns sit 30° behind each handle.
 */
export const inclineFlyMachine = flyArms("incline-fly-machine", 0, (p) => ({
  [`${p}.back_pad`]: PRESS_BACK_PAD,
  [`${p}.seat_pad`]: SEAT_PAD,
  [`${p}.grip_`]: HANDS,
}));

/** Stack lift per radian of the standing pec fly's mean sweep. */
export const STANDING_FLY_LIFT = 0.24;

/**
 * Standing pec fly: axles along Z in front of the shoulders. `closeDeg` 0 holds the arms level out to the sides, about
 * 105 brings the handles together low in front of the hips.
 */
export const standingPecFlyMachine = flyArms("standing-pec-fly", STANDING_FLY_LIFT, (p) => ({
  [`${p}.footplate_box`]: FEET,
  [`${p}.grip_`]: HANDS,
}));

export type TallBackPadState = Record<never, never>;

/** A preacher stand tall enough for a standing lifter's upper back and upper arms; the pad leans back 10°. */
export const tallBackPadMachine = defineMachine<TallBackPadState>({
  id: "tall-back-pad",
  defaults: {},
  nodes: () => ({}),
  contacts: (p) => ({ [`${p}.back_pad`]: { ...BACK_PAD, upperarm_L: 0.03, upperarm_R: 0.03, forearm_L: 0.02, forearm_R: 0.02 } }),
  cameraHint: { view: "Side" },
});
