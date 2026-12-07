import { bridge, heelsDown } from "./_g02-bridge";

/** The left heel down, the right thigh marched up with the knee bent: "Either position for the free leg is similarly viable". */
export const spec = bridge({
  id: "single-leg-hamstring-bridge",
  catalogId: "1db5c6f170d880b8bc06cf62acf06975",
  name: "Single Leg Hamstring Bridge",
  feet: heelsDown(0.11, 0.8, ["L"]),
  single: "L",
  lineCue: "At the end of the lifting phase, you should be able to draw a straight line from your thighs through your hips to your torso.",
  bottomCue: "Reverse the movement by lowering your hips in a controlled manner until you are able to lightly contact the ground with your buttocks.",
  loweringCue: "Reverse the movement by lowering your hips in a controlled manner until you are able to lightly contact the ground with your buttocks.",
});
