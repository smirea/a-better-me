import { ARMS, BACK_PAD, defineMachine, FEET, HANDS, SEAT_PAD, slideY } from "./core";
import { clampLever, leverNode, seatTravel, stackRise } from "./arm-levers";

export interface LateralRaiseState {
  /** How far each arm has risen from the rest stop (deg); the stop holds the upper arm 10-12° off the side. */
  raiseDeg: number;
  raiseDegL?: number;
  raiseDegR?: number;
}

const raiseNodes = (s: LateralRaiseState, spec: Parameters<typeof leverNode>[0], stack: boolean) => {
  const l = s.raiseDegL ?? s.raiseDeg;
  const r = s.raiseDegR ?? s.raiseDeg;
  return {
    arm_L: leverNode(spec, "arm_L", l),
    arm_R: leverNode(spec, "arm_R", r),
    ...(stack ? { stack: slideY(stackRise(spec, Math.max(0, l) + Math.max(0, r))) } : {}),
  };
};

const normalizeRaise = (s: LateralRaiseState, spec: Parameters<typeof leverNode>[0]): LateralRaiseState => ({
  raiseDeg: clampLever(spec, "arm_L", s.raiseDeg),
  raiseDegL: clampLever(spec, "arm_L", s.raiseDegL ?? s.raiseDeg),
  raiseDegR: clampLever(spec, "arm_R", s.raiseDegR ?? s.raiseDeg),
});

export interface SeatedLateralRaiseState extends LateralRaiseState {
  seatOffset: number;
}

/**
 * Seated lateral raise with the back to the machine: each lever turns about a fore-aft axle (square to the back pad)
 * through its shoulder, a roller pad on the outside of the arm just above the elbow and a short upright handle ahead
 * of it. The roller carries the load. The pin model's levers share one stack; the plate model reclines 25°.
 */
function seatedLateral(id: string, stack: boolean) {
  return defineMachine<SeatedLateralRaiseState>({
    id,
    defaults: { raiseDeg: 0, seatOffset: 0 },
    normalize: (s, spec) => ({ ...normalizeRaise(s, spec), seatOffset: seatTravel(spec, s.seatOffset) }),
    nodes: (s, spec) => ({ ...raiseNodes(s, spec, stack), seat: slideY(s.seatOffset) }),
    contacts: (p) => ({ [`${p}.arm_pad_`]: ARMS, [`${p}.back_pad`]: BACK_PAD, [`${p}.seat_pad`]: SEAT_PAD, [`${p}.grip_`]: HANDS }),
    cameraHint: { view: "Front" },
  });
}

export const armSeatedLateralRaiseMachine = seatedLateral("arm-seated-lateral-raise", true);
export const armSeatedLateralRaisePlateMachine = seatedLateral("arm-seated-lateral-raise-plate", false);

export interface StandingLateralRaiseState extends LateralRaiseState {
  /** Height of the foot plate's top (m), 0.10-0.25: 0.164 puts this lifter's shoulders on the axles. */
  footPlateY: number;
}

/**
 * Standing lateral raise facing the machine: two bent levers hang from hubs on fore-aft axles at 1.60 m, 0.36 m ahead
 * of the shoulders, with neutral handles in front of the thighs 0.655 m from the axles.
 */
function standingLateral(id: string, stack: boolean) {
  return defineMachine<StandingLateralRaiseState>({
    id,
    defaults: { raiseDeg: 0, footPlateY: 0.164 },
    normalize: (s, spec) => ({
      ...normalizeRaise(s, spec),
      footPlateY: (spec.params.footPlateY as number) + seatTravel(spec, s.footPlateY - (spec.params.footPlateY as number), "foot_plate"),
    }),
    nodes: (s, spec) => ({ ...raiseNodes(s, spec, stack), foot_plate: slideY(s.footPlateY - (spec.params.footPlateY as number)) }),
    contacts: (p) => ({ [`${p}.foot_plate`]: FEET, [`${p}.grip_`]: HANDS }),
    cameraHint: { view: "Back" },
  });
}

export const armStandingLateralRaiseMachine = standingLateral("arm-standing-lateral-raise", true);
export const armStandingLateralRaisePlateMachine = standingLateral("arm-standing-lateral-raise-plate", false);
