import { ARMS, BACK_PAD, defineMachine, HANDS, SEAT_PAD, slideY } from "./core";
import { clampLever, leverNode, seatTravel, stackRise } from "./arm-levers";

export interface PulloverState {
  /** How far the elbows have risen from by the sides (deg): 0 the end of the pull, 150 the stretch overhead. */
  raiseDeg: number;
  /** Where the stack rests the lever (deg, pin model): the stretch. */
  restDeg: number;
  seatOffset: number;
}

/**
 * Seated pullover: one U-shaped lever on an axle through both shoulders (axis X), with elbow pads 0.29 m out on the
 * backs of the upper arms and a bar 0.46 m out that the hands rest on. The pads carry the load.
 */
function pullover(id: string, stack: boolean) {
  return defineMachine<PulloverState>({
    id,
    defaults: { raiseDeg: 0, restDeg: 150, seatOffset: 0 },
    normalize: (s, spec) => ({
      raiseDeg: clampLever(spec, "lever", s.raiseDeg),
      restDeg: clampLever(spec, "lever", s.restDeg),
      seatOffset: seatTravel(spec, s.seatOffset),
    }),
    nodes: (s, spec) => ({
      lever: leverNode(spec, "lever", s.raiseDeg),
      seat: slideY(s.seatOffset),
      ...(stack ? { stack: slideY(stackRise(spec, s.restDeg - s.raiseDeg)) } : {}),
    }),
    contacts: (p) => ({ [`${p}.elbow_pad_`]: ARMS, [`${p}.back_pad`]: BACK_PAD, [`${p}.seat_pad`]: SEAT_PAD, [`${p}.grip_`]: HANDS }),
    cameraHint: { view: "Side" },
  });
}

export const armPulloverMachine = pullover("arm-pullover", true);
export const armPulloverPlateMachine = pullover("arm-pullover-plate", false);
