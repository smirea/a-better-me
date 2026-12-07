import { loadedMarrsBar, rackHeightsFor } from "../machines";
import { specialtySquat } from "./_specialty-squat";

const LOAD_KG = 69;

/**
 * The pad rides on top of the traps and the handles come forward over the shoulders, so the whole bar turns with the
 * thorax: the hands hold it there, palms facing in, rather than keeping it on. The J-hooks catch the bar where its
 * ends bend down, about 5 cm under the pad's axis, so they sit lower than for a straight bar, as the catalog says.
 */
export const spec = specialtySquat({
  id: "marrs-bar-squat",
  catalogId: "2fe5c6f170d8807b94aff54e638e898b",
  name: "Marrs Bar Squat",
  loadKg: LOAD_KG,
  loaded: loadedMarrsBar("bar", LOAD_KG),
  glb: "prop-marrs-bar",
  seat: { at: [0, -0.02, -0.012], offset: 0.058 + 0.006, upDeg: 50 },
  turnsWithBack: true,
  handles: ["grip_L", "grip_R"],
  style: "neutral",
  arms: {
    "clavicle.prot": -10,
    "clavicle.elev": 0,
    "shoulder.elev": 30,
    "shoulder.plane": 60,
    "shoulder.twist": -20,
    "elbow.flex": 125,
    "forearm.pron": 10,
    "wrist.flex": 0,
    "wrist.dev": 0,
  },
  rack: rackHeightsFor(1.39, 0.95),
});
