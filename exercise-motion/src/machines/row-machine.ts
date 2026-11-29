import { clamp, rad } from "../math";
import { defineMachine, HANDS, rotX, SEAT_PAD, slideY } from "./core";

export interface RowMachineState {
  /** How far each lever has swung its handles back from full reach, in degrees (-10..50). */
  pullDeg: number;
  pullDegL?: number;
  pullDegR?: number;
  /** Seat height change from bind, in metres (-0.08..0.10). */
  seatOffset: number;
}

export const rowMachine = defineMachine<RowMachineState>({
  id: "row-machine",
  defaults: { pullDeg: 0, seatOffset: 0 },
  // Each lever follows `pullDeg` unless set on its own; resolving the two here would pin them against a drive that
  // moves `pullDeg` alone.
  normalize: (s) => ({
    pullDeg: clamp(s.pullDeg, -10, 50),
    ...(s.pullDegL === undefined ? {} : { pullDegL: clamp(s.pullDegL, -10, 50) }),
    ...(s.pullDegR === undefined ? {} : { pullDegR: clamp(s.pullDegR, -10, 50) }),
    seatOffset: clamp(s.seatOffset, -0.08, 0.1),
  }),
  nodes: (s) => ({
    lever_L: rotX(-rad(s.pullDegL ?? s.pullDeg)),
    lever_R: rotX(-rad(s.pullDegR ?? s.pullDeg)),
    seat: slideY(s.seatOffset),
  }),
  contacts: (p) => ({
    [`${p}.chest_pad`]: { chest: 0.04, abdomen: 0.03, girdle: 0.03 },
    [`${p}.seat_pad`]: SEAT_PAD,
    [`${p}.grip_`]: HANDS,
  }),
  cameraHint: { view: "Side" },
});
