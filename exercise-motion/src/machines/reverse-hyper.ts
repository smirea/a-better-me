import { clamp, deg, rad, type Vec3 } from "../math";
import { BACK_PAD, defineMachine, FEET, HANDS, SHINS, slideAlong, slideY, specParam, type MachineSpec } from "./core";
import { pivotRange, pivotTurn } from "./hip-abductor";

/** The hanging thighs fold over the pad's rear edge, which gives about as much as a seat does. */
const PRONE_ON_PAD = { ...BACK_PAD, thigh_L: 0.035, thigh_R: 0.035, thighShaft_L: 0.035, thighShaft_R: 0.035, upperarm_L: 0.02, upperarm_R: 0.02 };

export interface ReverseHyperState {
  /** Pendulum swing from hanging plumb (deg, -40..110): positive swings its foot back and up behind the lifter. */
  swingDeg: number;
  /** Strap loop turn relative to the pendulum (deg, -120..120); 0 points it straight back from the pendulum's foot. */
  strapDeg: number;
}

/**
 * The pendulum swing and strap turn that put the strap's padded bar's axis (`points.strap_axis`) on `target`, in
 * bind-pose machine coordinates; only its height and depth matter. For the bar to rest on the backs of the lower legs,
 * pass `shinBack` pushed `strapRadius` further out along the leg's back. The strap is a second link hinged at the
 * pendulum's foot, so the loop stays on the legs through the arc although the pendulum's axle sits below the hips.
 */
export function reverseHyperStrapPose(spec: MachineSpec, target: Vec3): ReverseHyperState {
  const pivot = spec.nodes.pendulum.pivot;
  const l1 = specParam(spec, "pendulumArm");
  const l2 = specParam(spec, "strapLength");
  const dy = target[1] - pivot[1];
  const dz = target[2] - pivot[2];
  const d = clamp(Math.hypot(dy, dz), Math.abs(l1 - l2) + 1e-6, l1 + l2 - 1e-6);
  // Link direction at angle a about +X from hanging plumb: (y, z) = (-cos a, -sin a).
  const base = Math.atan2(-dz, -dy);
  const spread = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  // The branch whose pendulum swings ahead of the legs (toward +Z) more than the line to the target does.
  const a = base - spread;
  const pinY = pivot[1] - l1 * Math.cos(a);
  const pinZ = pivot[2] - l1 * Math.sin(a);
  // Strap bind direction is -Z: after turning b about +X it points (y, z) = (sin b, -cos b).
  const b = Math.atan2(target[1] - pinY, -(target[2] - pinZ));
  return { swingDeg: deg(a), strapDeg: deg(b - a) };
}

/** Center-pendulum reverse hyper: plates on the pendulum's sleeves (`hornPlates`), a strap loop round the lower legs. */
export const reverseHyperMachine = defineMachine<ReverseHyperState>({
  id: "reverse-hyper",
  defaults: { swingDeg: 0, strapDeg: 0 },
  normalize: (s, spec) => {
    const [lo, hi] = pivotRange(spec, "pendulum");
    const [sLo, sHi] = pivotRange(spec, "strap");
    return { swingDeg: clamp(s.swingDeg, lo, hi), strapDeg: clamp(s.strapDeg, sLo, sHi) };
  },
  nodes: (s, spec) => ({ pendulum: pivotTurn(spec, "pendulum", s.swingDeg), strap: pivotTurn(spec, "strap", s.strapDeg) }),
  contacts: (p) => ({ [`${p}.pad`]: PRONE_ON_PAD, [`${p}.strap`]: { ...SHINS, foot_L: 0.02, foot_R: 0.02 }, [`${p}.step_`]: FEET, [`${p}.grip_`]: HANDS }),
  cameraHint: { view: "Side" },
});

export interface ReverseHyperLeverState {
  /** Lever swing from hanging plumb (deg, -10..100): positive swings the roller back and up with the legs. */
  swingDeg: number;
  /** Roller setting along the arm from bind (m, -0.10..0.10; positive moves it down toward the heels). */
  rollerOffset: number;
}

function reverseHyperLever(id: string, pin: boolean) {
  return defineMachine<ReverseHyperLeverState>({
    id,
    defaults: { swingDeg: 0, rollerOffset: 0 },
    normalize: (s, spec) => {
      const [lo, hi] = pivotRange(spec, "lever");
      const rail = spec.anchors.rails!.roller;
      return { swingDeg: clamp(s.swingDeg, lo, hi), rollerOffset: clamp(s.rollerOffset, rail.minTravel, rail.maxTravel) };
    },
    nodes: (s, spec) => ({
      lever: pivotTurn(spec, "lever", s.swingDeg),
      roller: slideAlong(spec.anchors.rails!.roller.dir, s.rollerOffset),
      ...(pin ? { stack: slideY(clamp(specParam(spec, "stackPerRad") * rad(Math.max(0, s.swingDeg)), 0, specParam(spec, "stackTravel"))) } : {}),
    }),
    contacts: (p) => ({ [`${p}.pad`]: PRONE_ON_PAD, [`${p}.roller`]: { ...SHINS, foot_L: 0.02, foot_R: 0.02 }, [`${p}.grip_`]: HANDS }),
    cameraHint: { view: "Side" },
  });
}

/**
 * Side plate-loaded lever reverse hyper: the lever's axle is on the prone hip joints' line, so a roller set behind
 * the lower legs stays there while straight legs swing (`swingDeg` = the hips' extension from hanging plumb).
 */
export const reverseHyperLeverMachine = reverseHyperLever("reverse-hyper-lever", false);
/** The same roller lever carried on both sides, a cam lifting a selector stack behind the machine. */
export const reverseHyperPinMachine = reverseHyperLever("reverse-hyper-pin", true);
