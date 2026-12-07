import { loadedTrapBarHigh } from "../machines";
import { TRAP_TOP, trapPull } from "./_trap-pull";

const LOAD_KG = 105;

/**
 * Low handles up (the bar turned over, its high handles underneath), the plates resting on two 2-inch blocks a side: the handles start about 10 cm higher than from the
 * floor, under the knees as the catalog recommends.
 */
export const spec = trapPull({
  id: "trap-bar-block-pull",
  catalogId: "1e25c6f170d8809193e0e6ead5da5816",
  name: "Trap Bar Block Pull",
  loadKg: LOAD_KG,
  loaded: loadedTrapBarHigh("bar", LOAD_KG),
  glb: "prop-trap-bar-high",
  handles: ["grip_L", "grip_R"],
  turnedOver: true,
  blocks: 2,
  hints: {
    start: TRAP_TOP,
    end: {
      ...TRAP_TOP,
      "root.y": 0.64,
      "root.z": -0.15,
      "root.pitch": 52,
      "hip.flex": 104,
      "hip.abd": 14,
      "knee.flex": 96,
      "ankle.dorsi": 22,
      "shoulder.elev": 52,
      "shoulder.plane": 75,
    },
  },
});
