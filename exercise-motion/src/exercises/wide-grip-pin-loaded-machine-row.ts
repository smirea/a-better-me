import type { FormCheck } from "../exercise";
import { PIN_ROW_CUES, pinRow } from "./_g21-pin-row";

const wide: FormCheck = {
  id: "hands-wide",
  label: "Hands clearly outside shoulder width",
  cue: "Reach forward to grasp the horizontally directed handles firmly with your palms facing down (i.e., an overhand grip) and your hands clearly outside shoulder width.",
  evaluate: ({ body, frames, top }) => {
    const f = frames[top];
    const ratio = Math.abs(f.pos[body.index.wrist_L].x - f.pos[body.index.wrist_R].x) / Math.abs(f.pos[body.index.shoulder_L].x - f.pos[body.index.shoulder_R].x);
    return { pass: ratio >= 1.6, measured: `hands ${ratio.toFixed(2)}× the shoulders' width apart` };
  },
};

export const spec = pinRow({
  id: "wide-grip-pin-loaded-machine-row",
  catalogId: "2ae5c6f170d880d0bd81c87b1814c805",
  name: "Wide Grip Pin-Loaded Machine Row",
  defaultLoadKg: 40,
  grip: "wide",
  // "Set the seat to a height that situates the horizontal handles level with the middle of your chest": its top setting.
  seatOffset: 0.1,
  start: { "clavicle.prot": 18, "shoulder.elev": 88, "shoulder.plane": 75, "shoulder.twist": 20, "elbow.flex": 5, "forearm.pron": 80 },
  end: { "clavicle.prot": -15, "shoulder.elev": 80, "shoulder.plane": 0, "shoulder.twist": 35, "elbow.flex": 95 },
  flare: [65, 95],
  checks: [wide],
  cue: {
    ...PIN_ROW_CUES,
    feet: "Sit down with your chest resting snugly against the chest pad and your feet flat on the floor.",
    reach: "If your machine has an adjustable chest pad, set it to a position that allows you to grasp the horizontal handles when your arms are fully outstretched forward in front of you with straight elbows.",
    together:
      "At the end of your row, this should result in your upper arms being closer to forming a “T-shape” with your torso when viewed from behind, rather than being closer to being tucked by your sides (which can naturally occur with a closer grip).",
    back: "While you do not have to perform this step extremely slowly, you should avoid letting the weight abruptly yank your arms forward in an uncontrolled fashion.",
  },
});
