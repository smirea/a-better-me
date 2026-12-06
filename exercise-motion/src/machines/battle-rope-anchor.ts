import { defineMachine } from "./core";

export type BattleRopeAnchorState = Record<never, never>;

export const battleRopeAnchorMachine = defineMachine<BattleRopeAnchorState>({
  id: "battle-rope-anchor",
  defaults: {},
  nodes: () => ({}),
  contacts: () => ({}),
});
