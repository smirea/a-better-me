import { BACK_PAD, defineMachine, FEET, HANDS, SHINS, THIGHS } from "./core";

export type WallPanelState = Record<never, never>;

export const wallPanelMachine = defineMachine<WallPanelState>({
  id: "wall-panel",
  defaults: {},
  nodes: () => ({}),
  contacts: (p) => ({
    [`${p}.`]: { ...BACK_PAD, ...HANDS, ...FEET, ...SHINS, ...THIGHS, upperarm_L: 0.03, upperarm_R: 0.03 },
  }),
  cameraHint: { view: "Side" },
});
