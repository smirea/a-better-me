import { clamp, rad } from "../math";
import { BACK_PAD, defineMachine, HANDS, rotX, SEAT_PAD, SHINS, slideY, specParam, THIGHS } from "./core";

export interface SeatedLegCurlState {
  /** Lever swing from the bind pose toward knee flexion (deg, -30..110). The lever rests on its stop at -30 with the legs straight; the bind pose (0) leaves the knee about 24° bent. */
  curlDeg: number;
}

const CAM = 0.09;
const REST_DEG = -30;

export const seatedLegCurlMachine = defineMachine<SeatedLegCurlState>({
  id: "seated-leg-curl",
  defaults: { curlDeg: REST_DEG },
  normalize: (s) => ({ curlDeg: clamp(s.curlDeg, REST_DEG, 110) }),
  rest: { curlDeg: REST_DEG },
  nodes: (s, spec) => ({
    lever_arm: rotX(rad(s.curlDeg)),
    stack: slideY(clamp(CAM * rad(s.curlDeg - REST_DEG), 0, specParam(spec, "stackTravel"))),
  }),
  contacts: (p) => ({
    [`${p}.seat_pad`]: SEAT_PAD,
    [`${p}.back_pad`]: BACK_PAD,
    [`${p}.calf_pad`]: SHINS,
    [`${p}.thigh_pad`]: THIGHS,
    [`${p}.grip_`]: HANDS,
  }),
  cameraHint: { view: "Side" },
});
