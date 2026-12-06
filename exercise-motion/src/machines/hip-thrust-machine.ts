import { clamp, deg, rad } from "../math";
import { BACK_PAD, defineMachine, FEET, HANDS, rotX, SEAT_PAD, slideAlong, slideY, specParam, type MachineSpec } from "./core";

export interface HipThrustMachineState {
  /** Hip pad lever lift from bind (deg); positive raises the pad. */
  thrustDeg: number;
  /** Seat height off its bind (m); the Glute Drive has no seat and ignores it. */
  seatOffset: number;
  /** Back pad fore-aft off its bind along +Z (m). */
  backPadOffset: number;
}

/** Stack lift per radian of lever lift on the pin-loaded model (the pad travels about 0.55 m per radian). */
const STACK_PER_RAD = 0.5;

const railTravel = (spec: MachineSpec, rail: string, t: number) => {
  const r = spec.anchors.rails![rail];
  return clamp(t, r.minTravel, r.maxTravel);
};

const range = (lo: number, hi: number, sign: 1 | -1): [number, number] => {
  const ends = [sign * deg(lo), sign * deg(hi)];
  return [Math.min(...ends), Math.max(...ends)];
};

const HIP_PAD = { pelvis: 0.03, abdomen: 0.03, thigh_L: 0.03, thigh_R: 0.03, thighShaft_L: 0.03, thighShaft_R: 0.03 };

/** `sign`: which way about world X the lever node turns as the pad rises. */
function hipThrust(id: string, opts: { stack: boolean; seat: boolean; sign: 1 | -1 }) {
  return defineMachine<HipThrustMachineState>({
    id,
    defaults: { thrustDeg: 0, seatOffset: 0, backPadOffset: 0 },
    normalize: (s, spec) => {
      const p = spec.anchors.pivots!.lever;
      return {
        thrustDeg: clamp(s.thrustDeg, ...range(p.minAngleRad, p.maxAngleRad, opts.sign)),
        seatOffset: opts.seat ? railTravel(spec, "seat", s.seatOffset) : 0,
        backPadOffset: railTravel(spec, "back_pad", s.backPadOffset),
      };
    },
    nodes: (s, spec) => ({
      lever: rotX(opts.sign * rad(s.thrustDeg)),
      back_pad: slideAlong(spec.anchors.rails!.back_pad.dir, s.backPadOffset),
      ...(opts.seat ? { seat: slideY(s.seatOffset) } : {}),
      ...(opts.stack ? { stack: slideY(clamp(STACK_PER_RAD * rad(Math.max(0, s.thrustDeg)), 0, specParam(spec, "stackTravel"))) } : {}),
    }),
    contacts: (p) => ({
      [`${p}.back_pad`]: BACK_PAD,
      ...(opts.seat ? { [`${p}.seat_pad`]: SEAT_PAD } : {}),
      [`${p}.hip_pad`]: HIP_PAD,
      [`${p}.footplate`]: FEET,
      [`${p}.grip_`]: HANDS,
    }),
    cameraHint: { view: "Side" },
  });
}

/** Pin-loaded seated hip thrust: upper back on a bench edge, seat under the buttocks, a flat hip pad on arms from under the edge. */
export const hipThrustMachine = hipThrust("hip-thrust-machine", { stack: true, seat: true, sign: -1 });

/** Plate-loaded seated hip thrust: as the pin model, with a roller, horns beside the hips and safety stops. */
export const hipThrustMachinePlate = hipThrust("hip-thrust-machine-plate", { stack: false, seat: true, sign: -1 });

/** Glute Drive: a long back pad, no seat, a raised footplate, a roller on arms from axles under the pad's edge. */
export const gluteDriveMachine = hipThrust("glute-drive", { stack: false, seat: false, sign: -1 });
