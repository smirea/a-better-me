import { Vector3 } from "three";
import { clamp, type Vec3 } from "../math";
import type { HandleTracker } from "./dual-adjustable-pulley";
import {
  defineMachine,
  FEET,
  machineSpec,
  SEAT_PAD,
  slideY,
  specParam,
  stackLift,
  THIGHS,
  type MachineInstance,
} from "./core";
import { turnAbout } from "./lever-pulldown";

export interface DualCableState {
  /** Weight-stack lift per side (m). */
  stackL: number;
  stackR: number;
  /** Pulley housing turn about its swivel axle (radians, ±60°). */
  swivelL: number;
  swivelR: number;
  /** Thigh roller height change from bind (m); the seated row has no roller and ignores it. */
  thighPadOffset: number;
}

type StationId = "dual-cable-lat-pulldown" | "dual-cable-seated-row";

const station = (id: StationId) =>
  defineMachine<DualCableState>({
    id,
    defaults: { stackL: 0, stackR: 0, swivelL: 0, swivelR: 0, thighPadOffset: 0 },
    normalize(s, spec) {
      const travel = specParam(spec, "stackTravel");
      const swivel = spec.anchors.pivots!.swivel_L;
      const pad = spec.anchors.rails?.thigh_pad;
      return {
        stackL: clamp(s.stackL, 0, travel),
        stackR: clamp(s.stackR, 0, travel),
        swivelL: clamp(s.swivelL, swivel.minAngleRad, swivel.maxAngleRad),
        swivelR: clamp(s.swivelR, swivel.minAngleRad, swivel.maxAngleRad),
        thighPadOffset: pad ? clamp(s.thighPadOffset, pad.minTravel, pad.maxTravel) : 0,
      };
    },
    nodes(s, spec) {
      const pivots = spec.anchors.pivots!;
      return {
        stack_L: slideY(s.stackL),
        stack_R: slideY(s.stackR),
        pulley_L: turnAbout(pivots.swivel_L.axis, s.swivelL),
        pulley_R: turnAbout(pivots.swivel_R.axis, s.swivelR),
        ...(spec.anchors.rails?.thigh_pad ? { thigh_pad: slideY(s.thighPadOffset) } : {}),
      };
    },
    contacts: (p) =>
      id === "dual-cable-lat-pulldown"
        ? { [`${p}.seat_pad`]: SEAT_PAD, [`${p}.thigh_pad`]: THIGHS }
        : { [`${p}.seat_pad`]: SEAT_PAD, [`${p}.footplate_`]: FEET },
    cameraHint: { view: id === "dual-cable-lat-pulldown" ? "Front" : "Side" },
  });

const builds = { "dual-cable-lat-pulldown": station("dual-cable-lat-pulldown"), "dual-cable-seated-row": station("dual-cable-seated-row") };
type Options = Parameters<(typeof builds)["dual-cable-lat-pulldown"]>[0] & { handles?: HandleTracker; restCable?: number };

/**
 * The turn about swivel `key`'s axle that points its pulley outlet at `hand`, measured in the world so it holds for any
 * placement. The outlet hangs off the axle, so the cable leaves along the line from the axle through the hand.
 */
export function swivelToward(machine: MachineInstance<DualCableState>, key: "L" | "R", hand: Vec3): number {
  const spec = machineSpec(machine.id);
  const pivot = spec.anchors.pivots![`swivel_${key}`];
  const rest = machine.at({ [`swivel${key}`]: 0 });
  const origin = new Vector3(...rest.pointAt(pivot.origin as Vec3));
  const axis = new Vector3(...rest.pointAt(pivot.origin.map((c, i) => c + pivot.axis[i]) as Vec3)).sub(origin).normalize();
  const flat = (p: Vec3) => {
    const d = new Vector3(...p).sub(origin);
    return d.sub(axis.clone().multiplyScalar(d.dot(axis)));
  };
  const out = flat(rest.pulleys![`pulley_${key}`].pos);
  const to = flat(hand);
  if (to.length() < 1e-6) return 0;
  return Math.atan2(out.clone().cross(to).dot(axis), out.dot(to));
}

function driven(id: StationId, options: Options): MachineInstance<DualCableState> {
  const build = builds[id];
  const { handles, restCable = 0.3, ...rest } = options;
  if (!handles) return build(rest);
  const probe = build(rest);
  const travel = specParam(machineSpec(id), "stackTravel");
  return build({
    ...rest,
    drive: (frame, extras, props) => {
      const h = handles(frame, extras, props);
      const out: Partial<DualCableState> = {};
      for (const side of ["L", "R"] as const) {
        const hand = h[side];
        if (!hand) continue;
        const swivel = swivelToward(probe, side, hand);
        const outlet = probe.at({ [`swivel${side}`]: swivel }).pulleys![`pulley_${side}`];
        out[`swivel${side}`] = swivel;
        out[`stack${side}`] = stackLift(outlet, hand, restCable, travel);
      }
      return out;
    },
  });
}

/** Two-cable lat pulldown: a stack and a swivel pulley per side over a lat-pulldown seat, a cable to each hand. */
export function dualCableLatPulldownMachine(options: Options = {}): MachineInstance<DualCableState> {
  return driven("dual-cable-lat-pulldown", options);
}

/** Two-cable seated row: a stack and a swivel pulley per side in front of a seated-row bench, a cable to each hand. */
export function dualCableSeatedRowMachine(options: Options = {}): MachineInstance<DualCableState> {
  return driven("dual-cable-seated-row", options);
}
