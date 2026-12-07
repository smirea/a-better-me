import { chestToFloor, FLARE, flatHands, pushUp } from "./_g02-push-up";

/** Hands "directly underneath your shoulders (i.e., shoulder width apart)", on the knees, elbows tucked. */
export const spec = pushUp({
  id: "kneeling-close-grip-push-up",
  catalogId: "2305c6f170d88078a76adb67cce87454",
  name: "Kneeling Close Grip Push-Up",
  knees: true,
  hands: flatHands(0.2, 0.25, 5),
  flare: FLARE.tucked,
  depth: chestToFloor("lower your chest toward the ground in a controlled manner as you bend your elbows until you are able to contact the ground with your chest."),
  cues: {
    line: "you should still be able to draw a straight line from your thighs through your hips to your torso at the bottom of the rep.",
  },
});
