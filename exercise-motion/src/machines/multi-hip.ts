import { clamp, deg, rad } from "../math";
import { defineMachine, FEET, HANDS, rotX, slideAlong, slideY, specParam, THIGHS, type MachineSpec } from "./core";

export interface MultiHipState {
  /** Arm angle about the hub from hanging straight down (deg); positive swings the roller toward -Z. */
  armDeg: number;
  /** The start pin: the arm angle at which the stack starts to lift (deg). */
  startDeg: number;
  /** Which way the arm lifts the stack from `startDeg`: 1 toward positive `armDeg`, -1 toward negative. */
  resist: 1 | -1;
  /** Roller carriage along the arm away from the hub (m, -0.15..0.05 off the 0.40 m bind: arm length 0.25..0.45). */
  rollerOffset: number;
  /** Platform height above its bind (m, -0.06..0.10). */
  platformOffset: number;
}

/** Stack lift per radian the arm turns past its start pin (cam radius). */
const CAM = 0.1;

const railTravel = (spec: MachineSpec, rail: string, t: number) => {
  const r = spec.anchors.rails![rail];
  return clamp(t, r.minTravel, r.maxTravel);
};

/**
 * Multi-hip: one arm on a hub at the working hip's height, its roller pushed by the thigh forward (flexion), back
 * (extension), out (abduction) or in (adduction) depending on which way the lifter stands; see the station params.
 */
export const multiHipMachine = defineMachine<MultiHipState>({
  id: "multi-hip",
  defaults: { armDeg: 0, startDeg: 0, resist: 1, rollerOffset: 0, platformOffset: 0 },
  normalize: (s, spec) => {
    const p = spec.anchors.pivots!.arm;
    const lim = (a: number) => clamp(a, deg(p.minAngleRad), deg(p.maxAngleRad));
    return {
      armDeg: lim(s.armDeg),
      startDeg: lim(s.startDeg),
      resist: s.resist < 0 ? -1 : 1,
      rollerOffset: railTravel(spec, "roller", s.rollerOffset),
      platformOffset: railTravel(spec, "platform", s.platformOffset),
    };
  },
  nodes: (s, spec) => ({
    arm: rotX(rad(s.armDeg)),
    roller: slideAlong(spec.anchors.rails!.roller.dir, s.rollerOffset),
    platform: slideY(s.platformOffset),
    stack: slideY(clamp(CAM * Math.max(0, s.resist * rad(s.armDeg - s.startDeg)), 0, specParam(spec, "stackTravel"))),
  }),
  contacts: (p) => ({
    [`${p}.roller`]: { ...THIGHS, shank_L: 0.03, shank_R: 0.03 },
    [`${p}.platform`]: FEET,
    [`${p}.grip_`]: HANDS,
  }),
  cameraHint: { view: "Side" },
});
