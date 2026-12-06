import { clamp, rad } from "../math";
import { defineMachine, FEET, HANDS, SHINS, slideAlong, slideY, specParam, THIGHS } from "./core";
import { leverTravel, turnAbout } from "./lever-pulldown";

export interface LoadedBackExtensionState {
  /** How far the bar has turned up from its rest stop (deg, 0..95). */
  liftDeg: number;
  /** Hip pad slide along the 45° body line from its bind position (m). */
  hipPadTravel: number;
}

/** Stack lift per radian of lever turn on the pin-loaded model. */
const STACK_LIFT = 0.3;

function loadedBackExtension(id: string, stack: boolean) {
  return defineMachine<LoadedBackExtensionState>({
    id,
    defaults: { liftDeg: 0, hipPadTravel: 0 },
    normalize: (s, spec) => {
      const [lo, hi] = leverTravel(spec, "lever");
      const r = spec.anchors.rails!.hip_pad;
      return { liftDeg: clamp(s.liftDeg, lo, hi), hipPadTravel: clamp(s.hipPadTravel, r.minTravel, r.maxTravel) };
    },
    nodes: (s, spec) => ({
      lever: turnAbout(spec.anchors.pivots!.lever.axis, rad(s.liftDeg)),
      hip_pad: slideAlong(spec.anchors.rails!.hip_pad.dir, s.hipPadTravel),
      ...(stack ? { stack: slideY(clamp(STACK_LIFT * rad(s.liftDeg), 0, specParam(spec, "stackTravel"))) } : {}),
    }),
    contacts: (p) => ({
      [`${p}.hip_pad`]: { ...THIGHS, pelvis: 0.03 },
      [`${p}.ankle_roller`]: SHINS,
      [`${p}.footplate`]: FEET,
      [`${p}.grip_`]: HANDS,
    }),
    cameraHint: { view: "Side" },
  });
}

/**
 * Pin-loaded 45° back extension: the bench body line raised so straight arms reach a lever bar hung an arm's length
 * under the hip axis; the bar rises with the torso.
 */
export const loadedBackExtensionMachine = loadedBackExtension("loaded-back-extension", true);
/** Plate-loaded 45° back extension: the same lever with a plate horn each side. */
export const plateLoadedBackExtensionMachine = loadedBackExtension("plate-loaded-back-extension", false);
