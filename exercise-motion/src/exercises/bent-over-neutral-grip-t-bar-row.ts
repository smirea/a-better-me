import { standingTBarRowMachine } from "../machines";
import { standingRow, T_BAR_CUES } from "./_g21-standing-rows";

export const spec = standingRow({
  id: "bent-over-neutral-grip-t-bar-row",
  catalogId: "1a15c6f170d88004a245f5a0ea564b67",
  name: "Bent-Over Neutral Grip T-Bar Row",
  defaultLoadKg: 40,
  loadUnit: "total",
  machine: standingTBarRowMachine,
  lift: (deg) => ({ liftDeg: deg }),
  handle: "neutral",
  style: "neutral",
  yoke: true,
  feet: { parts: (side) => `footplate_${side}`, y: 0.152, stanceX: 0.13, heelZ: -0.22 },
  start: { "clavicle.prot": 15, "shoulder.elev": 60, "shoulder.plane": 90, "shoulder.twist": 0, "elbow.flex": 5, "forearm.pron": 0 },
  end: { "clavicle.prot": -15, "shoulder.elev": 50, "shoulder.plane": -70, "shoulder.twist": 10, "elbow.flex": 105 },
  flare: [0, 30],
  // Tucked "fairly close", not pinned to the ribs: with the hands 15 cm apart a fully tucked arm runs into the chest.
  flareGoal: [12, 26],
  elbowOut: -0.06,
  finish: [-0.005, 0.02],
  // The narrow grip's second bar sits nearer the lifter, so its frame comes up closer to the face.
  faceClear: 0.055,
  cue: {
    ...T_BAR_CUES,
    flare:
      "Move your elbows through a path of motion that feels comfortable to you, which will typically involve keeping them tucked fairly close to your sides with this neutral grip rather than notably flaring your elbows away from your sides (which is typically more comfortable with a wider overhand grip).",
  },
});
