import { defineMachine, FEET, type MachineInstance, type Placement } from "./core";

export type AerobicStepState = Record<never, never>;

/** Deck heights a club step reaches: the 0.10 m platform alone, then one 0.05 m riser under each end per step up. */
export const STEP_HEIGHTS = [0.1, 0.15, 0.2, 0.25, 0.3] as const;
export type StepHeight = (typeof STEP_HEIGHTS)[number];

const glbId = (h: StepHeight) => (h === 0.15 ? "aerobic-step" : `aerobic-step-${Math.round(h * 100)}`);

const builds = Object.fromEntries(
  STEP_HEIGHTS.map((h) => [
    h,
    defineMachine<AerobicStepState>({
      id: glbId(h),
      defaults: {},
      nodes: () => ({}),
      contacts: (p) => ({
        [`${p}.deck`]: { ...FEET, pelvis: 0.02, hand_L: 0.02, hand_R: 0.02 },
        ...(h === 0.1 ? {} : { [`${p}.risers`]: { ...FEET } }),
      }),
    }),
  ]),
) as Record<StepHeight, (options?: Placement) => MachineInstance<AerobicStepState>>;

/**
 * A club aerobic step, 0.92 × 0.38 m, its deck `height` m up (default 0.15): `surfaces.top` is the deck, `edge_front`
 * / `edge_back` its long edges (+Z / -Z) for a forefoot on the edge, `end_L` / `end_R` its ends.
 */
export function aerobicStepMachine(options: Placement & { height?: StepHeight } = {}): MachineInstance<AerobicStepState> {
  const { height = 0.15, ...placement } = options;
  const build = builds[height];
  if (!build) throw new Error(`aerobic-step: height ${height} is not one of ${STEP_HEIGHTS.join(", ")}`);
  return build(placement);
}
