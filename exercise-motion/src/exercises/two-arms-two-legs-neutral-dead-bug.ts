import { deadBug } from "./_g01-dead-bug";

export const spec = deadBug({
  id: "two-arms-two-legs-neutral-dead-bug",
  catalogId: "2b05c6f170d8807b8776cdfc9f03c27b",
  name: "Two-Arms Two-Legs Neutral Dead Bug",
  spine: "neutral",
  limbs: "all",
  cues: {
    tabletop:
      "At the top, both of your knees should be stacked vertically above your hips, and your arms should be vertically stacked above your shoulders.",
    spine:
      "In this starting position, your lower back should be near a neutral position with the natural mild curvature you have when normally standing upright, rather than being excessively arched or flattened.",
    still: "All the movement should occur from your shoulders, hips, and knees as your spine remains motionless.",
    range:
      "With sufficient core control, you can finish with your arms and legs parallel to the ground as they are fully straightened. From this position, you can gently tap the ground with your hands and heels simultaneously.",
  },
});
