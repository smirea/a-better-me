import { Vector3 } from "three";
import { anchorPoint, sideSign, type Body, type Frame, type Side } from "../body";
import { keepAbove } from "../solver";
import { FLARE, flatHands, pushUp } from "./_g02-push-up";

/** Index fingers and thumbs angled inward under the chest: each hand turned 35° in, palms 11.5 cm off the midline so the fingers meet cleanly without crossing. */
const IN = (35 * Math.PI) / 180;
const fingers = (side: Side) => new Vector3(-sideSign(side) * Math.sin(IN), 0, Math.cos(IN));

/** How far the chest's surface sits above the higher of the two hands' backs. */
const chestOverHands = (body: Body, frame: Frame) =>
  Math.min(anchorPoint(body, frame, "chestFront").y, anchorPoint(body, frame, "sternum").y) -
  Math.max(anchorPoint(body, frame, "handBack_L").y, anchorPoint(body, frame, "handBack_R").y);

export const spec = pushUp({
  id: "diamond-push-up",
  catalogId: "2335c6f170d880b3bf05fbd3fe896667",
  name: "Diamond Push-Up",
  hands: flatHands(0.115, 0.17, 0, 0, fingers),
  flare: FLARE.tucked,
  depth: {
    check: {
      id: "chest-touches-hands",
      label: "Chest touches the hands",
      cue: "bend your elbows to lower your chest in a controlled manner until it lightly touches your hands.",
      evaluate: ({ body, frames, bottom }) => {
        const gap = chestOverHands(body, frames[bottom]);
        return { pass: gap >= -0.005 && gap <= 0.025, measured: `chest surface ${(gap * 100).toFixed(1)} cm above the backs of the hands at the bottom` };
      },
    },
    goals: (body) => [({ frame, push }) => push(300 * (chestOverHands(body, frame) - 0.012))],
    keepOff: (body) => [keepAbove(body, "chestFront", 0.03, 180), keepAbove(body, "sternum", 0.03, 180)],
  },
  cues: {
    blades:
      "allow your shoulder blades to pull back together as you lower yourself, which will result in you having a “proud chest posture” by the time you contact your hands",
  },
});
