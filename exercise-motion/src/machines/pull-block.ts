import { defineMachine, FEET, machineSpec, specParam, type MachineInstance, type Placement } from "./core";

export type PullBlockState = Record<never, never>;

/** One stackable pulling block (Rogue DC block, 2 in). Stack them with `pullBlockStack`. */
export const pullBlockMachine = defineMachine<PullBlockState>({
  id: "pull-block",
  defaults: {},
  nodes: () => ({}),
  contacts: (p) => ({ [`${p}.block`]: FEET }),
});

export const PULL_BLOCK_HEIGHT = specParam(machineSpec("pull-block"), "height");

/**
 * `count` blocks stacked at `pos` (the floor under the stack's centre), each its own instance: list them all in
 * `machines`. The top block's `surfaces.top` is what a plate or a foot rests on, `count × 0.0508` m up.
 */
export function pullBlockStack(count: number, placement: Placement & { idPrefix: string }): MachineInstance<PullBlockState>[] {
  if (!Number.isInteger(count) || count < 1 || count > 12) throw new Error(`pullBlockStack: ${count} blocks; stack 1 to 12`);
  const [x, y, z] = placement.pos ?? [0, 0, 0];
  return Array.from({ length: count }, (_, k) =>
    pullBlockMachine({ ...placement, pos: [x, y + k * PULL_BLOCK_HEIGHT, z], idPrefix: `${placement.idPrefix}${k}` }),
  );
}
