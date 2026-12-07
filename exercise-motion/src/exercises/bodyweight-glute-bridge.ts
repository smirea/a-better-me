import { bridge, flatFeet } from "./_g02-bridge";

/** Feet "shoulder-width apart", soles flat, knees bent past 90° at the bottom. */
export const spec = bridge({
  id: "bodyweight-glute-bridge",
  catalogId: "1a35c6f170d88098b977ca8114fdbe46",
  name: "Bodyweight Glute Bridge",
  feet: flatFeet(0.18, 0.47, "Lie down with your back on the ground or an exercise mat, and bend your knees to at least 90 degrees to position the soles of your feet flat on the ground."),
  lineCue: "At the end of the lifting phase, you should be able to draw a straight line from your knee through your hip to your shoulder when viewed from the side.",
  bottomCue: "Reverse the movement by lowering your hips in a controlled manner until you can lightly contact the ground with your buttocks.",
  loweringCue: "You do not have to perform an extremely slow lowering phase, but you should actively control the descent with your glutes rather than letting your hips drop abruptly.",
});
