import { standingTBarRowMachine } from "../machines";
import { standingRow, T_BAR_CUES } from "./_g21-standing-rows";

export const spec = standingRow({
  id: "bent-over-underhand-grip-t-bar-row",
  catalogId: "1d05c6f170d880d0a3ceff8d48eb959c",
  name: "Bent-Over Underhand Grip T-Bar Row",
  defaultLoadKg: 35,
  loadUnit: "total",
  machine: standingTBarRowMachine,
  lift: (deg) => ({ liftDeg: deg }),
  handle: "underhand",
  style: "underhand",
  yoke: true,
  feet: { parts: (side) => `footplate_${side}`, y: 0.152, stanceX: 0.13, heelZ: -0.22 },
  start: { "clavicle.prot": 15, "shoulder.elev": 60, "shoulder.plane": 90, "shoulder.twist": 0, "elbow.flex": 5, "forearm.pron": -80 },
  end: { "clavicle.prot": -15, "shoulder.elev": 50, "shoulder.plane": -70, "shoulder.twist": 10, "elbow.flex": 105 },
  flare: [0, 30],
  flareGoal: [10, 26],
  elbowOut: -0.04,
  finish: [-0.01, 0.015],
  startLift: [12, 20],
  cue: {
    ...T_BAR_CUES,
    flare:
      "Move your elbows through a path of motion that feels comfortable to you, which will typically involve keeping them tucked fairly close to your sides with this underhand grip rather than notably flaring your elbows away from your sides (which is typically more comfortable with a wider overhand grip).",
  },
});
