import { chestToFloor, FLARE, flatHands, pushUp } from "./_g02-push-up";

/** Hands "about twice shoulder width distance apart" on the knees. */
export const spec = pushUp({
  id: "kneeling-wide-grip-push-up",
  catalogId: "2305c6f170d8800693c2e97be7e4ff71",
  name: "Kneeling Wide Grip Push-Up",
  knees: true,
  hands: flatHands(0.4, 0.25, 15),
  flare: {
    ...FLARE.wide,
    cue: "For many people, this can result in the upper arms forming at least 60-degree angles with the torso at the bottom of a wide grip push-up",
  },
  depth: chestToFloor("lower your chest toward the ground in a controlled manner as you bend your elbows until you are able to contact the ground with your chest."),
  cues: {
    line: "you should still be able to draw a straight line from your thighs through your hips to your torso at the bottom of the rep.",
  },
});
