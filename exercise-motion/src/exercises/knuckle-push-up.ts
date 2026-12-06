import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { deg } from "../math";
import { chestToFloor, fists, pushUp } from "./_g02-push-up";

const wristsStraight: FormCheck = {
  id: "wrists-straight",
  label: "Wrists stay straight on the fists",
  cue: "In this “on all fours” position, your palms should be facing in toward each other with straight wrists",
  evaluate: (context) =>
    everyFrame(
      context,
      (_, a) => Math.max(...["L", "R"].flatMap((s) => [Math.abs(deg(a[`wrist_${s}.flex`])), Math.abs(deg(a[`wrist_${s}.dev`]))])),
      12,
      "° of wrist bend",
    ),
};

/** On the fists, "slightly outside shoulder width apart", palms facing each other. */
export const spec = pushUp({
  id: "knuckle-push-up",
  catalogId: "2325c6f170d880148924f4d544fa58ed",
  name: "Knuckle Push-Up",
  hands: fists(0.24, 0.25),
  flare: {
    lo: 30,
    hi: 60,
    aim: [35, 55],
    label: "Elbows flare a little",
    cue: "This commonly results in the upper arms forming approximately 30-60-degree angles with the torso (when viewed from above) at the bottom of the push-up.",
  },
  depth: chestToFloor(),
  topHints: { "forearm.pron": 0, "wrist.flex": 0, "wrist.dev": 0 },
  bottomHints: { "forearm.pron": 0, "wrist.flex": 0, "wrist.dev": 0 },
  extraChecks: [wristsStraight],
});
