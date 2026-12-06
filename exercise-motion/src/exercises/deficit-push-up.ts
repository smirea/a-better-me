import { anchorPoint } from "../body";
import { platePile } from "../machines";
import { keepAbove } from "../solver";
import { FLARE, flatHands, pushUp } from "./_g02-push-up";

/**
 * Two stacks of three 10 kg plates, "mildly outside shoulder width apart": a 9.4 cm deficit against the catalog's
 * "about 4in (10cm)", the palms on their inner halves.
 */
const left = platePile("platesL", 10, 3, [0.36, 0.25]);
const right = platePile("platesR", 10, 3, [-0.36, 0.25]);
const TOP = left.top.origin[1];

export const spec = pushUp({
  id: "deficit-push-up",
  catalogId: "1a05c6f170d8807e94eec0bc1e8af713",
  name: "Deficit Push-Up",
  hands: flatHands(0.31, 0.25, 10, TOP, undefined, 0.002),
  flare: {
    ...FLARE.moderate,
    cue: "This commonly results in the upper arms forming approximately 45-75-degree angles with the torso (when viewed from above) at the bottom of the push-up.",
  },
  depth: {
    check: {
      id: "chest-below-hands",
      label: "Chest sinks below the hands",
      cue: "you should be able to reach the point where your chest is at least slightly lower than your hands if you have normal mobility.",
      evaluate: ({ body, frames, bottom }) => {
        const drop = TOP - anchorPoint(body, frames[bottom], "chestFront").y;
        return { pass: drop >= 0.01, measured: `chest surface ${(drop * 100).toFixed(1)} cm below the plates' tops at the bottom` };
      },
    },
    goals: (body) => [({ frame, push }) => push(300 * (anchorPoint(body, frame, "chestFront").y - (TOP - 0.03)))],
    keepOff: (body) => [keepAbove(body, "chestFront", 0.02, 180)],
  },
  cues: {
    lowering:
      "There is no need to lower yourself extremely slowly, but you should actively control the entire descent, rather than dropping in an uncontrolled fashion.",
    blades:
      "allow your shoulder blades to pull back together as you lower yourself, which will result in you having a “proud chest posture” at the bottom instead of having your shoulders rounded forward.",
  },
  props: [...left.props, ...right.props],
  propState: () => [...left.states, ...right.states],
});
