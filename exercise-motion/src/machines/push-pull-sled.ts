import { defineMachine, FEET, HANDS, slideAlong } from "./core";

export interface PushPullSledState {
  /** How far the sled has travelled along +Z from where it was placed, in metres. */
  travel: number;
}

export const pushPullSledMachine = defineMachine<PushPullSledState>({
  id: "push-pull-sled",
  defaults: { travel: 0 },
  normalize: (s, spec) => {
    const rail = spec.anchors.rails?.travel;
    if (!rail) throw new Error(`${spec.id}: no travel rail`);
    if (s.travel < rail.minTravel || s.travel > rail.maxTravel) throw new Error(`${spec.id}: travel ${s.travel} is off the rail`);
    return s;
  },
  nodes: (s) => ({ sled: slideAlong([0, 0, 1], s.travel) }),
  contacts: (p) => ({
    [`${p}.grip_`]: HANDS,
    [`${p}.post_`]: HANDS,
    [`${p}.bar_`]: HANDS,
    [`${p}.skid_`]: FEET,
    [`${p}.deck`]: FEET,
  }),
  cameraHint: { view: "Side" },
});
