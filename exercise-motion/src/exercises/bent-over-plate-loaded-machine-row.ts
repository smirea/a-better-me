import { leverRowBentOverMachine } from "../machines";
import { BENT_OVER_LEVER_CUES, standingRow } from "./_g21-standing-rows";

export const spec = standingRow({
  id: "bent-over-plate-loaded-machine-row",
  catalogId: "2fe5c6f170d88015b8cefcc4b6409e41",
  name: "Bent-Over Plate-Loaded Machine Row",
  defaultLoadKg: 25,
  loadUnit: "perSide",
  machine: leverRowBentOverMachine,
  lift: (deg) => ({ pullDeg: deg }),
  handle: "neutral",
  style: "neutral",
  yoke: false,
  feet: { parts: () => "platform", y: 0.103, stanceX: 0.13, heelZ: -0.12 },
  start: { "clavicle.prot": 15, "shoulder.elev": 60, "shoulder.plane": 90, "shoulder.twist": 0, "elbow.flex": 5, "forearm.pron": 0 },
  end: { "clavicle.prot": -15, "shoulder.elev": 50, "shoulder.plane": -70, "shoulder.twist": 10, "elbow.flex": 105 },
  flare: [0, 30],
  flareGoal: [10, 26],
  cue: { ...BENT_OVER_LEVER_CUES, flare: "Keep your elbows tucked fairly close to your sides with this neutral grip rather than notably flaring them away from your sides." },
});
