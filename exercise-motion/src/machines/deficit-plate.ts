import { defineMachine, FEET } from "./core";

export type DeficitPlateState = Record<never, never>;

/** A 20 kg iron plate lying flat to stand on for a deficit pull: `surfaces.top` is its rim, 0.038 m up. */
export const deficitPlateMachine = defineMachine<DeficitPlateState>({
  id: "deficit-plate",
  defaults: {},
  nodes: () => ({}),
  contacts: (p) => ({ [`${p}.plate`]: FEET }),
});
