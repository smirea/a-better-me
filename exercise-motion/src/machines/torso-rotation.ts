import { clamp, deg, rad } from "../math";
import { ARMS, defineMachine, FEET, HANDS, rotX, rotY, SEAT_PAD, SHINS, slideY, specParam, THIGHS, type MachineSpec } from "./core";

/** A pivot's limits in degrees. */
const limits = (spec: MachineSpec, pivot: string): [number, number] => {
  const p = spec.anchors.pivots![pivot];
  return [deg(p.minAngleRad), deg(p.maxAngleRad)];
};

/**
 * A rotation machine's stack rests on its pin with the part at `startDeg` and rises by `stackLiftPerRad` (the cam)
 * for every radian it turns away from there, either way.
 */
const rotationLift = (spec: MachineSpec, turnDeg: number, startDeg: number) =>
  clamp(specParam(spec, "stackLiftPerRad") * Math.abs(rad(turnDeg - startDeg)), 0, specParam(spec, "stackTravel"));

const seatTravel = (spec: MachineSpec, offset: number) => {
  const r = spec.anchors.rails!.seat;
  return clamp(offset, r.minTravel, r.maxTravel);
};

const KNEES = { ...THIGHS, ...SHINS };
const CHEST = { chest: 0.03, abdomen: 0.02, girdle: 0.02 };

export interface TorsoTurnState {
  /** How far the turning part has turned from straight ahead, toward the lifter's left (deg, -60..60). */
  turnDeg: number;
  /** The start setting: where the selector pin holds the turning part and the stack rests (deg, -60..60). */
  startDeg: number;
}

export interface SeatedTorsoTurnState extends TorsoTurnState {
  /** Seat height change from bind (m, 0..0.12); the knee pads and footplate ride the seat. */
  seatOffset: number;
}

/**
 * Upper torso rotation with a chest pad: the pad and its handles hang from a bearing over the head on the spine's
 * vertical axis and turn with the chest, while the knees, seat and feet hold the pelvis still.
 */
export const torsoRotationChestPadMachine = defineMachine<SeatedTorsoTurnState>({
  id: "torso-rotation-chest-pad",
  defaults: { turnDeg: 0, startDeg: 40, seatOffset: 0 },
  normalize: (s, spec) => {
    const [lo, hi] = limits(spec, "column");
    return { turnDeg: clamp(s.turnDeg, lo, hi), startDeg: clamp(s.startDeg, lo, hi), seatOffset: seatTravel(spec, s.seatOffset) };
  },
  nodes: (s, spec) => ({
    column: rotY(rad(s.turnDeg)),
    seat: slideY(s.seatOffset),
    stack: slideY(rotationLift(spec, s.turnDeg, s.startDeg)),
  }),
  contacts: (p) => ({
    [`${p}.chest_pad`]: CHEST,
    [`${p}.seat_pad`]: SEAT_PAD,
    [`${p}.knee_pad_`]: KNEES,
    [`${p}.footplate`]: FEET,
    [`${p}.grip_`]: HANDS,
  }),
  cameraHint: { view: "Angle" },
});

/**
 * Upper torso rotation with arm pads: two upright padded rollers on a frame that turns about the spine's vertical
 * axis; the lifter spreads his arms round their outsides and holds the handles in front. The seat is fixed.
 */
export const torsoRotationArmPadsMachine = defineMachine<TorsoTurnState>({
  id: "torso-rotation-arm-pads",
  defaults: { turnDeg: 0, startDeg: 40 },
  normalize: (s, spec) => {
    const [lo, hi] = limits(spec, "frame");
    return { turnDeg: clamp(s.turnDeg, lo, hi), startDeg: clamp(s.startDeg, lo, hi) };
  },
  nodes: (s, spec) => ({ frame: rotY(rad(s.turnDeg)), stack: slideY(rotationLift(spec, s.turnDeg, s.startDeg)) }),
  contacts: (p) => ({
    [`${p}.arm_pad_`]: ARMS,
    [`${p}.seat_pad`]: SEAT_PAD,
    [`${p}.knee_pad_`]: KNEES,
    [`${p}.footplate`]: FEET,
    [`${p}.grip_`]: HANDS,
  }),
  cameraHint: { view: "Angle" },
});

/**
 * Seated lower torso rotation: the seat, knee pads and footplate turn on a turntable under the spine while the chest
 * pad and its handles stay fixed in front of the chest.
 */
export const torsoRotationSeatedLowerMachine = defineMachine<SeatedTorsoTurnState>({
  id: "torso-rotation-seated-lower",
  defaults: { turnDeg: 0, startDeg: -40, seatOffset: 0 },
  normalize: (s, spec) => {
    const [lo, hi] = limits(spec, "turntable");
    return { turnDeg: clamp(s.turnDeg, lo, hi), startDeg: clamp(s.startDeg, lo, hi), seatOffset: seatTravel(spec, s.seatOffset) };
  },
  nodes: (s, spec) => ({
    turntable: rotY(rad(s.turnDeg)),
    seat: slideY(s.seatOffset),
    stack: slideY(rotationLift(spec, s.turnDeg, s.startDeg)),
  }),
  contacts: (p) => ({
    [`${p}.chest_pad`]: CHEST,
    [`${p}.seat_pad`]: SEAT_PAD,
    [`${p}.knee_pad_`]: KNEES,
    [`${p}.footplate`]: FEET,
    [`${p}.grip_`]: HANDS,
  }),
  cameraHint: { view: "Angle" },
});

export interface KneelingTorsoTurnState extends TorsoTurnState {
  /** Chest pad height change from bind (m, -0.13..0.12: the pad's centre from 1.00 to 1.25 m). */
  padOffset: number;
}

/**
 * Kneeling lower torso rotation: the shin and thigh pads turn on a turntable under the spine; the chest pad and its
 * handles slide up and down a fixed column in front and stay put through the rep.
 */
export const torsoRotationKneelingMachine = defineMachine<KneelingTorsoTurnState>({
  id: "torso-rotation-kneeling",
  defaults: { turnDeg: 0, startDeg: -40, padOffset: 0 },
  normalize: (s, spec) => {
    const [lo, hi] = limits(spec, "turntable");
    const r = spec.anchors.rails!.chest_pad;
    return { turnDeg: clamp(s.turnDeg, lo, hi), startDeg: clamp(s.startDeg, lo, hi), padOffset: clamp(s.padOffset, r.minTravel, r.maxTravel) };
  },
  nodes: (s, spec) => ({
    turntable: rotY(rad(s.turnDeg)),
    chest_pad: slideY(s.padOffset),
    stack: slideY(rotationLift(spec, s.turnDeg, s.startDeg)),
  }),
  contacts: (p) => ({
    [`${p}.chest_pad`]: CHEST,
    [`${p}.shin_pad`]: { ...SHINS, foot_L: 0.02, foot_R: 0.02 },
    [`${p}.thigh_pad`]: THIGHS,
    [`${p}.grip_`]: HANDS,
  }),
  cameraHint: { view: "Angle" },
});

export interface ComboTwistState {
  /** How far each arm has swung its handle forward from upright (deg, -35..35). */
  armDegL: number;
  armDegR: number;
}

/**
 * Plate-loaded combo twist: two independent arms on low pivots either side of a standing platform, each with an
 * upright handle at chest height and a plate horn on a pendulum under its pivot, so the plates resist an arm's swing
 * either way from upright.
 */
export const torsoRotationComboTwistMachine = defineMachine<ComboTwistState>({
  id: "torso-rotation-combo-twist",
  defaults: { armDegL: 0, armDegR: 0 },
  normalize: (s, spec) => {
    const [lo, hi] = limits(spec, "arm_L");
    return { armDegL: clamp(s.armDegL, lo, hi), armDegR: clamp(s.armDegR, lo, hi) };
  },
  nodes: (s) => ({ arm_L: rotX(rad(s.armDegL)), arm_R: rotX(rad(s.armDegR)) }),
  contacts: (p) => ({ [`${p}.platform`]: FEET, [`${p}.grip_`]: HANDS }),
  cameraHint: { view: "Angle" },
});
