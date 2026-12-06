import { deadBug } from "./_g01-dead-bug";

export const spec = deadBug({
  id: "two-arms-two-legs-dead-bug",
  catalogId: "2a25c6f170d880e993b3f026d67b74c1",
  name: "Two-Arms Two-Legs Dead Bug",
  spine: "flat",
  limbs: "all",
  cues: {
    tabletop:
      "At the top, both of your knees should be stacked vertically above your hips, and your arms should be vertically stacked above your shoulders.",
    spine: "Press your lower back lightly into the floor to flatten your lower back, and continue doing so throughout your set.",
    still: "All the movement should occur from your shoulders, hips, and knees as your spine remains motionless.",
    range:
      "With sufficient core control, you can finish with your arms and legs parallel to the ground as they are fully straightened. From this position, you can gently tap the ground with your hands and heels simultaneously.",
  },
});
