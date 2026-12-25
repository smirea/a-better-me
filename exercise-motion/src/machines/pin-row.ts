import { clamp, rad } from "../math";
import { defineMachine, FEET, HANDS, rotX, SEAT_PAD, slideY, specParam, THIGHS, type MachineSpec, pivotRange } from "./core";
import { leverPair } from "./lever-row";

/**
 * Metres of stack lift per radian of lever turn: each machine's handle radius, so the stack moves as far as the hands
 * along their arc and a hand on one lever pulls the stack's weight through it.
 */
export const PIN_ROW_LIFT = {
  "pin-row-machine": 0.65,
  "pin-row-high": 0.9,
  "pin-row-incline": 0.89,
  "pin-row-diverging": 1.0,
} as const;

const CHEST_PAD = { chest: 0.04, abdomen: 0.03, girdle: 0.03 };

/** One stack shared by both levers: it rises with their mean turn, so two hands each carry half its weight. */
const sharedStack = (id: keyof typeof PIN_ROW_LIFT) => (pull: { L: number; R: number }, spec: MachineSpec) => ({
  stack: slideY(clamp(PIN_ROW_LIFT[id] * rad(Math.max(0, (pull.L + pull.R) / 2)), 0, specParam(spec, "stackTravel"))),
});

export interface PinRowState {
  /** How far each lever has swung its handles back from full reach, in degrees (-10..50). */
  pullDeg: number;
  pullDegL?: number;
  pullDegR?: number;
  /** Seat height change from bind, in metres (-0.08..0.10). */
  seatOffset: number;
  /** Chest pad depth change from bind, in metres (-0.12..0.04): negative moves it toward the lifter. */
  chestPadOffset: number;
}

/** Chest-supported selectorized row: `row-machine`'s levers and grips on a stack, with a chest pad that slides in Z. */
export const pinRowMachine = defineMachine<PinRowState>({
  id: "pin-row-machine",
  defaults: { pullDeg: 0, seatOffset: 0, chestPadOffset: 0 },
  normalize: (s, spec) => {
    const [lo, hi] = pivotRange(spec, "lever_L", -1);
    const seat = spec.anchors.rails!.seat;
    const pad = spec.anchors.rails!.chest_pad;
    return {
      pullDeg: clamp(s.pullDeg, lo, hi),
      ...(s.pullDegL === undefined ? {} : { pullDegL: clamp(s.pullDegL, lo, hi) }),
      ...(s.pullDegR === undefined ? {} : { pullDegR: clamp(s.pullDegR, lo, hi) }),
      seatOffset: clamp(s.seatOffset, seat.minTravel, seat.maxTravel),
      chestPadOffset: clamp(s.chestPadOffset, pad.minTravel, pad.maxTravel),
    };
  },
  nodes: (s, spec) => {
    const pull = { L: s.pullDegL ?? s.pullDeg, R: s.pullDegR ?? s.pullDeg };
    return {
      lever_L: rotX(-rad(pull.L)),
      lever_R: rotX(-rad(pull.R)),
      seat: slideY(s.seatOffset),
      chest_pad: { posOffset: [0, 0, s.chestPadOffset] },
      ...sharedStack("pin-row-machine")(pull, spec),
    };
  },
  contacts: (p) => ({
    [`${p}.chest_pad`]: CHEST_PAD,
    [`${p}.seat_pad`]: SEAT_PAD,
    [`${p}.footplate`]: FEET,
    [`${p}.grip_`]: HANDS,
  }),
  cameraHint: { view: "Side" },
});

/** Selectorized high row: `lever-row-high`'s frame with a stack per arm, each lifting with its own lever. */
export const pinRowHighMachine = leverPair(
  "pin-row-high",
  -1,
  (p) => ({ [`${p}.chest_pad`]: CHEST_PAD, [`${p}.seat_pad`]: SEAT_PAD, [`${p}.thigh_pad`]: THIGHS, [`${p}.grip_`]: HANDS }),
  (pull, spec) => ({
    stack_L: slideY(clamp(PIN_ROW_LIFT["pin-row-high"] * rad(Math.max(0, pull.L)), 0, specParam(spec, "stackTravel"))),
    stack_R: slideY(clamp(PIN_ROW_LIFT["pin-row-high"] * rad(Math.max(0, pull.R)), 0, specParam(spec, "stackTravel"))),
  }),
);

/** Chest-supported incline row (a depiction of the Atlantis-type machine; see the doc): levers on front uprights. */
export const pinRowInclineMachine = leverPair(
  "pin-row-incline",
  1,
  (p) => ({ [`${p}.chest_pad`]: CHEST_PAD, [`${p}.footplate`]: FEET, [`${p}.grip_`]: HANDS }),
  sharedStack("pin-row-incline"),
);

/** Seated diverging row without chest support: arms hang from overhead axles tilted so the handles spread as they come back. */
export const pinRowDivergingMachine = leverPair(
  "pin-row-diverging",
  1,
  (p) => ({ [`${p}.seat_pad`]: SEAT_PAD, [`${p}.footplate_`]: FEET, [`${p}.grip_`]: HANDS }),
  sharedStack("pin-row-diverging"),
);
