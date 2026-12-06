import { standingTBarRowMachine } from "../machines";
import { standingRow, T_BAR_CUES } from "./_g21-standing-rows";

export const spec = standingRow({
  id: "bent-over-overhand-grip-t-bar-row",
  catalogId: "1cf5c6f170d880b0b8dbf1af3f1cd45c",
  name: "Bent-Over Overhand Grip T-Bar Row",
  defaultLoadKg: 40,
  loadUnit: "total",
  machine: standingTBarRowMachine,
  lift: (deg) => ({ liftDeg: deg }),
  handle: "overhand",
  style: "overhand",
  yoke: true,
  feet: { parts: (side) => `footplate_${side}`, y: 0.152, stanceX: 0.13, heelZ: -0.22 },
  endProt: [-24, -18],
  start: { "clavicle.prot": 18, "shoulder.elev": 62, "shoulder.plane": 90, "shoulder.twist": 15, "elbow.flex": 5, "forearm.pron": 80 },
  end: { "clavicle.prot": -15, "shoulder.elev": 65, "shoulder.plane": -30, "shoulder.twist": 30, "elbow.flex": 100 },
  flare: [30, 65],
  elevFloor: 32,
  cue: { ...T_BAR_CUES, flare: "Allow your elbows naturally to flare out away from your sides to a comfortable degree." },
});
