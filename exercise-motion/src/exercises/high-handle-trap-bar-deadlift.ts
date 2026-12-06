import { loadedTrapBarHigh } from "../machines";
import { TRAP_TOP, trapPull } from "./_trap-pull";

const LOAD_KG = 105;

/**
 * Pulled from the floor on full-size bumpers, so the plates start 0.225 m up and the high handles 8 cm above the
 * frame put the hands about 31 cm off the floor at the bottom.
 */
export const spec = trapPull({
  id: "high-handle-trap-bar-deadlift",
  catalogId: "1a35c6f170d880e09409ca60499f2367",
  name: "High Handle Trap Bar Deadlift",
  loadKg: LOAD_KG,
  loaded: loadedTrapBarHigh("bar", LOAD_KG, { plates: "bumper" }),
  glb: "prop-trap-bar-high",
  handles: ["gripHigh_L", "gripHigh_R"],
  blocks: 0,
  hints: {
    start: TRAP_TOP,
    end: {
      ...TRAP_TOP,
      "root.y": 0.66,
      "root.z": -0.14,
      "root.pitch": 48,
      "hip.flex": 100,
      "hip.abd": 14,
      "knee.flex": 92,
      "ankle.dorsi": 22,
      "shoulder.elev": 50,
      "shoulder.plane": 75,
    },
  },
});
