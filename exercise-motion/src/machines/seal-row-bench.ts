import { defineMachine, FEET, HANDS, slideY, specParam, THIGHS } from "./core";

export interface SealRowBenchState {
  /** Height of the pad's top in metres: 0.70 (a low DIY bench) to 1.13 (Rogue's, arms hanging straight). */
  padTop: number;
  /** Height where the bar rests in the cradles under the head end, 0.30 to 0.50 m. */
  cradleY: number;
}

const range = (id: string, key: string, value: number, [lo, hi]: number[]) => {
  if (value < lo - 1e-9 || value > hi + 1e-9) throw new Error(`${id}: ${key} ${value} is outside ${lo}..${hi}`);
};

export const sealRowBenchMachine = defineMachine<SealRowBenchState>({
  id: "seal-row-bench",
  defaults: { padTop: 1.13, cradleY: 0.403 },
  normalize: (s, spec) => {
    range(spec.id, "padTop", s.padTop, spec.params.padTopRange as number[]);
    range(spec.id, "cradleY", s.cradleY, spec.params.cradleRange as number[]);
    return s;
  },
  nodes: (s, spec) => {
    const cradle = slideY(s.cradleY - specParam(spec, "cradleY"));
    return { top: slideY(s.padTop - specParam(spec, "padTop")), cradle_L: cradle, cradle_R: cradle };
  },
  contacts: (p) => ({
    [`${p}.pad`]: { pelvis: 0.03, abdomen: 0.03, chest: 0.03, girdle: 0.03, neck: 0.02, ...THIGHS },
    [`${p}.stop_plate`]: HANDS,
    [`${p}.spine`]: { ...THIGHS, shank_L: 0.02, shank_R: 0.02 },
    [`${p}.`]: FEET,
  }),
  cameraHint: { view: "Side" },
});
