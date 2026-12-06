import { ARMS, defineMachine, HANDS, SEAT_PAD, slideY } from "./core";
import { clampLever, leverNode, seatTravel, stackRise } from "./arm-levers";

export interface HighCurlState {
  /** Elbow bend of both arms (deg): 0 straight, 140 the stop. */
  curlDeg: number;
  curlDegL?: number;
  curlDegR?: number;
  seatOffset: number;
}

/**
 * Iso-lateral high biceps curl: the upper arms forward and out at 45° on two pads at shoulder height, each forearm on
 * its own lever whose axle is square to that upper arm through the elbow. The pin model lifts one stack per arm.
 */
function highCurl(id: string, stacks: boolean) {
  return defineMachine<HighCurlState>({
    id,
    defaults: { curlDeg: 0, seatOffset: 0 },
    normalize: (s, spec) => ({
      curlDeg: clampLever(spec, "arm_L", s.curlDeg),
      curlDegL: clampLever(spec, "arm_L", s.curlDegL ?? s.curlDeg),
      curlDegR: clampLever(spec, "arm_R", s.curlDegR ?? s.curlDeg),
      seatOffset: seatTravel(spec, s.seatOffset),
    }),
    nodes: (s, spec) => {
      const l = s.curlDegL ?? s.curlDeg;
      const r = s.curlDegR ?? s.curlDeg;
      return {
        arm_L: leverNode(spec, "arm_L", l),
        arm_R: leverNode(spec, "arm_R", r),
        seat: slideY(s.seatOffset),
        ...(stacks ? { stack_L: slideY(stackRise(spec, l)), stack_R: slideY(stackRise(spec, r)) } : {}),
      };
    },
    contacts: (p) => ({
      [`${p}.arm_pad_`]: ARMS,
      [`${p}.chest_pad`]: { chest: 0.03, abdomen: 0.03 },
      [`${p}.seat_pad`]: SEAT_PAD,
      [`${p}.grip_`]: HANDS,
    }),
    cameraHint: { view: "Angle" },
  });
}

export const armHighCurlMachine = highCurl("arm-high-curl", true);
export const armHighCurlPlateMachine = highCurl("arm-high-curl-plate", false);
