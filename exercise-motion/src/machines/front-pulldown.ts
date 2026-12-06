import { clamp, rad } from "../math";
import { defineMachine, HANDS, SEAT_PAD, slideAlong, slideY, specParam, THIGHS, turnAbout } from "./core";
import { leverTravel } from "./lever-pulldown";

export interface FrontPulldownState {
  /** How far both arms have turned down from the rest stop (deg, 0..90). */
  pullDeg: number;
  pullDegL?: number;
  pullDegR?: number;
  /** Seat height change from bind (m, -0.06..0.08). */
  seatOffset: number;
  /** Thigh roller height change from bind (m, -0.10..0.08). */
  thighPadOffset: number;
  /** Chest pad slide toward (+) the frame from bind (m, -0.06..0.12). */
  chestPadOffset: number;
}

/** Stack lift per radian of each arm's turn on the pin-loaded model, which has a stack per arm. */
const STACK_LIFT = 0.22;

function frontPulldown(id: string, stacks: boolean) {
  return defineMachine<FrontPulldownState>({
    id,
    defaults: { pullDeg: 0, seatOffset: 0, thighPadOffset: 0, chestPadOffset: 0 },
    normalize: (s, spec) => {
      const [lo, hi] = leverTravel(spec, "arm_L");
      const rails = spec.anchors.rails!;
      return {
        pullDeg: clamp(s.pullDeg, lo, hi),
        pullDegL: clamp(s.pullDegL ?? s.pullDeg, lo, hi),
        pullDegR: clamp(s.pullDegR ?? s.pullDeg, lo, hi),
        seatOffset: clamp(s.seatOffset, rails.seat.minTravel, rails.seat.maxTravel),
        thighPadOffset: clamp(s.thighPadOffset, rails.thigh_pad.minTravel, rails.thigh_pad.maxTravel),
        chestPadOffset: clamp(s.chestPadOffset, rails.chest_pad.minTravel, rails.chest_pad.maxTravel),
      };
    },
    nodes(s, spec) {
      const l = s.pullDegL ?? s.pullDeg;
      const r = s.pullDegR ?? s.pullDeg;
      const pivots = spec.anchors.pivots!;
      const travel = stacks ? specParam(spec, "stackTravel") : 0;
      return {
        arm_L: turnAbout(pivots.arm_L.axis, rad(l)),
        arm_R: turnAbout(pivots.arm_R.axis, rad(r)),
        seat: slideY(s.seatOffset),
        thigh_pad: slideY(s.thighPadOffset),
        chest_pad: slideAlong(spec.anchors.rails!.chest_pad.dir, s.chestPadOffset),
        ...(stacks
          ? {
              stack_L: slideY(clamp(STACK_LIFT * rad(l), 0, travel)),
              stack_R: slideY(clamp(STACK_LIFT * rad(r), 0, travel)),
            }
          : {}),
      };
    },
    contacts: (p) => ({
      [`${p}.seat_pad`]: SEAT_PAD,
      [`${p}.thigh_pad`]: THIGHS,
      [`${p}.chest_pad`]: { chest: 0.03, abdomen: 0.03, girdle: 0.02 },
      [`${p}.grip_`]: HANDS,
    }),
    cameraHint: { view: "Angle" },
  });
}

/** Pin-loaded chest-supported front pulldown: an arm and a stack per side, underhand handles. */
export const frontPulldownMachine = frontPulldown("front-pulldown", true);
/** Plate-loaded chest-supported front pulldown: the same arms, a plate horn on each. */
export const plateLoadedFrontPulldownMachine = frontPulldown("plate-loaded-front-pulldown", false);
