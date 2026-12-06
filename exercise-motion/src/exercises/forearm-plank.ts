import { PLANK_CUES, staticPlank } from "./_g01-front-plank";

export const spec = staticPlank({
  id: "forearm-plank",
  catalogId: "1a45c6f170d880fabcebd578763b9c46",
  name: "Forearm Plank",
  arms: "forearm",
  cues: {
    ...PLANK_CUES,
    arms: "Prop your forearms onto the ground with your upper arms directed straight down such that they are approximately perpendicular to the ground.",
  },
});
