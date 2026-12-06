import { Euler, Quaternion, Vector3 } from "three";
import { clamp, deg, rad } from "../math";
import {
  defineMachine,
  FEET,
  HANDS,
  SEAT_PAD,
  slideY,
  THIGHS,
  type Drive,
  type MachineInstance,
  type MachineSpec,
  type NodeState,
  type Placement,
} from "./core";

export interface LeverRowState {
  /** How far each lever has swung its handles from full reach toward the lifter, in degrees. */
  pullDeg: number;
  pullDegL?: number;
  pullDegR?: number;
  /** Seat height change from bind, in metres, inside the seat rail (models with a seat). */
  seatOffset: number;
  /** Thigh pad height change from bind, in metres (the high rows). */
  thighPadOffset: number;
}

/**
 * The pull range in degrees for a lever whose node turns by `sign` times the pull about its pivot anchor's axis: the
 * pivot's limits, read the pull's way round.
 */
export function pullRange(spec: MachineSpec, sign: 1 | -1, pivot = "lever_L"): [number, number] {
  const p = spec.anchors.pivots![pivot];
  const ends = [sign * deg(p.minAngleRad), sign * deg(p.maxAngleRad)];
  return [Math.min(...ends), Math.max(...ends)];
}

/** A node turned `angle` radians about `axis` (machine space), as the Euler offset the GLB node takes. */
export function turnAbout(axis: number[], angle: number): NodeState {
  const q = new Quaternion().setFromAxisAngle(new Vector3(axis[0], axis[1], axis[2]).normalize(), angle);
  const e = new Euler().setFromQuaternion(q, "XYZ");
  return { rotOffset: [e.x, e.y, e.z] };
}

const travel = (spec: MachineSpec, rail: string, v: number) => {
  const r = spec.anchors.rails?.[rail];
  return r ? clamp(v, r.minTravel, r.maxTravel) : 0;
};

/**
 * Two independent levers, `lever_L/R`, each turned `sign` times its pull about its own pivot anchor's axis, plus the
 * seat and thigh pad where the model has them. `extra` adds nodes that follow the levers (a stack).
 */
export function leverPair(
  id: string,
  sign: 1 | -1,
  contacts: (p: string) => Record<string, Record<string, number>>,
  extra?: (pull: { L: number; R: number }, spec: MachineSpec) => Record<string, NodeState>,
) {
  return defineMachine<LeverRowState>({
    id,
    defaults: { pullDeg: 0, seatOffset: 0, thighPadOffset: 0 },
    // Each lever follows `pullDeg` unless set on its own; resolving the two here would pin them against a drive that
    // moves `pullDeg` alone.
    normalize: (s, spec) => {
      const [lo, hi] = pullRange(spec, sign);
      return {
        pullDeg: clamp(s.pullDeg, lo, hi),
        ...(s.pullDegL === undefined ? {} : { pullDegL: clamp(s.pullDegL, lo, hi) }),
        ...(s.pullDegR === undefined ? {} : { pullDegR: clamp(s.pullDegR, lo, hi) }),
        seatOffset: travel(spec, "seat", s.seatOffset),
        thighPadOffset: travel(spec, "thigh_pad", s.thighPadOffset),
      };
    },
    nodes(s, spec) {
      const pull = { L: s.pullDegL ?? s.pullDeg, R: s.pullDegR ?? s.pullDeg };
      const pv = spec.anchors.pivots!;
      return {
        lever_L: turnAbout(pv.lever_L.axis, sign * rad(pull.L)),
        lever_R: turnAbout(pv.lever_R.axis, sign * rad(pull.R)),
        ...(spec.anchors.rails?.seat ? { seat: slideY(s.seatOffset) } : {}),
        ...(spec.anchors.rails?.thigh_pad ? { thigh_pad: slideY(s.thighPadOffset) } : {}),
        ...extra?.(pull, spec),
      };
    },
    contacts,
    cameraHint: { view: "Side" },
  });
}

const CHEST_PAD = { chest: 0.04, abdomen: 0.03, girdle: 0.03 };
const seated = (thighs: boolean) => (p: string) => ({
  [`${p}.chest_pad`]: CHEST_PAD,
  [`${p}.seat_pad`]: SEAT_PAD,
  [`${p}.grip_`]: HANDS,
  ...(thighs ? { [`${p}.thigh_pad`]: THIGHS } : {}),
});

/** Plate-loaded low row: arms hang from high front axles; the handles swing back and up (`pullDeg` 0..50). */
export const leverRowLowMachine = leverPair("lever-row-low", 1, seated(false));
/** Plate-loaded D.Y. row: arms hang forward from axles above the shoulders; the handles arc back and down to the hips. */
export const leverRowDyMachine = leverPair("lever-row-dy", 1, seated(false));
/** Plate-loaded high row: arms reach back over the lifter from axles in front at chest height; handles come down and back. */
export const leverRowHighMachine = leverPair("lever-row-high", -1, seated(true));
/** Standing bent-over iso-lateral row: levers pivot behind the heels, outside the feet; `pullDeg` lifts the handles off the stops. */
export const leverRowBentOverMachine = leverPair("lever-row-bent-over", -1, (p) => ({ [`${p}.platform`]: FEET, [`${p}.grip_`]: HANDS }));

const MODELS = {
  low: leverRowLowMachine,
  dy: leverRowDyMachine,
  high: leverRowHighMachine,
  "bent-over": leverRowBentOverMachine,
} as const;

/** The catalog's `lever-row` cluster: four machines with different pivots and handle paths, picked by `model`. */
export function leverRowMachine(
  options: Partial<LeverRowState> & Placement & { model: keyof typeof MODELS; drive?: Drive<LeverRowState> },
): MachineInstance<LeverRowState> {
  const { model, ...rest } = options;
  return MODELS[model](rest);
}
