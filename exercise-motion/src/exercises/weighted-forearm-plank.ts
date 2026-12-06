import { PLANK_CUES, staticPlank } from "./_g01-front-plank";

export const spec = staticPlank({
  id: "weighted-forearm-plank",
  catalogId: "32e5c6f170d880fd875efafdc79958df",
  name: "Weighted Forearm Plank",
  arms: "forearm",
  plateKg: 20,
  cues: {
    ...PLANK_CUES,
    arms: "Prop your forearms onto the ground with your upper arms directed straight down such that they are approximately perpendicular to the ground.",
    feet: "In this position, your feet should be approximately hip-width apart, with your heels facing backward.",
  },
});
