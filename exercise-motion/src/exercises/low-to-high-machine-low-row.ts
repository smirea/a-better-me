import { anchorPoint, SIDES } from "../body";
import { leverRowLowMachine } from "../machines";
import { seatedLeverRow } from "./_lever-rows";

export const spec = seatedLeverRow({
  id: "low-to-high-machine-low-row",
  catalogId: "2ad5c6f170d88073b499feb22416b456",
  name: "Low-To-High Machine Low Row",
  defaultLoadKg: 30,
  loadUnit: "perSide",
  machine: leverRowLowMachine,
  handle: "neutral",
  style: "neutral",
  load: "plates",
  seatZ: -0.27,
  start: {
    "clavicle.prot": 15,
    "shoulder.elev": 70,
    "shoulder.plane": 90,
    "shoulder.twist": 0,
    "elbow.flex": 5,
    "forearm.pron": 10,
  },
  end: { "clavicle.prot": -15, "shoulder.elev": 40, "shoulder.plane": -70, "elbow.flex": 90 },
  startElev: [60, 80],
  endElbow: [80, 100],
  checks: [
    {
      id: "upward-path",
      label: "Handles rise as they come back",
      cue: "Instead of moving straight backward in a fully horizontal direction, this machine type will normally have its handles move at an upward angle while you pull them backward.",
      evaluate: ({ body, frames, top, bottom }) => {
        const rise = Math.min(...SIDES.map((side) => anchorPoint(body, frames[bottom], `grip_${side}`).y - anchorPoint(body, frames[top], `grip_${side}`).y)) * 100;
        return { pass: rise >= 8 && rise <= 20, measured: `handles rise ${rise.toFixed(1)} cm over the pull` };
      },
    },
  ],
  cue: {
    chest: "Keep your torso in contact with the chest pad throughout the set.",
    reach: "If your machine has an adjustable chest pad, set it to a position that allows you to just grasp the handles when your arms are fully outstretched with straight elbows.",
    apart: "Your shoulder blades will naturally move apart from one another, but you can exaggerate this motion by intentionally allowing the weight to pull them further apart than your resting position at the end, which will stretch your upper back muscles.",
    together: "Pull the handles back toward you by driving your elbows backward while bending them. Simultaneously pull your shoulder blades back together.",
    finish: "Pull through your full range of motion, which will typically result in your elbows being slightly behind your torso or at least level with your torso at the end of the lifting phase.",
    back: "While you do not have to perform this step extremely slowly, you should avoid letting the weight abruptly yank your arms forward in an uncontrolled fashion.",
  },
});
