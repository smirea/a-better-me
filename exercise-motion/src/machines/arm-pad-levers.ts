import { ARMS, defineMachine, HANDS, SEAT_PAD, slideY } from "./core";
import { clampLever, leverNode, seatTravel, stackRise } from "./arm-levers";

export interface PadLeverState {
  /** Elbow bend the handles hold, in degrees: 0 is straight elbows on the axle, about 135 fully bent. */
  curlDeg: number;
  /**
   * Where the selector pins rest the lever (deg). A curl rests at 0 and lifts the stack as it bends; an extension
   * rests bent (about 140) and lifts it as the elbows straighten.
   */
  restDeg: number;
  seatOffset: number;
}

/**
 * The pin-loaded pad-supported arm machines: the plate preacher's pad, axle and reach with a stack tower ahead of the
 * pad. The axle runs through the elbows 0.19 m down the pad from its top edge; `padAngleDeg` and `mode` are fixed
 * per model (`spec.params`).
 */
function padLever(id: string, restDeg: number) {
  return defineMachine<PadLeverState>({
    id,
    defaults: { curlDeg: 0, restDeg, seatOffset: 0 },
    normalize: (s, spec) => ({
      curlDeg: clampLever(spec, "lever", s.curlDeg),
      restDeg: clampLever(spec, "lever", s.restDeg),
      seatOffset: seatTravel(spec, s.seatOffset),
    }),
    nodes: (s, spec) => ({
      lever: leverNode(spec, "lever", s.curlDeg),
      seat: slideY(s.seatOffset),
      stack: slideY(stackRise(spec, spec.params.mode === "extension" ? s.restDeg - s.curlDeg : s.curlDeg - s.restDeg)),
    }),
    contacts: (p) => ({
      [`${p}.arm_pad`]: { ...ARMS, chest: 0.03, abdomen: 0.02 },
      [`${p}.seat_pad`]: SEAT_PAD,
      [`${p}.grip_`]: HANDS,
    }),
    cameraHint: { view: "Side" },
  });
}

/** Pin-loaded preacher curl: 45° pad, one bar with grips angled 20° (palms up and in). */
export const armPreacherCurlStackMachine = padLever("arm-preacher-curl-stack", 0);
/** Pin-loaded horizontal biceps curl: an 18° pad, the trunk upright, a straight bar. */
export const armHorizontalCurlMachine = padLever("arm-horizontal-curl", 0);
/** Pin-loaded triceps extension: a 35° pad, neutral grips, the stack rising as the elbows straighten. */
export const armTricepsExtensionMachine = padLever("arm-triceps-extension", 140);
