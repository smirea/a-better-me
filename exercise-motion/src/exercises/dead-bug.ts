import { deadBug } from "./_g01-dead-bug";

export const spec = deadBug({
  id: "dead-bug",
  catalogId: "2775c6f170d8801eb7ccd455a85f58ff",
  name: "Dead Bug",
  spine: "flat",
  limbs: "contralateral",
  cues: {
    tabletop:
      "At the top, both of your knees should be stacked vertically above your hips, and your arms should be vertically stacked above your shoulders.",
    spine: "Press your lower back lightly into the floor to flatten it, and continue doing so throughout your set.",
    still: "All the movement should occur from your right shoulder, left hip, and left knee as your spine remains motionless.",
    range:
      "With sufficient core control, you can finish with your arm and leg parallel to the ground as they are fully straightened. From this position, you can gently tap the ground with your hand and heel simultaneously.",
    others: "Keep your left arm and right leg completely stationary.",
  },
});
