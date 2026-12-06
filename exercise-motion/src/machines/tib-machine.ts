import { clamp, rad } from "../math";
import { defineMachine, FEET, rotX, slideY } from "./core";
import { legCalfPivotRange, legCalfRail } from "./leg-curl-calf-range";

export interface TibMachineState {
  /** Dorsiflexion: how far the footplate's toes have tipped up from level (deg, -40..25; negative points the toes down). */
  dorsiDeg: number;
  /** Instep roller's height from its default over the footplate (m, -0.03..0.04). */
  rollerOffset: number;
}

/** Floor tibialis machine: a footplate turning about the ankles with an instep roller and plate sleeves ahead of it. */
export const tibMachine = defineMachine<TibMachineState>({
  id: "tib-machine",
  defaults: { dorsiDeg: 0, rollerOffset: 0 },
  normalize: (s, spec) => {
    const [lo, hi] = legCalfPivotRange(spec, "footplate", -1);
    return { dorsiDeg: clamp(s.dorsiDeg, lo, hi), rollerOffset: legCalfRail(spec, "roller", s.rollerOffset).t };
  },
  nodes: (s) => ({ footplate: rotX(-rad(s.dorsiDeg)), roller: slideY(s.rollerOffset) }),
  contacts: (p) => ({ [`${p}.footplate`]: FEET, [`${p}.roller`]: FEET }),
  cameraHint: { view: "Side" },
});
