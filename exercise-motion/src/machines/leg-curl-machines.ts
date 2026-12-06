import { clamp, rad } from "../math";
import { defineMachine, FEET, HANDS, rotX, SHINS, slideAlong, slideY, specParam, THIGHS, type MachineSpec } from "./core";
import { legCalfPivotRange, legCalfRail } from "./leg-curl-calf-range";

const stackLift = (spec: MachineSpec, curlDeg: number) =>
  clamp(specParam(spec, "stackPerRad") * rad(Math.max(0, curlDeg)), 0, specParam(spec, "stackTravel"));

const roller = (spec: MachineSpec, key: string, t: number) => {
  const r = legCalfRail(spec, key, t);
  return slideAlong(r.dir, r.t);
};

const BENCH = { pelvis: 0.03, abdomen: 0.03, chest: 0.03, girdle: 0.02 };

export interface LyingLegCurlState {
  /** Knee flexion the lever has turned from straight legs (deg, -5..135). */
  curlDeg: number;
  /** Per-leg angles on the iso-lateral plate model; each defaults to `curlDeg`. */
  curlDegL?: number;
  curlDegR?: number;
  /** Roller fit along the lever from its default (m, -0.06..0.06; + toward the heels). */
  rollerOffset: number;
}

const lyingContacts = (p: string) => ({
  [`${p}.thigh_pad`]: { ...THIGHS, pelvis: 0.03 },
  [`${p}.chest_pad`]: BENCH,
  [`${p}.roller`]: { ...SHINS, ...FEET },
  [`${p}.grip_`]: HANDS,
});

/** Pin-loaded lying leg curl: hump bench, one lever through the knees, stack beside the legs on the lifter's right. */
export const lyingLegCurlMachine = defineMachine<LyingLegCurlState>({
  id: "lying-leg-curl",
  defaults: { curlDeg: 0, rollerOffset: 0 },
  normalize: (s, spec) => {
    const [lo, hi] = legCalfPivotRange(spec, "lever_arm", 1);
    return { curlDeg: clamp(s.curlDeg, lo, hi), rollerOffset: legCalfRail(spec, "roller", s.rollerOffset).t };
  },
  nodes: (s, spec) => ({
    lever_arm: rotX(rad(s.curlDeg)),
    roller: roller(spec, "roller", s.rollerOffset),
    stack: slideY(stackLift(spec, s.curlDeg)),
  }),
  contacts: lyingContacts,
  cameraHint: { view: "Side" },
});

/** Plate-loaded iso-lateral lying leg curl: the same bench, a lever per leg, each with its roller and plate horn. */
export const lyingLegCurlPlateMachine = defineMachine<LyingLegCurlState>({
  id: "lying-leg-curl-plate",
  defaults: { curlDeg: 0, rollerOffset: 0 },
  normalize: (s, spec) => {
    const [lo, hi] = legCalfPivotRange(spec, "lever_L", 1);
    return {
      curlDeg: clamp(s.curlDeg, lo, hi),
      curlDegL: clamp(s.curlDegL ?? s.curlDeg, lo, hi),
      curlDegR: clamp(s.curlDegR ?? s.curlDeg, lo, hi),
      rollerOffset: legCalfRail(spec, "roller_L", s.rollerOffset).t,
    };
  },
  nodes: (s, spec) => ({
    lever_L: rotX(rad(s.curlDegL ?? s.curlDeg)),
    lever_R: rotX(rad(s.curlDegR ?? s.curlDeg)),
    roller_L: roller(spec, "roller_L", s.rollerOffset),
    roller_R: roller(spec, "roller_R", s.rollerOffset),
  }),
  contacts: lyingContacts,
  cameraHint: { view: "Side" },
});

export interface StandingLegCurlState {
  /** Working (right) knee flexion the lever has turned from a straight leg (deg, -5..135). */
  curlDeg: number;
  /** Thigh pad height from its default (m, -0.06..0.08). */
  thighPadOffset: number;
  /** Chest pad fore-aft from its default (m, -0.08..0.08; + away from the lifter). */
  chestPadOffset: number;
  /** Roller fit down the lever from its default (m, -0.06..0.06; + toward the heel). */
  rollerOffset: number;
}

const standingDefinition = (id: string) =>
  defineMachine<StandingLegCurlState>({
    id,
    defaults: { curlDeg: 0, thighPadOffset: 0, chestPadOffset: 0, rollerOffset: 0 },
    normalize: (s, spec) => {
      const [lo, hi] = legCalfPivotRange(spec, "lever_arm", 1);
      return {
        curlDeg: clamp(s.curlDeg, lo, hi),
        thighPadOffset: legCalfRail(spec, "thigh_pad", s.thighPadOffset).t,
        chestPadOffset: legCalfRail(spec, "chest_pad", s.chestPadOffset).t,
        rollerOffset: legCalfRail(spec, "roller", s.rollerOffset).t,
      };
    },
    nodes: (s, spec) => ({
      lever_arm: rotX(rad(s.curlDeg)),
      roller: roller(spec, "roller", s.rollerOffset),
      thigh_pad: slideY(s.thighPadOffset),
      chest_pad: roller(spec, "chest_pad", s.chestPadOffset),
      ...(spec.nodes.stack ? { stack: slideY(stackLift(spec, s.curlDeg)) } : {}),
    }),
    contacts: (p) => ({
      [`${p}.deck`]: FEET,
      [`${p}.thigh_pad`]: THIGHS,
      [`${p}.chest_pad`]: { chest: 0.03, abdomen: 0.03, girdle: 0.02 },
      [`${p}.roller`]: { ...SHINS, ...FEET },
      [`${p}.grip_`]: HANDS,
    }),
    cameraHint: { view: "Side" },
  });

/** Pin-loaded standing leg curl: right leg works against a roller on a lever through the knee; stack in front. */
export const standingLegCurlMachine = standingDefinition("standing-leg-curl");
/** Plate-loaded standing leg curl: the same frame with a plate horn on a short arm behind the lever's axle. */
export const standingLegCurlPlateMachine = standingDefinition("standing-leg-curl-plate");

export interface KneelingLegCurlState {
  /** Working (right) knee flexion the lever has turned from a straight leg (deg, -5..130). */
  curlDeg: number;
  /** Roller fit along the lever from its default (m, -0.06..0.06; + toward the heel). */
  rollerOffset: number;
}

const kneelingDefinition = (id: string) =>
  defineMachine<KneelingLegCurlState>({
    id,
    defaults: { curlDeg: 0, rollerOffset: 0 },
    normalize: (s, spec) => {
      const [lo, hi] = legCalfPivotRange(spec, "lever_arm", 1);
      return { curlDeg: clamp(s.curlDeg, lo, hi), rollerOffset: legCalfRail(spec, "roller", s.rollerOffset).t };
    },
    nodes: (s, spec) => ({
      lever_arm: rotX(rad(s.curlDeg)),
      roller: roller(spec, "roller", s.rollerOffset),
      ...(spec.nodes.stack ? { stack: slideY(stackLift(spec, s.curlDeg)) } : {}),
    }),
    contacts: (p): Record<string, Record<string, number>> => ({
      [`${p}.knee_pad`]: { shank_L: 0.03, thigh_L: 0.02, foot_L: 0.02 },
      [`${p}.thigh_pad`]: { thigh_R: 0.03, thighShaft_R: 0.03 },
      [`${p}.forearm_pad_`]: { forearm_L: 0.03, forearm_R: 0.03, upperarm_L: 0.02, upperarm_R: 0.02 },
      [`${p}.roller`]: { ...SHINS, ...FEET },
      [`${p}.grip_`]: HANDS,
    }),
    cameraHint: { view: "Side" },
  });

/** Pin-loaded kneeling leg curl: left knee on the knee pad, right thigh on its pad, lever through the right knee. */
export const kneelingLegCurlMachine = kneelingDefinition("kneeling-leg-curl");
/** Plate-loaded kneeling leg curl: the same frame with a plate horn on a short arm behind the lever's axle. */
export const kneelingLegCurlPlateMachine = kneelingDefinition("kneeling-leg-curl-plate");
