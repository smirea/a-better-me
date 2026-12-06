import { chestToFloor, FLARE, flatHands, pushUp } from "./_g02-push-up";

export const spec = pushUp({
  id: "kneeling-push-up",
  catalogId: "1a05c6f170d88083b873d58cf6251e56",
  name: "Kneeling Push-Up",
  knees: true,
  hands: flatHands(0.31, 0.25, 10),
  flare: {
    ...FLARE.moderate,
    cue: "This commonly results in the upper arms forming approximately 45-75-degree angles with the torso (when viewed from above) at the bottom of the push-up.",
  },
  depth: chestToFloor("lower your chest in a controlled manner by bending your elbows until you can lightly touch the ground with your chest."),
  cues: {
    line: "you should still be able to draw a straight line from your thighs through your torso at the bottom of the rep.",
  },
});
