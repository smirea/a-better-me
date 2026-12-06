import { floorSitUp } from "./_g01-floor-sit-up";
import { SIT_UP_CUES } from "./_g01-sit-up-cues";

export const spec = floorSitUp({
  id: "weighted-sit-up",
  catalogId: "1a35c6f170d880e18fc2d6f5b3c283a8",
  name: "Weighted Sit-Up",
  arms: "chest-weight",
  kg: 10,
  neck: [0, 12],
  cues: {
    whole: "Given that this is a sit-up rather than a crunch, you will lift the entirety of your back up off the ground.",
    rounds: SIT_UP_CUES.rounds,
    chest: "You have reached the end of the lifting phase once you feel that you have fully rounded your back and cannot bring your chest closer toward your thighs. At the top, your chest should be facing forward.",
    feet: "You can optionally hook the tops of your feet under a sturdy object like a couch (while your soles are still flat on the ground), which is recommended to help stabilize your body during this exercise.",
    lowering: "Reverse the movement by allowing your back to uncurl in a controlled manner as you lower your back to the starting position.",
    arms: "Continue holding the weight close to your chest throughout your set.",
  },
});
