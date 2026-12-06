import { clamp, deg, rad } from "../math";
import { BACK_PAD, defineMachine, FEET, HANDS, PRESS_BACK_PAD, rotX, SEAT_PAD, SHINS, slideY, specParam, THIGHS, type MachineSpec } from "./core";

export interface PressArmsState {
  /** How far both arms have turned from their stops toward the press (deg). */
  pressDeg: number;
  pressDegL?: number;
  pressDegR?: number;
  /** Seat height change from bind (m), on machines with a seat rail. */
  seatOffset?: number;
}

/** The press range in degrees for arms whose state turns them `sign` times about world X. */
function pressRange(spec: MachineSpec, sign: 1 | -1): [number, number] {
  const p = spec.anchors.pivots!.arm_L;
  const ends = [sign * deg(p.minAngleRad), sign * deg(p.maxAngleRad)];
  return [Math.min(...ends), Math.max(...ends)];
}

/**
 * Two press arms on axles along world X. `sign` is the X rotation that presses (+1 or -1). A shared stack (`stack`)
 * rises `lift` metres per radian of the arms' mean press; machines with a stack per arm (`stack_L`/`stack_R`) raise
 * each by its own arm. Plate-loaded ones carry `horn_*` points instead.
 */
function pressArms(id: string, sign: 1 | -1, contacts: (p: string) => Record<string, Record<string, number>>, lift = 0) {
  return defineMachine<PressArmsState>({
    id,
    defaults: { pressDeg: 0, seatOffset: 0 },
    normalize: (s, spec) => {
      const [lo, hi] = pressRange(spec, sign);
      const seat = spec.anchors.rails?.seat;
      return {
        pressDeg: clamp(s.pressDeg, lo, hi),
        pressDegL: clamp(s.pressDegL ?? s.pressDeg, lo, hi),
        pressDegR: clamp(s.pressDegR ?? s.pressDeg, lo, hi),
        seatOffset: seat ? clamp(s.seatOffset ?? 0, seat.minTravel, seat.maxTravel) : 0,
      };
    },
    nodes(s, spec) {
      const l = s.pressDegL ?? s.pressDeg;
      const r = s.pressDegR ?? s.pressDeg;
      const up = (d: number) => (spec.params.stackTravel === undefined ? 0 : clamp(lift * rad(Math.max(0, d)), 0, specParam(spec, "stackTravel")));
      return {
        arm_L: rotX(sign * rad(l)),
        arm_R: rotX(sign * rad(r)),
        ...(spec.anchors.rails?.seat ? { seat: slideY(s.seatOffset ?? 0) } : {}),
        ...(spec.nodes.stack ? { stack: slideY(up((l + r) / 2)) } : {}),
        ...(spec.nodes.stack_L ? { stack_L: slideY(up(l)), stack_R: slideY(up(r)) } : {}),
      };
    },
    contacts,
    cameraHint: { view: "Angle" },
  });
}

const LYING = (p: string) => ({ [`${p}.back_pad`]: PRESS_BACK_PAD, [`${p}.grip_`]: HANDS });
const LYING_DECLINE = (p: string) => ({
  ...LYING(p),
  [`${p}.seat_pad`]: SEAT_PAD,
  [`${p}.roller_`]: { ...SHINS, ...THIGHS },
});
const SEATED = (p: string) => ({ [`${p}.back_pad`]: PRESS_BACK_PAD, [`${p}.seat_pad`]: SEAT_PAD, [`${p}.grip_`]: HANDS });
const STANDING = (p: string) => ({
  [`${p}.back_pad`]: { ...BACK_PAD, upperarm_L: 0.03, upperarm_R: 0.03 },
  [`${p}.footplate_box`]: FEET,
  [`${p}.grip_`]: HANDS,
});

/** Stack lift per radian of press on the lying and reclined presses' shared stack. */
export const LYING_PRESS_LIFT = 0.35;
/** Stack lift per radian each arm of the seated decline press raises its own stack. */
export const DECLINE_PRESS_LIFT = 0.42;

/**
 * Lying (supine) chest press: head-end axles, `arm_L/R` lift the handles from over the lower chest. `back`'s origin is
 * where the sacrum rests. Overhand ones hold `handle_*` across X; `-neutral` ones hold parallel grips along the bench.
 */
export const lyingChestPressMachine = pressArms("lying-chest-press", -1, LYING, LYING_PRESS_LIFT);
export const lyingChestPressNeutralMachine = pressArms("lying-chest-press-neutral", -1, LYING, LYING_PRESS_LIFT);
export const plateLoadedLyingChestPressMachine = pressArms("plate-loaded-lying-chest-press", -1, LYING);
export const plateLoadedLyingChestPressNeutralMachine = pressArms("plate-loaded-lying-chest-press-neutral", -1, LYING);
/** The lying press on an 18° decline, the knees hooked over the foot-end rollers. */
export const lyingDeclinePressMachine = pressArms("lying-decline-press", -1, LYING_DECLINE);

/** Standing chest press: the lifter's back on the tall pad, arms rising from low front axles to the handles. */
export const standingChestPressMachine = pressArms("standing-chest-press", 1, STANDING);
export const standingChestPressNeutralMachine = pressArms("standing-chest-press-neutral", 1, STANDING);

/** Seated decline press: arms hanging from high front axles; the pin-loaded one lifts a stack per arm. */
export const seatedDeclinePressMachine = pressArms("seated-decline-press", -1, SEATED, DECLINE_PRESS_LIFT);
export const plateLoadedSeatedDeclinePressMachine = pressArms("plate-loaded-seated-decline-press", -1, SEATED);

/** Reclined incline press: the backrest at 40°, axles low behind the head, the handles pressed straight up. */
export const inclineBenchPressMachine = pressArms("incline-bench-press-machine", -1, SEATED);
export const pinLoadedInclineBenchPressMachine = pressArms("pin-loaded-incline-bench-press", -1, SEATED, LYING_PRESS_LIFT);
export const pinLoadedInclineBenchPressNeutralMachine = pressArms("pin-loaded-incline-bench-press-neutral", -1, SEATED, LYING_PRESS_LIFT);

export interface VikingPressState {
  /** How far the lever has risen off its stops (deg). */
  raiseDeg: number;
}

/**
 * Viking press: one lever of two rails hinged near the floor behind the lifter, plate horns behind him. `handle_*` are
 * neutral grips along the rails, `pronated_*` the outer ends of the front bar.
 */
export const vikingPressMachine = defineMachine<VikingPressState>({
  id: "viking-press",
  defaults: { raiseDeg: 0 },
  normalize: (s, spec) => {
    const p = spec.anchors.pivots!.lever;
    return { raiseDeg: clamp(s.raiseDeg, -deg(p.maxAngleRad), -deg(p.minAngleRad)) };
  },
  nodes: (s) => ({ lever: rotX(-rad(s.raiseDeg)) }),
  contacts: (p) => ({ [`${p}.platform`]: FEET, [`${p}.grip_`]: HANDS }),
  cameraHint: { view: "Side" },
});
