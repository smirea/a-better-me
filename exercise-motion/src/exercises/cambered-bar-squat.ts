import { loadedCamberedSquatBar, rackHeightsFor } from "../machines";
import { specialtySquat } from "./_specialty-squat";

const LOAD_KG = 79;

/**
 * Held by the horizontal bar with the arms of `barbell-back-squat.ts`, the first of the catalog's two grips. The drops
 * keep the plates 36 cm under the shaft and hang plumb from it whatever the torso does, so the shaft is placed off the
 * traps exactly as a straight bar's is and the bar never turns with the back.
 */
export const spec = specialtySquat({
  id: "cambered-bar-squat",
  catalogId: "3005c6f170d880eeb433c795c4f8cc5d",
  name: "Cambered Bar Squat",
  loadKg: LOAD_KG,
  loaded: loadedCamberedSquatBar("bar", LOAD_KG),
  glb: "prop-cambered-squat-bar",
  seat: { at: [0, 0, 0], offset: 0.019 + 0.006 },
  turnsWithBack: false,
  handles: ["grip", "grip"],
  at: [0.39, -0.39],
  style: "overhand",
  arms: {
    "clavicle.prot": -22,
    "clavicle.elev": -4,
    "shoulder.elev": 36,
    "shoulder.plane": -37,
    "shoulder.twist": -80,
    "elbow.flex": 140,
    "forearm.pron": 6,
    "wrist.flex": -70,
    "wrist.dev": -5,
  },
  rack: rackHeightsFor(1.445, 0.965),
});
