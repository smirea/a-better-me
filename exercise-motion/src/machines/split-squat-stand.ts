import { defineMachine, FEET, SHINS, slideY, specParam } from "./core";

export interface SplitSquatStandState {
  /** Height of the roller's axle, 0.30 to 0.64 m: about knee height for the rear foot's laces. */
  rollerY: number;
}

export const splitSquatStandMachine = defineMachine<SplitSquatStandState>({
  id: "split-squat-stand",
  defaults: { rollerY: 0.47 },
  normalize: (s, spec) => {
    const [lo, hi] = spec.params.rollerRange as number[];
    if (s.rollerY < lo || s.rollerY > hi) throw new Error(`${spec.id}: rollerY ${s.rollerY} is outside ${lo}..${hi}`);
    return s;
  },
  nodes: (s, spec) => ({ post: slideY(s.rollerY - specParam(spec, "rollerY")) }),
  contacts: (p) => ({ [`${p}.roller`]: { ...FEET, ...SHINS } }),
  cameraHint: { view: "Side" },
});
