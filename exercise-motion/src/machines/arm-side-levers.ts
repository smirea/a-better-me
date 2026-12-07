import { ARMS, BACK_PAD, defineMachine, HANDS, SEAT_PAD, slideY } from "./core";
import { clampLever, leverNode, seatTravel, stackRise } from "./arm-levers";

export interface SideLeverState {
  /** Elbow bend (deg): 0 straight with the hands beside the hips. */
  bendDeg: number;
  /** Per arm, plate models only: the pin models join both arms on one cam. */
  bendDegL?: number;
  bendDegR?: number;
  /** Where the pins rest the arms (deg): 0 for the curl, bent (about 125) for the pushdown. */
  restDeg: number;
  seatOffset: number;
}

/**
 * Seated, upper arms by the sides against pads, the elbows on axles beside the hips (axis X, seat + 0.25 m). The curl
 * holds a bar underhand and lifts as the elbows bend; the pushdown holds neutral grips and lifts as they straighten.
 */
function sideLever(id: string, kind: "curl" | "pushdown", plate: boolean) {
  return defineMachine<SideLeverState>({
    id,
    defaults: { bendDeg: 0, restDeg: kind === "curl" ? 0 : 125, seatOffset: 0 },
    normalize: (s, spec) => {
      if (!plate && (s.bendDegL !== undefined || s.bendDegR !== undefined)) {
        throw new Error(`${id}: both arms ride one cam; drive bendDeg only`);
      }
      return {
        bendDeg: clampLever(spec, "arm_L", s.bendDeg),
        ...(plate
          ? { bendDegL: clampLever(spec, "arm_L", s.bendDegL ?? s.bendDeg), bendDegR: clampLever(spec, "arm_R", s.bendDegR ?? s.bendDeg) }
          : {}),
        restDeg: clampLever(spec, "arm_L", s.restDeg),
        seatOffset: seatTravel(spec, s.seatOffset),
      };
    },
    nodes: (s, spec) => {
      const l = s.bendDegL ?? s.bendDeg;
      const r = s.bendDegR ?? s.bendDeg;
      const away = kind === "curl" ? s.bendDeg - s.restDeg : s.restDeg - s.bendDeg;
      return {
        arm_L: leverNode(spec, "arm_L", l),
        arm_R: leverNode(spec, "arm_R", r),
        seat: slideY(s.seatOffset),
        ...(plate ? {} : { stack: slideY(stackRise(spec, away)) }),
      };
    },
    contacts: (p) => ({
      [`${p}.arm_pad_`]: ARMS,
      [`${p}.back_pad`]: BACK_PAD,
      [`${p}.seat_pad`]: SEAT_PAD,
      [`${p}.grip_`]: HANDS,
    }),
    cameraHint: { view: "Angle" },
  });
}

export const armSideCurlMachine = sideLever("arm-side-curl", "curl", false);
export const armSideCurlPlateMachine = sideLever("arm-side-curl-plate", "curl", true);
export const armTricepsPushdownMachine = sideLever("arm-triceps-pushdown", "pushdown", false);
export const armTricepsPushdownPlateMachine = sideLever("arm-triceps-pushdown-plate", "pushdown", true);
