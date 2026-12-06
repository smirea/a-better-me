import { standingTBarRowMachine } from "../machines";
import { standingLeverRow } from "./_standing-lever-rows";

export const spec = standingLeverRow({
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
  feet: { parts: (side) => `footplate_${side}`, y: 0.152, stanceX: 0.13, heelZ: -0.2 },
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
    feet: "You will be most stable when the entirety of the soles of your feet are in contact with the foot plates.",
    hinge: "Keep your torso in a fixed hinged position as you maintain the same angle of bend in your hips and knees throughout your set while keeping your core braced and your lower back near a neutral position.",
    back: "With your arms pointing down toward the handles, sit your hips backward while bending your knees until your hands are level with the handles. Keep your lower back flat and chest up rather than rounding your back.",
    reach: "Reverse the movement by lowering the bar in a controlled manner by allowing your elbows to move downward and forward until your elbows have finished extending and the bar has returned to the starting position.",
    flare: "Move your elbows through a path of motion that feels comfortable to you, which will typically involve keeping them tucked fairly close to your sides with this neutral grip rather than notably flaring your elbows away from your sides (which is typically more comfortable with a wider overhand grip).",
    apart: "During the lowering phase, your shoulder blades will naturally move apart from one another.",
    together: "As a cue for training your upper back muscles, you can think about squeezing your shoulder blades together at the top of the pull as if you were trying to pinch a pencil with your shoulder blades.",
    finish: "Pull through your available range of motion, which will typically result in your elbows being level with your torso or slightly behind your torso at the end of the lifting phase.",
    lower: "Reverse the movement by lowering the bar in a controlled manner by allowing your elbows to move downward and forward until your elbows have finished extending and the bar has returned to the starting position.",
  },
});
