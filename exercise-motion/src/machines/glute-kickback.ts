import { clamp, deg, rad } from "../math";
import { ARMS, defineMachine, FEET, HANDS, rotX, slideAlong, slideY, specParam, type MachineSpec } from "./core";

export interface GluteKickbackState {
  /** Arm swing from hanging straight down (deg); positive carries the foot bar or plate back (-Z) and up. */
  kickDeg: number;
  /** Foot bar or plate along the arm away from the axle (m, -0.10..0.10). */
  footOffset: number;
  /** Chest pad (standing pin) or knee pad (kneeling) along its rail (m); ignored where the model has neither. */
  padOffset: number;
}

/** Stack lift per radian of arm swing on the pin-loaded models. */
const CAM = 0.12;

const railTravel = (spec: MachineSpec, rail: string, t: number) => {
  const r = spec.anchors.rails![rail];
  return clamp(t, r.minTravel, r.maxTravel);
};

const TRUNK = { chest: 0.03, abdomen: 0.03, girdle: 0.02 };

function kickback(id: string, opts: { stack: boolean; padRail?: string; pads: Record<string, Record<string, number>> }) {
  return defineMachine<GluteKickbackState>({
    id,
    defaults: { kickDeg: 0, footOffset: 0, padOffset: 0 },
    normalize: (s, spec) => {
      const p = spec.anchors.pivots!.arm;
      return {
        kickDeg: clamp(s.kickDeg, deg(p.minAngleRad), deg(p.maxAngleRad)),
        footOffset: railTravel(spec, "foot", s.footOffset),
        padOffset: opts.padRail ? railTravel(spec, opts.padRail, s.padOffset) : 0,
      };
    },
    nodes: (s, spec) => ({
      arm: rotX(rad(s.kickDeg)),
      foot: slideAlong(spec.anchors.rails!.foot.dir, s.footOffset),
      ...(opts.padRail ? { [opts.padRail]: slideAlong(spec.anchors.rails![opts.padRail].dir, s.padOffset) } : {}),
      ...(opts.stack ? { stack: slideY(clamp(CAM * rad(Math.max(0, s.kickDeg)), 0, specParam(spec, "stackTravel"))) } : {}),
    }),
    contacts: (p) => ({
      ...Object.fromEntries(Object.entries(opts.pads).map(([part, allow]) => [`${p}.${part}`, allow])),
      [`${p}.grip_`]: HANDS,
    }),
    cameraHint: { view: "Side" },
  });
}

/** Standing pin-loaded kickback: chest on a 45-degree pad, the right sole pushing a foot bar on a pendulum arm. */
export const kickbackStandingMachine = kickback("kickback-standing", {
  stack: true,
  padRail: "chest_pad",
  pads: { foot_bar: FEET, chest_pad: TRUNK },
});

/** Standing plate-loaded kickback: trunk on a low pad, the right sole on a tall plate, a horn on the arm. */
export const kickbackStandingPlateMachine = kickback("kickback-standing-plate", {
  stack: false,
  pads: { foot_plate: FEET, trunk_pad: TRUNK },
});

const KNEELING = { knee_pad: { shank_L: 0.03, thigh_L: 0.03 }, torso_pad: TRUNK, forearm_pad_: ARMS };

/** Kneeling pin-loaded kickback: left knee on its pad, chest and forearms on pads, the right sole on a foot bar. */
export const kickbackKneelingMachine = kickback("kickback-kneeling", {
  stack: true,
  padRail: "knee_pad",
  pads: { ...KNEELING, foot_bar: FEET },
});

/** Kneeling plate-loaded kickback: as the pin model, with a tall foot plate and a horn on the arm. */
export const kickbackKneelingPlateMachine = kickback("kickback-kneeling-plate", {
  stack: false,
  padRail: "knee_pad",
  pads: { ...KNEELING, foot_plate: FEET },
});
