import { CRUNCH_CUES, floorCrunch } from "./_g01-floor-crunch";

export const spec = floorCrunch({
  id: "bodyweight-crunch-with-hands-behind-head",
  catalogId: "1a35c6f170d880ecbc83f9cf5358a9ba",
  name: "Bodyweight Crunch With Hands Behind Head",
  arms: "behind-head",
  cues: {
    ...CRUNCH_CUES,
    arms: "If a scale were fixed to the back of your head, it should not detect any force from your fingertips as you keep your hands relaxed throughout the exercise, rather than pulling your head.",
  },
});
