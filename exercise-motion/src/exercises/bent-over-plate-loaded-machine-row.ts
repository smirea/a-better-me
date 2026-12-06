import { leverRowBentOverMachine } from "../machines";
import { standingLeverRow } from "./_standing-lever-rows";

// The catalog has no instructions for this row; its cues are the standard bent-over row's, as the T-bar row words them.
export const spec = standingLeverRow({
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
  start: {
    "clavicle.prot": 15,
    "shoulder.elev": 60,
    "shoulder.plane": 90,
    "shoulder.twist": 0,
    "elbow.flex": 5,
    "forearm.pron": 0,
  },
  end: { "clavicle.prot": -15, "shoulder.elev": 50, "shoulder.plane": -70, "shoulder.twist": 10, "elbow.flex": 105 },
  flare: [0, 30],
  checks: [],
  cue: {
    feet: "Stand on the platform with the entirety of the soles of your feet in contact with it.",
    hinge: "Keep your torso in a fixed hinged position as you maintain the same angle of bend in your hips and knees throughout your set.",
    back: "Keep your lower back flat and chest up rather than rounding your back.",
    reach: "Lower the handles until your elbows have finished extending.",
    flare: "Keep your elbows tucked fairly close to your sides with this neutral grip.",
    apart: "During the lowering phase, your shoulder blades will naturally move apart from one another.",
    together: "Pull the handles up and back toward your torso while pulling your shoulder blades together.",
    finish: "Pull until your elbows are level with your torso or slightly behind it.",
    lower: "Lower the handles in a controlled manner rather than letting them drop.",
  },
});
