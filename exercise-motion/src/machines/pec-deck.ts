import { clamp, rad } from "../math";
import { defineMachine, HANDS, PRESS_BACK_PAD, rotX, rotY, SEAT_PAD, slideY, specParam, type MachineSpec } from "./core";

export interface PecDeckState {
  /**
   * How far each arm has swung out from straight ahead of the pad (+Z), in degrees: about -17 brings the handles
   * together in front of a lifter sitting against the pad, 90 is the flye's T, and about 190 brings them together
   * in front of a lifter facing the pad.
   */
  openDeg: number;
  openDegL?: number;
  openDegR?: number;
  /** Where the selector pins stop the arms, the angle the stack rests at (deg). */
  restDeg: number;
  /** Seat height change from bind (m). */
  seatOffset: number;
}

/**
 * Stack lift per radian an arm turns away from its stop; the flyes size what each handle carries from it. On the
 * plate-loaded deck each arm lifts its own horn lever by the same amount, so one arm's share is this over its radius.
 */
export const PEC_DECK_LIFT = 0.24;

/**
 * The pec deck and its variants share one frame and one rig: `pec-deck` (vertical neutral grips), `pec-deck-overhand`
 * (overhand T-bars, `overhand_*` for the flye, `overhandRear_*` for the rear-delt flye), `pec-deck-arm-pads` (forearm
 * pads `arm_pad_*` with `pad_handle_*`), and `plate-loaded-pec-deck` (neutral grips, a horn lever per arm in place of
 * the stack).
 */
function pecDeck(id: string, armPads = false) {
  return defineMachine<PecDeckState>({
    id,
    defaults: { openDeg: 0, restDeg: 90, seatOffset: 0 },
    normalize: (s, spec) => {
      const p = spec.anchors.pivots!.arm_L;
      const [lo, hi] = [(p.minAngleRad * 180) / Math.PI, (p.maxAngleRad * 180) / Math.PI];
      const seat = spec.anchors.rails!.seat;
      return {
        openDeg: clamp(s.openDeg, lo, hi),
        openDegL: clamp(s.openDegL ?? s.openDeg, lo, hi),
        openDegR: clamp(s.openDegR ?? s.openDeg, lo, hi),
        restDeg: clamp(s.restDeg, lo, hi),
        seatOffset: clamp(s.seatOffset, seat.minTravel, seat.maxTravel),
      };
    },
    nodes(s, spec) {
      const l = s.openDegL ?? s.openDeg;
      const r = s.openDegR ?? s.openDeg;
      const awayL = Math.abs(rad(l - s.restDeg));
      const awayR = Math.abs(rad(r - s.restDeg));
      return {
        arm_L: rotY(rad(l)),
        arm_R: rotY(-rad(r)),
        seat: slideY(s.seatOffset),
        ...(spec.nodes.stack
          ? { stack: slideY(clamp((PEC_DECK_LIFT * (awayL + awayR)) / 2, 0, specParam(spec, "stackTravel"))) }
          : hornLevers(spec, awayL, awayR)),
      };
    },
    contacts: (p): Record<string, Record<string, number>> => ({
      [`${p}.back_pad`]: { ...PRESS_BACK_PAD, thigh_L: 0.02, thigh_R: 0.02 },
      [`${p}.seat_pad`]: SEAT_PAD,
      [`${p}.grip_`]: HANDS,
      ...(armPads ? { [`${p}.arm_pad_`]: { forearm_L: 0.03, forearm_R: 0.03, upperarm_L: 0.02, upperarm_R: 0.02, hand_L: 0.02, hand_R: 0.02 } } : {}),
    }),
    cameraHint: { view: "Angle" },
  });
}

/** Each arm's horn lever, raised so its horn lifts as far as the stack would for that arm alone. */
function hornLevers(spec: MachineSpec, awayL: number, awayR: number) {
  const lever = specParam(spec, "hornLever");
  const lift = specParam(spec, "hornLift");
  const max = spec.anchors.pivots!.horn_lever_L.maxAngleRad;
  return {
    horn_lever_L: rotX(clamp((lift * awayL) / lever, 0, max)),
    horn_lever_R: rotX(clamp((lift * awayR) / lever, 0, max)),
  };
}

export const pecDeckMachine = pecDeck("pec-deck");
export const pecDeckOverhandMachine = pecDeck("pec-deck-overhand");
export const pecDeckArmPadsMachine = pecDeck("pec-deck-arm-pads", true);
export const plateLoadedPecDeckMachine = pecDeck("plate-loaded-pec-deck");
