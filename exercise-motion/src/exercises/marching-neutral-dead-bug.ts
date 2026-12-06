import { deadBug } from "./_g01-dead-bug";

export const spec = deadBug({
  id: "marching-neutral-dead-bug",
  catalogId: "2775c6f170d880fd8e05f7964e101ea3",
  name: "Marching Neutral Dead Bug",
  spine: "neutral",
  limbs: "legs",
  cues: {
    tabletop: "At the top, both of your knees should be stacked vertically above your hips.",
    spine:
      "In this starting position, your lower back should be near a neutral position with the natural mild curvature you have when normally standing upright rather than being excessively arched or flattened.",
    still: "All the movement should occur from your hip and knee as your spine remains motionless.",
    range: "With sufficient core control, you can finish with your leg parallel to the ground as your knee is fully straightened.",
    others: "While keeping one leg stationary, slowly lower your other leg toward the ground while straightening its knee.",
    hands: "However, a normal arch should allow you to feel your lower back with your hand while your hand remains on the ground.",
  },
});
