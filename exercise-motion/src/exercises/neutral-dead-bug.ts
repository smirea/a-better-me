import { deadBug } from "./_g01-dead-bug";

export const spec = deadBug({
  id: "neutral-dead-bug",
  catalogId: "1a45c6f170d88051b565eb1ea43255bc",
  name: "Neutral Dead Bug",
  spine: "neutral",
  limbs: "contralateral",
  cues: {
    tabletop:
      "At the top, both of your knees should be stacked vertically above your hips, and your arms should be vertically stacked above your shoulders.",
    spine:
      "In this starting position, your lower back should be near a neutral position with the natural mild curvature you have when normally standing upright rather than being excessively arched or flattened.",
    still: "All the movement should occur from your right shoulder, left hip, and left knee as your spine remains motionless.",
    range:
      "With sufficient core control, you can finish with your arm and leg parallel to the ground as they are fully straightened. From this position, you can gently tap the ground with your hand and heel simultaneously.",
    others: "Keep your left arm and right leg completely stationary.",
  },
});
