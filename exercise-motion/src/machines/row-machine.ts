import { clamp, rad } from "../math";
import { defineMachine, HANDS, rotX, SEAT_PAD, slideY } from "./core";

export interface RowMachineState {
  /** How far each lever has swung its handles back from upright, in degrees (-30 reaching forward .. 30 drawn in). */
  pullDeg: number;
  pullDegL?: number;
  pullDegR?: number;
  /** Seat height change from bind, in metres (-0.08..0.10). */
  seatOffset: number;
}

export const rowMachine = defineMachine<RowMachineState>({
  id: "row-machine",
  defaults: { pullDeg: 0, seatOffset: 0 },
  normalize: (s) => ({
    pullDeg: clamp(s.pullDeg, -30, 30),
    pullDegL: clamp(s.pullDegL ?? s.pullDeg, -30, 30),
    pullDegR: clamp(s.pullDegR ?? s.pullDeg, -30, 30),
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
