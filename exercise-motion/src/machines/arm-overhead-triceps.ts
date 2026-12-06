import { BACK_PAD, defineMachine, HANDS, SEAT_PAD, slideY, type NodeStates } from "./core";
import { clampLever, leverNode, seatTravel, stackRise } from "./arm-levers";

export interface OverheadTricepsState {
  /** Elbow bend (deg): 0 locked out overhead, 145 the stretch with the handles behind the head. */
  bendDeg: number;
  /** Per arm, plate model only. */
  bendDegL?: number;
  bendDegR?: number;
  /** Where the stack rests the lever (deg), pin model: the stretch. */
  restDeg: number;
  seatOffset: number;
}

/**
 * Seated overhead triceps extension: the elbows high beside the head on one axle (axis X) about 0.30 m above and
 * 0.07 m ahead of the shoulders. The pin model carries both grips on one lever; the plate model has an arm per side.
 */
function overhead(id: string, plate: boolean) {
  const lever = plate ? "arm_L" : "lever";
  return defineMachine<OverheadTricepsState>({
    id,
    defaults: { bendDeg: 0, restDeg: 145, seatOffset: 0 },
    normalize: (s, spec) => {
      if (!plate && (s.bendDegL !== undefined || s.bendDegR !== undefined)) throw new Error(`${id}: one lever carries both grips; drive bendDeg only`);
      return {
        bendDeg: clampLever(spec, lever, s.bendDeg),
        ...(plate ? { bendDegL: clampLever(spec, "arm_L", s.bendDegL ?? s.bendDeg), bendDegR: clampLever(spec, "arm_R", s.bendDegR ?? s.bendDeg) } : {}),
        restDeg: clampLever(spec, lever, s.restDeg),
        seatOffset: seatTravel(spec, s.seatOffset),
      };
    },
    nodes: (s, spec): NodeStates =>
      plate
        ? { arm_L: leverNode(spec, "arm_L", s.bendDegL ?? s.bendDeg), arm_R: leverNode(spec, "arm_R", s.bendDegR ?? s.bendDeg), seat: slideY(s.seatOffset) }
        : { lever: leverNode(spec, "lever", s.bendDeg), seat: slideY(s.seatOffset), stack: slideY(stackRise(spec, s.restDeg - s.bendDeg)) },
    contacts: (p) => ({ [`${p}.back_pad`]: BACK_PAD, [`${p}.seat_pad`]: SEAT_PAD, [`${p}.grip_`]: HANDS }),
    cameraHint: { view: "Angle" },
  });
}

export const armOverheadTricepsMachine = overhead("arm-overhead-triceps", false);
export const armOverheadTricepsPlateMachine = overhead("arm-overhead-triceps-plate", true);
