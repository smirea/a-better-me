import { loadedBuffaloBar } from "../machines";
import { LYING_TOP, specialtyBench } from "./_specialty-bench";

const LOAD_KG = 62;

/** The bar hangs plumb in the hands, its bow arching over the sternum: what touches the ribcage is the bow either side of the crown. */
export const spec = specialtyBench({
  id: "buffalo-bar-bench-press",
  catalogId: "3005c6f170d8806bae7eff84cc27cbc9",
  name: "Buffalo Bar Bench Press",
  loadKg: LOAD_KG,
  loaded: loadedBuffaloBar("bar", LOAD_KG),
  glb: "prop-buffalo-bar",
  handles: ["grip_L", "grip_R"],
  style: "overhand",
  roll: "plumb",
  barRadius: 0.019,
  touch: [[0, 0, 0], [0.1, -0.0056, 0], [-0.1, -0.0056, 0], [0.15, -0.0124, 0], [-0.15, -0.0124, 0]],
  safetyY: 0.55,
  hints: {
    start: LYING_TOP,
    end: { ...LYING_TOP, "shoulder.elev": 60, "shoulder.plane": 25, "shoulder.twist": 30, "elbow.flex": 100, "wrist.flex": -20 },
  },
  checks: [],
});
