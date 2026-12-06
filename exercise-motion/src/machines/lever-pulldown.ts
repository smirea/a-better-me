import { Euler, Quaternion, Vector3 } from "three";
import { clamp, deg, rad } from "../math";
import { defineMachine, HANDS, SEAT_PAD, slideY, specParam, THIGHS, type MachineSpec, type NodeState } from "./core";

/** A node turned `radians` about an axle of any direction through its pivot. */
export function turnAbout(axis: number[], radians: number): NodeState {
  const q = new Quaternion().setFromAxisAngle(new Vector3(axis[0], axis[1], axis[2]).normalize(), radians);
  const e = new Euler().setFromQuaternion(q, "XYZ");
  return { rotOffset: [e.x, e.y, e.z] };
}

/** An axle's travel in degrees from its rest stop, read off its pivot anchor. */
export function leverTravel(spec: MachineSpec, pivot: string): [number, number] {
  const p = spec.anchors.pivots![pivot];
  return [deg(p.minAngleRad), deg(p.maxAngleRad)];
}

export interface LeverPulldownState {
  /** How far both arms have turned down from the rest stop (deg, 0..75). */
  pullDeg: number;
  pullDegL?: number;
  pullDegR?: number;
  /** Seat height change from bind (m, -0.06..0.08). */
  seatOffset: number;
  /** Thigh roller height change from bind (m, -0.10..0.10). */
  thighPadOffset: number;
}

/** Stack lift per radian of the arms' mean turn on the pin-loaded model. */
const STACK_LIFT = 0.25;

function leverPulldown(id: string, stack: boolean) {
  return defineMachine<LeverPulldownState>({
    id,
    defaults: { pullDeg: 0, seatOffset: 0, thighPadOffset: 0 },
    normalize: (s, spec) => {
      const [lo, hi] = leverTravel(spec, "arm_L");
      const seat = spec.anchors.rails!.seat;
      const pad = spec.anchors.rails!.thigh_pad;
      return {
        pullDeg: clamp(s.pullDeg, lo, hi),
        pullDegL: clamp(s.pullDegL ?? s.pullDeg, lo, hi),
        pullDegR: clamp(s.pullDegR ?? s.pullDeg, lo, hi),
        seatOffset: clamp(s.seatOffset, seat.minTravel, seat.maxTravel),
        thighPadOffset: clamp(s.thighPadOffset, pad.minTravel, pad.maxTravel),
      };
    },
    nodes(s, spec) {
      const l = s.pullDegL ?? s.pullDeg;
      const r = s.pullDegR ?? s.pullDeg;
      const pivots = spec.anchors.pivots!;
      return {
        arm_L: turnAbout(pivots.arm_L.axis, rad(l)),
        arm_R: turnAbout(pivots.arm_R.axis, rad(r)),
        seat: slideY(s.seatOffset),
        thigh_pad: slideY(s.thighPadOffset),
        ...(stack ? { stack: slideY(clamp(STACK_LIFT * rad((l + r) / 2), 0, specParam(spec, "stackTravel"))) } : {}),
      };
    },
    contacts: (p) => ({ [`${p}.seat_pad`]: SEAT_PAD, [`${p}.thigh_pad`]: THIGHS, [`${p}.grip_`]: HANDS }),
    cameraHint: { view: "Angle" },
  });
}

/** Pin-loaded lever lat pulldown: two arms on axles in front at head height, one stack. */
export const leverPulldownMachine = leverPulldown("lever-pulldown", true);
/** Plate-loaded iso-lateral lat pulldown: the same arms, a plate horn on each. */
export const plateLoadedLeverPulldownMachine = leverPulldown("plate-loaded-lever-pulldown", false);
