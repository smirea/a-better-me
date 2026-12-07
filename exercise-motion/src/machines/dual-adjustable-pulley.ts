import type { Frame } from "../body";
import type { PropState } from "../equipment";
import { clamp, type Vec3 } from "../math";
import { defineMachine, HANDS, machineSpec, rotY, slideY, specParam, stackLift, swivelYaw, type MachineInstance } from "./core";

export interface DualAdjustablePulleyState {
  /**
   * Half the distance between the pulleys (dual adjustable pulley only): its columns slide from 0.80 (1.60 m apart)
   * in to 0.25, for pulleys near shoulder width (dual cable triceps press 0.25–0.30, shoulder press 0.45, a
   * dual-cable bar's 0.51).
   */
  halfWidth?: number;
  /** Cable exit height on both columns (m). */
  pulleyY: number;
  pulleyYL?: number;
  pulleyYR?: number;
  /** Weight-stack lift (m). */
  stackL: number;
  stackR: number;
  /** Swivel housing yaw from facing +Z (radians about +Y). */
  swivelL: number;
  swivelR: number;
}

/** The dual pulley and the crossover are the same two columns, the crossover's set a long wingspan apart. */
const rig = (id: "dual-adjustable-pulley" | "cable-crossover") => defineMachine<DualAdjustablePulleyState>({
  id,
  defaults: { pulleyY: 1.21, stackL: 0, stackR: 0, swivelL: 0, swivelR: 0 },
  normalize(s, spec) {
    const travel = specParam(spec, "stackTravel");
    const rail = spec.anchors.rails!.carriage_L;
    const bind = specParam(spec, "bindExitY");
    const y = (v: number) => clamp(v, bind + rail.minTravel, bind + rail.maxTravel);
    // Side heights stay unset unless given, so `.at({ pulleyY })` still moves both columns.
    return {
      ...s,
      pulleyY: y(s.pulleyY),
      ...(s.pulleyYL === undefined ? {} : { pulleyYL: y(s.pulleyYL) }),
      ...(s.pulleyYR === undefined ? {} : { pulleyYR: y(s.pulleyYR) }),
      stackL: clamp(s.stackL, 0, travel),
      stackR: clamp(s.stackR, 0, travel),
      ...(spec.nodes.column_L ? { halfWidth: clamp(s.halfWidth ?? specParam(spec, "halfWidth"), specParam(spec, "minHalfWidth"), specParam(spec, "halfWidth")) } : {}),
    };
  },
  nodes(s, spec) {
    const bind = specParam(spec, "bindExitY");
    const narrow = spec.nodes.column_L ? (s.halfWidth ?? specParam(spec, "halfWidth")) - specParam(spec, "halfWidth") : 0;
    return {
      ...(spec.nodes.column_L ? { column_L: { posOffset: [narrow, 0, 0] }, column_R: { posOffset: [-narrow, 0, 0] } } : {}),
      carriage_L: slideY((s.pulleyYL ?? s.pulleyY) - bind),
      carriage_R: slideY((s.pulleyYR ?? s.pulleyY) - bind),
      pulley_L: rotY(s.swivelL),
      pulley_R: rotY(s.swivelR),
      stack_L: slideY(s.stackL),
      stack_R: slideY(s.stackR),
    };
  },
  // Only the dual pulley carries a chin-up bar to hold.
  contacts: (p) => (id === "dual-adjustable-pulley" ? { [`${p}.grip_`]: HANDS } : {}),
});
const builds = { "dual-adjustable-pulley": rig("dual-adjustable-pulley"), "cable-crossover": rig("cable-crossover") };
type Build = (typeof builds)["dual-adjustable-pulley"];

export type HandleTracker = (frame: Frame, extras: number[], propStates: PropState[]) => { L?: Vec3; R?: Vec3 };

/**
 * Dual pulley whose swivels turn toward the handles and whose stacks lift with the cable paid out
 * past `restCable` (the cable length at the rep's start, measured from each exit).
 */
export function dualAdjustablePulleyMachine(options: RigOptions = {}): MachineInstance<DualAdjustablePulleyState> {
  return driven("dual-adjustable-pulley", options);
}

/** A gym cable crossover: the dual pulley's columns 3.4 m apart, wide enough for a fly's cables to clear the arms. */
export function cableCrossoverMachine(options: RigOptions = {}): MachineInstance<DualAdjustablePulleyState> {
  return driven("cable-crossover", options);
}

type RigOptions = Partial<DualAdjustablePulleyState> & Parameters<Build>[0] & { handles?: HandleTracker; restCable?: number };

function driven(id: keyof typeof builds, options: RigOptions): MachineInstance<DualAdjustablePulleyState> {
  const build = builds[id];
  const { handles, restCable = 0.3, ...rest } = options;
  if (!handles) return build(rest);
  const probe = build(rest);
  const travel = specParam(machineSpec(id), "stackTravel");
  return build({
    ...rest,
    drive: (frame, extras, props) => {
      const h = handles(frame, extras, props);
      const out: Partial<DualAdjustablePulleyState> = {};
      for (const side of ["L", "R"] as const) {
        const hand = h[side];
        if (!hand) continue;
        const swivel = swivelYaw(probe.at({ [`swivel${side}`]: 0 }), `pulley_${side}`, hand);
        const outlet = probe.at({ [`swivel${side}`]: swivel }).pulleys![`pulley_${side}`];
        out[`swivel${side}`] = swivel;
        out[`stack${side}`] = stackLift(outlet, hand, restCable, travel);
      }
      return out;
    },
  });
}

