import { PLANK_CUES, staticPlank } from "./_g01-front-plank";

export const spec = staticPlank({
  id: "tall-plank",
  catalogId: "1a45c6f170d88028b4f5e2009e0298a7",
  name: "Tall Plank",
  arms: "tall",
  cues: {
    ...PLANK_CUES,
    arms: "Your upper arms should be directed straight down such that they are approximately perpendicular to the ground.",
    neck: "Keep your neck in a neutral position, as you would normally do when standing upright.",
  },
});
