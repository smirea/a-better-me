import { standingTBarRowMachine } from "../machines";
import { standingRow, T_BAR_CUES } from "./_g21-standing-rows";

export const spec = standingRow({
  id: "bent-over-wide-grip-t-bar-row",
  catalogId: "2ad5c6f170d880b297d2d3c9464652b7",
  name: "Bent-Over Wide Grip T-Bar Row",
  defaultLoadKg: 30,
  loadUnit: "total",
  machine: standingTBarRowMachine,
  lift: (deg) => ({ liftDeg: deg }),
  handle: "wide",
  style: "overhand",
  yoke: true,
  // "Close to shoulder-width stance".
  feet: { parts: (side) => `footplate_${side}`, y: 0.152, stanceX: 0.16, heelZ: -0.22 },
  start: { "clavicle.prot": 18, "shoulder.elev": 66, "shoulder.plane": 80, "shoulder.twist": 20, "elbow.flex": 5, "forearm.pron": 80 },
  end: { "clavicle.prot": -15, "shoulder.elev": 80, "shoulder.plane": 0, "shoulder.twist": 35, "elbow.flex": 95 },
  flare: [65, 95],
  flareGoal: [68, 85],
  elevFloor: 63,
  cue: {
    ...T_BAR_CUES,
    flare:
      "At the top of your row, this should result in your upper arms being closer to forming a “T-shape” with your torso when viewed from behind, rather than being closer to being tucked by your sides (which can naturally occur with a closer grip).",
    lower: "While you do not have to lower the bar extremely slowly, you should avoid letting the bar drop abruptly in an uncontrolled fashion.",
  },
});
