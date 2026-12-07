import { floorSitUp } from "./_g01-floor-sit-up";
import { SIT_UP_CUES } from "./_g01-sit-up-cues";

export const spec = floorSitUp({
  id: "bodyweight-sit-up-with-hands-on-floor",
  catalogId: "1a35c6f170d880f3b162c9b459eca0c6",
  name: "Bodyweight Sit-Up With Hands On Floor",
  arms: "floor",
  neck: [2, 9],
  armsMove: "Allow your hands to slide forward on the ground progressively as your torso lifts up.",
  cues: SIT_UP_CUES,
});
