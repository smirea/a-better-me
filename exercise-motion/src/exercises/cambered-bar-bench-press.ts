import { loadedCamberedBenchBar } from "../machines";
import { LYING_TOP, specialtyBench } from "./_specialty-bench";

const LOAD_KG = 56;

/**
 * The catalog turns the camber "straight up", so the bar's middle arches over the chest and the hands on the straight
 * sides go lower than a straight bar lets them: the rep bottoms out when the camber's middle reaches the lower chest.
 */
export const spec = specialtyBench({
  id: "cambered-bar-bench-press",
  catalogId: "3005c6f170d880b0855ce54eabed67d6",
  name: "Cambered Bar Bench Press",
  loadKg: LOAD_KG,
  loaded: loadedCamberedBenchBar("bar", LOAD_KG),
  glb: "prop-cambered-bench-bar",
  handles: ["grip_L", "grip_R"],
  style: "overhand",
  roll: "palms",
  barRadius: 0.0145,
  touch: [[0, -0.076, 0]],
  // The straight sides drop about 8 cm below a straight bar's lowest point (0.685 m).
  safetyY: 0.57,
  hints: {
    start: LYING_TOP,
    end: { ...LYING_TOP, "shoulder.elev": 58, "shoulder.plane": 20, "shoulder.twist": 30, "elbow.flex": 108, "wrist.flex": -20 },
  },
  checks: [],
});
