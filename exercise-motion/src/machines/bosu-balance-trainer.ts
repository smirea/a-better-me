import { Matrix4 } from "three";
import { defineMachine, FEET, HANDS, SHINS, specParam } from "./core";

export interface BosuBalanceTrainerState {
  /** Which side faces up: the dome (squats, lunges, sit-ups) or the flat platform (push-ups, burpees). */
  up: "dome" | "platform";
}

export const bosuBalanceTrainerMachine = defineMachine<BosuBalanceTrainerState>({
  id: "bosu-balance-trainer",
  defaults: { up: "dome" },
  normalize: (s) => {
    if (s.up !== "dome" && s.up !== "platform") throw new Error(`bosu-balance-trainer: up "${s.up}" is not dome or platform`);
    return s;
  },
  nodes: () => ({}),
  base(s, spec) {
    if (s.up === "dome") return new Matrix4();
    // Turned over about X onto the dome's crown.
    return new Matrix4().makeTranslation(0, specParam(spec, "height"), 0).multiply(new Matrix4().makeRotationX(Math.PI));
  },
  finish(instance, s) {
    const top = instance.surfaces?.[s.up];
    if (!top) throw new Error(`bosu-balance-trainer: no ${s.up} surface`);
    instance.surfaces!.top = top;
  },
  contacts: (p) => ({
    [`${p}.`]: { ...FEET, ...HANDS, ...SHINS, pelvis: 0.03, abdomen: 0.03, chest: 0.02, girdle: 0.02, thigh_L: 0.02, thigh_R: 0.02 },
  }),
});
