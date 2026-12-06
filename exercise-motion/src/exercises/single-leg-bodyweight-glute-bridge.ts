import { bridge, flatFeet } from "./_g02-bridge";

/** The left foot down near hip width, the right thigh marched up with the knee bent, as the photo shows. */
export const spec = bridge({
  id: "single-leg-bodyweight-glute-bridge",
  catalogId: "1a35c6f170d88042b608da098f0a9af6",
  name: "Single Leg Bodyweight Glute Bridge",
  feet: flatFeet(0.11, 0.47, "Lie down with your back on the ground or an exercise mat. Bend your knees to at least 90 degrees to position the soles of your feet flat on the ground with your feet near hip-width apart.", ["L"]),
  single: "L",
  lineCue:
    "At the end of the lifting phase, you should be able to draw a straight line from your knee through your hip to your shoulder when viewed from the side (on the side of your body with the foot contacting the ground).",
  bottomCue: "Reverse the movement by lowering your hips in a controlled manner until you are able to contact the ground with your buttocks lightly.",
  loweringCue: "You do not have to perform an extremely slow lowering phase, but you should actively control the descent with your glutes rather than letting your hips drop abruptly.",
});
