import { leverRowBentOverMachine } from "../machines";
import { BENT_OVER_LEVER_CUES, standingRow } from "./_g21-standing-rows";

export const spec = standingRow({
  id: "bent-over-overhand-grip-plate-loaded-machine-row",
  catalogId: "3a15c6f170d88086bef0df37254b8a6d",
  name: "Bent-Over Overhand Grip Plate-Loaded Machine Row",
  defaultLoadKg: 50,
  loadUnit: "total",
  machine: leverRowBentOverMachine,
  lift: (deg) => ({ pullDeg: deg }),
  handle: "overhand",
  style: "overhand",
  yoke: false,
  feet: { parts: () => "platform", y: 0.103, stanceX: 0.13, heelZ: -0.05 },
  endProt: [-24, -18],
  start: { "clavicle.prot": 18, "shoulder.elev": 62, "shoulder.plane": 90, "shoulder.twist": 15, "elbow.flex": 5, "forearm.pron": 80 },
  end: { "clavicle.prot": -15, "shoulder.elev": 65, "shoulder.plane": -30, "shoulder.twist": 30, "elbow.flex": 100 },
  flare: [30, 65],
  elevFloor: 32,
  cue: { ...BENT_OVER_LEVER_CUES, flare: "Allow your elbows naturally to flare out away from your sides to a comfortable degree with this overhand grip." },
});
