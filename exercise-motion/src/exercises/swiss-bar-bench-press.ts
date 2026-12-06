import { loadedSwissBar } from "../machines";
import { LYING_TOP, specialtyBench } from "./_specialty-bench";

const LOAD_KG = 58;

/** The widest of the three neutral pairs (0.58 m on centre): the nearest to "near shoulder width apart or mildly wider". */
export const spec = specialtyBench({
  id: "swiss-bar-bench-press",
  catalogId: "1a05c6f170d880c4bcd7dfd978df3ac9",
  name: "Swiss Bar Bench Press",
  loadKg: LOAD_KG,
  loaded: loadedSwissBar("bar", LOAD_KG),
  glb: "prop-swiss-bar",
  handles: ["neutral3_L", "neutral3_R"],
  style: "neutral",
  roll: "palms",
  barRadius: 0.0159,
  touch: [
    [0, 0, 0.127],
    [0, 0, -0.127],
    [0.086, 0, 0],
    [-0.086, 0, 0],
  ],
  safetyY: 0.56,
  /** The neutral handles sit mid-frame, so the bar comes down about 4 cm nearer the head than a straight bar, onto the J-hooks' lips. */
  rackBack: 0.05,
  hints: {
    start: { ...LYING_TOP, "forearm.pron": 0, "shoulder.twist": 10 },
    end: { ...LYING_TOP, "shoulder.elev": 42, "shoulder.plane": -50, "shoulder.twist": 10, "elbow.flex": 100, "forearm.pron": 0, "wrist.flex": -20 },
  },
  checks: [],
});
