import { clamp, deg, rad } from "../math";
import {
  defineMachine,
  FEET,
  HANDS,
  machineSpec,
  rotX,
  SHINS,
  slideY,
  specParam,
  THIGHS,
  type Drive,
  type MachineInstance,
  type MachineSpec,
  type NodeStates,
  type Placement,
} from "./core";

export interface AssistedDipChinState {
  /** Knee lever angle from level, in degrees (-27..27): positive raises the pad. */
  padDeg: number;
  /** How far each dip handle sits outward of its bind half-width of 0.275 m, in metres (-0.045..0.055). */
  dipOffset: number;
}

const kneeRange = (spec: MachineSpec): [number, number] => {
  const p = spec.anchors.pivots!.knee_lever;
  return [deg(p.minAngleRad), deg(p.maxAngleRad)];
};

/** Height of the knee pad's top at lever angle `padDeg`. The pad stays level, so its top is one height. */
export function assistPadTop(spec: MachineSpec, padDeg: number): number {
  const pivot = spec.anchors.pivots!.knee_lever.origin;
  return pivot[1] + specParam(spec, "padArm") * Math.sin(rad(padDeg)) + specParam(spec, "padRise");
}

/** The lever angle that puts the pad's top at `topY`, held inside the lever's stops. */
export function assistPadDeg(spec: MachineSpec, topY: number): number {
  const pivot = spec.anchors.pivots!.knee_lever.origin;
  const s = (topY - specParam(spec, "padRise") - pivot[1]) / specParam(spec, "padArm");
  const [lo, hi] = kneeRange(spec);
  return clamp(deg(Math.asin(clamp(s, -1, 1))), lo, hi);
}

function assisted(id: string, stack: boolean) {
  return defineMachine<AssistedDipChinState>({
    id,
    defaults: { padDeg: 0, dipOffset: 0 },
    normalize: (s, spec) => {
      const [lo, hi] = kneeRange(spec);
      const dip = spec.anchors.rails!.dip_L;
      return { padDeg: clamp(s.padDeg, lo, hi), dipOffset: clamp(s.dipOffset, dip.minTravel, dip.maxTravel) };
    },
    nodes(s, spec) {
      const a = rad(s.padDeg);
      // The counterweight pushes the pad up 1:1, so the stack rises as far as the knees press the pad below its top stop.
      const lift: NodeStates = stack
        ? { stack: slideY(clamp(assistPadTop(spec, kneeRange(spec)[1]) - assistPadTop(spec, s.padDeg), 0, specParam(spec, "stackTravel"))) }
        : {};
      return {
        knee_lever: rotX(a),
        knee_link: rotX(a),
        knee_pad: rotX(-a),
        dip_L: { posOffset: [s.dipOffset, 0, 0] },
        dip_R: { posOffset: [-s.dipOffset, 0, 0] },
        ...lift,
      };
    },
    contacts: (p) => ({
      [`${p}.knee_pad`]: { ...SHINS, ...THIGHS },
      [`${p}.grip_`]: HANDS,
      [`${p}.dip_bar_`]: HANDS,
      [`${p}.step_`]: FEET,
    }),
    cameraHint: { view: "Side" },
  });
}

const pinLoaded = assisted("assisted-dip-chin", true);
const plateLoaded = assisted("assisted-dip-chin-plate", false);

/**
 * Counterweighted dip/chin station with a knee pad. `loading` picks the stack or the single plate horn (the lifter-facing
 * anchors are identical). With `padTop` (the height the knees need the pad's top at, per frame), the lever follows the
 * knees, as the lat pulldown's stack follows its bar.
 */
export function assistedDipChinMachine(
  options: Partial<AssistedDipChinState> &
    Placement & { loading?: "stack" | "horn"; drive?: Drive<AssistedDipChinState>; padTop?: (...a: Parameters<Drive<AssistedDipChinState>>) => number } = {},
): MachineInstance<AssistedDipChinState> {
  const { loading = "stack", padTop, ...rest } = options;
  const build = loading === "stack" ? pinLoaded : plateLoaded;
  if (!padTop) return build(rest);
  const spec = machineSpec(loading === "stack" ? "assisted-dip-chin" : "assisted-dip-chin-plate");
  return build({ ...rest, drive: (f, e, p) => ({ ...rest.drive?.(f, e, p), padDeg: assistPadDeg(spec, padTop(f, e, p)) }) });
}
