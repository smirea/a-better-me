import { floorSitUp } from "./_g01-floor-sit-up";
import { SIT_UP_CUES } from "./_g01-sit-up-cues";

export const spec = floorSitUp({
  id: "bodyweight-sit-up-with-hands-behind-head",
  catalogId: "1a35c6f170d8800db688c4776155d095",
  name: "Bodyweight Sit-Up With Hands Behind Head",
  arms: "behind-head",
  neck: [-2, 8],
  cues: {
    ...SIT_UP_CUES,
    feet: "You optionally can hook the tops of your feet under a sturdy object like a couch (while your soles are still flat on the ground), which is recommended to help stabilize your body during this exercise.",
    arms: "If a scale were fixed to the back of your head, it should not detect any force from your fingertips as you keep your hands relaxed throughout the exercise, rather than pulling your head.",
    neck: "Your neck should be near a neutral position, like when you are normally standing upright, looking straight ahead. Keep your neck in this position during the exercise.",
  },
});
