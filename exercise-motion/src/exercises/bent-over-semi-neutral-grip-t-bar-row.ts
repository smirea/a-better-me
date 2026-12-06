import { standingTBarRowMachine } from "../machines";
import { standingRow, T_BAR_CUES } from "./_g21-standing-rows";

// No grip style: the angled handle's palm normal sets the semi-neutral hand, "palms directed at an angle backward and in".
export const spec = standingRow({
  id: "bent-over-semi-neutral-grip-t-bar-row",
  catalogId: "1cf5c6f170d880b7a988c5c82888660c",
  name: "Bent-Over Semi-Neutral Grip T-Bar Row",
  defaultLoadKg: 40,
  loadUnit: "total",
  machine: standingTBarRowMachine,
  lift: (deg) => ({ liftDeg: deg }),
  handle: "semi",
  yoke: true,
  feet: { parts: (side) => `footplate_${side}`, y: 0.152, stanceX: 0.13, heelZ: -0.22 },
  start: { "clavicle.prot": 18, "shoulder.elev": 62, "shoulder.plane": 90, "shoulder.twist": 8, "elbow.flex": 5, "forearm.pron": 40 },
  end: { "clavicle.prot": -15, "shoulder.elev": 60, "shoulder.plane": -40, "shoulder.twist": 20, "elbow.flex": 100 },
  flare: [20, 60],
  cue: {
    ...T_BAR_CUES,
    flare: "Allow your elbows naturally to flare out away from your sides to whichever degree you prefer and feel comfortable to you.",
    lower: "While you do not have to lower the bar extremely slowly, you should avoid letting the bar drop abruptly in an uncontrolled fashion.",
  },
});
