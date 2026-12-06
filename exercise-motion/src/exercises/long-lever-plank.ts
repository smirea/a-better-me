import { PLANK_CUES, staticPlank } from "./_g01-front-plank";

export const spec = staticPlank({
  id: "long-lever-plank",
  catalogId: "1a45c6f170d880d69885eaefae2ee848",
  name: "Long Lever Plank",
  arms: "longLever",
  cues: {
    ...PLANK_CUES,
    arms: "Positioning your elbows so that they are under your eyes (while still being shoulder width apart) is an appropriate starting point.",
  },
});
