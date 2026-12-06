import { bridge, heelsDown } from "./_g02-bridge";

/** Only the backs of the heels down, near shoulder width, the knees moderately bent. */
export const spec = bridge({
  id: "hamstring-bridge",
  catalogId: "1d85c6f170d880fe9e2fd2ecaced1feb",
  name: "Hamstring Bridge",
  feet: heelsDown(0.18, 0.8),
  lineCue: "At the end of the lifting phase, you should be able to draw a straight line from your thighs through your hips to your torso.",
  bottomCue: "Reverse the movement by lowering your hips in a controlled manner until you are able to lightly contact the ground with your buttocks.",
  loweringCue: "Reverse the movement by lowering your hips in a controlled manner until you are able to lightly contact the ground with your buttocks.",
});
