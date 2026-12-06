import { PLANK_CUES, staticPlank } from "./_g01-front-plank";

export const spec = staticPlank({
  id: "stability-ball-plank",
  catalogId: "2785c6f170d880e2a185cdf3fda20df9",
  name: "Stability Ball Plank",
  arms: "ball",
  cues: {
    ...PLANK_CUES,
    line: "In this position, you should be able to draw a straight line from your legs through your hips to your shoulders when viewed from the side.",
    chest: "Do not allow your chest to sag, as this can cause your shoulder blades to pinch together.",
    arms: "Lean forward enough so that your shoulders are directly above your elbows.",
    feet: "Position your feet approximately hip-width apart with your soles facing backward.",
  },
});
