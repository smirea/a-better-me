import { Euler, Quaternion, Vector3 } from "three";
import { clamp, deg, rad } from "../math";
import { ARMS, BACK_PAD, defineMachine, FEET, HANDS, rotX, SEAT_PAD, SHINS, slideAlong, slideY, specParam, THIGHS, type MachineSpec } from "./core";

const limits = (spec: MachineSpec, pivot: string): [number, number] => {
  const p = spec.anchors.pivots![pivot];
  return [deg(p.minAngleRad), deg(p.maxAngleRad)];
};

const seatTravel = (spec: MachineSpec, offset: number) => {
  const r = spec.anchors.rails!.seat;
  return clamp(offset, r.minTravel, r.maxTravel);
};

/** Matches `ab-crunch-machine`: both share one frame, cam and stack. */
const CRUNCH_LIFT = 0.35;

export interface ChestPadCrunchState {
  /** How far the chest-pad arm has turned forward and down from bind (deg, -5..50). */
  crunchDeg: number;
  seatOffset: number;
}

const chestPadContacts = (p: string) => ({
  [`${p}.back_pad`]: BACK_PAD,
  [`${p}.seat_pad`]: SEAT_PAD,
  [`${p}.chest_pad`]: { chest: 0.03, girdle: 0.03, abdomen: 0.02 },
  [`${p}.grip_`]: HANDS,
});

/**
 * Pin-loaded ab crunch with a chest pad: the `ab-crunch-machine` frame and seat with a padded roller across the upper
 * chest instead of overhead handles; the hands hold grips hanging from the pad's crossbar.
 */
export const abCrunchChestPadMachine = defineMachine<ChestPadCrunchState>({
  id: "ab-crunch-chest-pad",
  defaults: { crunchDeg: 0, seatOffset: 0 },
  normalize: (s, spec) => {
    const [lo, hi] = limits(spec, "arm");
    return { crunchDeg: clamp(s.crunchDeg, lo, hi), seatOffset: seatTravel(spec, s.seatOffset) };
  },
  nodes: (s, spec) => ({
    arm: rotX(rad(s.crunchDeg)),
    seat: slideY(s.seatOffset),
    stack: slideY(clamp(CRUNCH_LIFT * rad(Math.max(0, s.crunchDeg)), 0, specParam(spec, "stackTravel"))),
  }),
  contacts: chestPadContacts,
  cameraHint: { view: "Side" },
});

/** Plate-loaded ab crunch with a chest pad: the same frame, arm and pad, with plate horns behind the axle. */
export const plateLoadedAbCrunchChestPadMachine = defineMachine<ChestPadCrunchState>({
  id: "plate-loaded-ab-crunch-chest-pad",
  defaults: { crunchDeg: 0, seatOffset: 0 },
  normalize: (s, spec) => {
    const [lo, hi] = limits(spec, "arm");
    return { crunchDeg: clamp(s.crunchDeg, lo, hi), seatOffset: seatTravel(spec, s.seatOffset) };
  },
  nodes: (s) => ({ arm: rotX(rad(s.crunchDeg)), seat: slideY(s.seatOffset) }),
  contacts: chestPadContacts,
  cameraHint: { view: "Side" },
});

export interface SeatLeverCrunchState {
  /** How far the seat lever has lifted the knees toward the chest (deg, -2..28). */
  liftDeg: number;
}

/**
 * Plate-loaded ab crunch with overhead handles: the back pad and handles are fixed and the seat, footplate and ankle
 * roller ride a lever pivoting under the front of the seat, so the crunch lifts the hips and knees toward the chest.
 */
export const plateLoadedAbCrunchMachine = defineMachine<SeatLeverCrunchState>({
  id: "plate-loaded-ab-crunch",
  defaults: { liftDeg: 0 },
  normalize: (s, spec) => {
    const [lo, hi] = limits(spec, "seat_lever");
    return { liftDeg: clamp(s.liftDeg, -hi, -lo) };
  },
  nodes: (s) => ({ seat_lever: rotX(-rad(s.liftDeg)) }),
  contacts: (p) => ({
    [`${p}.back_pad`]: BACK_PAD,
    [`${p}.seat_pad`]: SEAT_PAD,
    [`${p}.footplate`]: FEET,
    [`${p}.ankle_roller`]: { ...SHINS, foot_L: 0.02, foot_R: 0.02 },
    [`${p}.grip_`]: HANDS,
  }),
  cameraHint: { view: "Side" },
});

const KNEELING = { ...THIGHS, ...SHINS, foot_L: 0.02, foot_R: 0.02, toes_L: 0.02, toes_R: 0.02 };
const FOREARMS = { ...ARMS, chest: 0.02 };

export interface AbCoasterState {
  /** How far the knee carriage has travelled up its curved rails from the bottom (m, 0..travel ~0.45). */
  travel: number;
  /** How far the knee pad has swivelled on the carriage, toward the lifter's left (deg, -45..45), for obliques. */
  swivelDeg: number;
}

/**
 * Ab coaster: the lifter kneels on a pad that runs on a carriage along curved rails and props the forearms on fixed
 * pads in front, then pulls the knees up toward the chest; the pad can swivel on the carriage for an oblique rep.
 */
export const abCoasterMachine = defineMachine<AbCoasterState>({
  id: "ab-coaster",
  defaults: { travel: 0, swivelDeg: 0 },
  normalize: (s, spec) => {
    const [lo, hi] = limits(spec, "swivel");
    return { travel: clamp(s.travel, 0, specParam(spec, "travel")), swivelDeg: clamp(s.swivelDeg, lo, hi) };
  },
  nodes: (s, spec) => {
    const axis = new Vector3(...spec.anchors.pivots!.swivel.axis);
    const e = new Euler().setFromQuaternion(new Quaternion().setFromAxisAngle(axis, rad(s.swivelDeg)), "XYZ");
    return {
      carriage: rotX(-s.travel / specParam(spec, "arcRadius")),
      swivel: { rotOffset: [e.x, e.y, e.z] },
    };
  },
  contacts: (p) => ({ [`${p}.knee_pad`]: KNEELING, [`${p}.arm_pad_`]: FOREARMS, [`${p}.grip_`]: HANDS }),
  cameraHint: { view: "Side" },
});

export interface CoreTrainerState {
  /** How far the knee carriage has slid up the inclined rail from its bind point (m, 0..0.60). */
  travel: number;
}

/**
 * Incline sliding core trainer: a knee carriage on a straight rail inclined toward a fixed forearm pad and bar; the
 * lifter kneels on the carriage and pulls it up toward the pad, or pushes it back down for a rollout.
 */
export const slidingCoreTrainerMachine = defineMachine<CoreTrainerState>({
  id: "sliding-core-trainer",
  defaults: { travel: 0 },
  normalize: (s, spec) => {
    const r = spec.anchors.rails!.carriage;
    return { travel: clamp(s.travel, r.minTravel, r.maxTravel) };
  },
  nodes: (s, spec) => ({ carriage: slideAlong(spec.anchors.rails!.carriage.dir, s.travel) }),
  contacts: (p) => ({ [`${p}.knee_pad`]: KNEELING, [`${p}.arm_pad`]: FOREARMS, [`${p}.grip_`]: HANDS }),
  cameraHint: { view: "Side" },
});
