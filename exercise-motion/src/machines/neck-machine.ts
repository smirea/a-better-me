import { clamp, deg, rad } from "../math";
import { defineMachine, HANDS, rotX, SEAT_PAD, slideAlong, specParam, type MachineSpec } from "./core";

export interface NeckMachineState {
  /** Which way the seat faces (deg about +Y): 0 faces the pad, 180 away from it, 90 the pad at his right temple. */
  seatYawDeg: number;
  /** Seat height change from bind (m): it brings the neck joint onto the axle. */
  seatOffset: number;
  /** The lever's turn from bind (deg): + raises the head pad toward the top of the head, − lowers it (-48..48). */
  leverDeg: number;
  /** Where the start pin stops the lever on its way up (deg): the stack rests there and lifts as the pad goes down. */
  startDeg: number;
  /** The pad's slide along the lever from bind (m): + moves it out from the axle to fit a longer reach. */
  padOffset: number;
}

const leverRange = (spec: MachineSpec): [number, number] => {
  const p = spec.anchors.pivots!.lever;
  return [-deg(p.maxAngleRad), -deg(p.minAngleRad)];
};

/** Stack lift per radian the pad is pushed down from the start pin. */
const NECK_CAM = 0.12;

function neck(id: string, pin: boolean) {
  return defineMachine<NeckMachineState>({
    id,
    defaults: { seatYawDeg: 0, seatOffset: 0, leverDeg: 0, startDeg: 48, padOffset: 0 },
    normalize: (s, spec) => {
      const [lo, hi] = leverRange(spec);
      const seat = spec.anchors.rails!.seat;
      const pad = spec.anchors.rails!.pad;
      const startDeg = clamp(s.startDeg, lo, hi);
      return {
        seatYawDeg: s.seatYawDeg,
        seatOffset: clamp(s.seatOffset, seat.minTravel, seat.maxTravel),
        startDeg,
        leverDeg: clamp(s.leverDeg, lo, startDeg),
        padOffset: clamp(s.padOffset, pad.minTravel, pad.maxTravel),
      };
    },
    nodes: (s, spec) => ({
      seat: { posOffset: [0, s.seatOffset, 0], rotOffset: [0, rad(s.seatYawDeg), 0] },
      lever: rotX(-rad(s.leverDeg)),
      pad: slideAlong(spec.anchors.rails!.pad.dir, s.padOffset),
      ...(pin ? { stack: { posOffset: [0, clamp(NECK_CAM * rad(s.startDeg - s.leverDeg), 0, specParam(spec, "stackTravel")), 0] } } : {}),
    }),
    contacts: (p) => ({
      [`${p}.seat_pad`]: SEAT_PAD,
      [`${p}.head_pad`]: { head: 0.025, neck: 0.02 },
      [`${p}.grip_`]: HANDS,
    }),
    cameraHint: { view: "Side" },
  });
}

/** Nautilus-style pin-loaded 4-way neck: the lever's axle runs through the seated lifter's neck joint. */
export const neckMachinePin = neck("neck-machine-pin", true);
/** Hammer-style plate-loaded 4-way neck: the same lever with a plate horn on a counter-arm. */
export const neckMachinePlate = neck("neck-machine-plate", false);
