import { sidePlankExercise } from "./_g01-side-plank";

export const spec = sidePlankExercise({
  id: "side-plank-with-dynamic-leg-lift",
  catalogId: "2465c6f170d88096a94ddcb5ba527193",
  name: "Side Plank With Dynamic Leg Lift",
  kind: "lift",
  cues: {
    front: "You should now be able to draw a straight line from your head through your belly button to the center point between your feet when viewed from the front.",
    top: "You should also be able to draw a straight line from your heel through your hip to your shoulder when viewed from the top.",
    lift: "Lift your top leg straight up through your hip’s available range of motion. Keep the rest of your body completely stationary in the same position you assumed from step 1.",
    rotate: "Avoid rotating your top leg when lifting it up. Your kneecap and toes should be pointing straight forward the whole time.",
    lower: "In a controlled manner, lower your top leg straight down until the inner aspect of its foot lightly contacts the inner aspect of your bottom foot.",
  },
});
