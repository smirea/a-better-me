import { clamp, deg, rad } from "../math";
import { defineMachine, FEET, HANDS, rotX, SEAT_PAD, slideAlong, slideY, specParam, type MachineSpec } from "./core";

const limits = (spec: MachineSpec, pivot: string): [number, number] => {
  const p = spec.anchors.pivots![pivot];
  return [deg(p.minAngleRad), deg(p.maxAngleRad)];
};

const footBar = (spec: MachineSpec, offset: number) => {
  const r = spec.anchors.rails!.foot_bar;
  return clamp(offset, r.minTravel, r.maxTravel);
};

const CONTACTS = (p: string): Record<string, Record<string, number>> => ({
  [`${p}.seat_pad`]: SEAT_PAD,
  [`${p}.hip_pad`]: { pelvis: 0.03, abdomen: 0.02 },
  [`${p}.roller`]: { chest: 0.03, girdle: 0.03, abdomen: 0.02 },
  [`${p}.footplate`]: FEET,
});

export interface BackExtensionState {
  /**
   * The back roller's angle on the axle (deg, -25..45): 0 holds it upright behind the shoulders, negative swings it
   * back and down as the lifter extends, positive forward over the seat.
   */
  backDeg: number;
  /** Where the roller rests on the stack: the start setting (deg, -25..45). */
  backStartDeg: number;
  /** Foot bar fore-aft setting (m, -0.10..0.10, positive away from the seat). */
  footBar: number;
}

export interface BackCrunchState extends BackExtensionState {
  /** Mode: "extension" loads the back roller, "crunch" the front handle arms (the selector pin swaps which one). */
  mode: "extension" | "crunch";
  /** The front handle arms' angle on the same axle (deg, -20..50, positive pulls the handles forward and down). */
  handleDeg: number;
  /** Where the handle arms rest on the stack in crunch mode (deg, -20..50). */
  handleStartDeg: number;
}

/**
 * Pin-loaded seated back extension that converts to an ab crunch: one axle under the hip carries a back roller and,
 * as separate arms, two front handles. In extension mode the handle arms park forward and low beside the shins; in
 * crunch mode the roller parks back out of the way and the lifter pulls the handles down with a crunch.
 */
export const seatedBackExtensionMachine = defineMachine<BackCrunchState>({
  id: "seated-back-extension",
  defaults: { mode: "extension", backDeg: 30, backStartDeg: 30, handleDeg: 40, handleStartDeg: 0, footBar: 0 },
  normalize: (s, spec) => {
    const [blo, bhi] = limits(spec, "lever");
    const [hlo, hhi] = limits(spec, "handle_arm_L");
    if (s.mode !== "extension" && s.mode !== "crunch") throw new Error(`seated-back-extension: unknown mode "${s.mode}"`);
    return {
      mode: s.mode,
      backDeg: clamp(s.backDeg, blo, bhi),
      backStartDeg: clamp(s.backStartDeg, blo, bhi),
      handleDeg: clamp(s.handleDeg, hlo, hhi),
      handleStartDeg: clamp(s.handleStartDeg, hlo, hhi),
      footBar: footBar(spec, s.footBar),
    };
  },
  nodes: (s, spec) => {
    const travel = s.mode === "extension" ? Math.max(0, s.backStartDeg - s.backDeg) : Math.max(0, s.handleDeg - s.handleStartDeg);
    return {
      lever: rotX(rad(s.backDeg)),
      handle_arm_L: rotX(rad(s.handleDeg)),
      handle_arm_R: rotX(rad(s.handleDeg)),
      foot_bar: slideAlong([0, 0, 1], s.footBar),
      stack: slideY(clamp(specParam(spec, "stackLiftPerRad") * rad(travel), 0, specParam(spec, "stackTravel"))),
    };
  },
  contacts: (p) => ({ ...CONTACTS(p), [`${p}.grip_`]: HANDS }),
  cameraHint: { view: "Side" },
});

/** Plate-loaded seated back extension: the same seat, hip pad, roller lever and foot bar, with one horn and no handles. */
export const plateLoadedSeatedBackExtensionMachine = defineMachine<BackExtensionState>({
  id: "plate-loaded-seated-back-extension",
  defaults: { backDeg: 30, backStartDeg: 30, footBar: 0 },
  normalize: (s, spec) => {
    const [lo, hi] = limits(spec, "lever");
    return { backDeg: clamp(s.backDeg, lo, hi), backStartDeg: clamp(s.backStartDeg, lo, hi), footBar: footBar(spec, s.footBar) };
  },
  nodes: (s) => ({ lever: rotX(rad(s.backDeg)), foot_bar: slideAlong([0, 0, 1], s.footBar) }),
  contacts: CONTACTS,
  cameraHint: { view: "Side" },
});
