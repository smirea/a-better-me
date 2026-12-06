import { defineMachine, FEET, SHINS } from "./core";

export type FootAnchorState = Record<never, never>;

export const footAnchorMachine = defineMachine<FootAnchorState>({
  id: "foot-anchor",
  defaults: {},
  nodes: () => ({}),
  contacts: (p) => ({ [`${p}.roller_`]: { ...FEET, ...SHINS } }),
  cameraHint: { view: "Side" },
});
