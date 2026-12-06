import { sideArmExercise } from "./_side-arm";

export const spec = sideArmExercise({
  id: "plate-loaded-machine-triceps-pushdown",
  catalogId: "3b25c6f170d88099bab5c480240fa61f",
  name: "Plate-Loaded Machine Triceps Pushdown",
  loadKg: 10,
  plate: true,
  kind: "pushdown",
  bentDeg: 112,
  cues: {
    pads: "Firmly grasp the handles and position your upper arms by your sides with your elbows bent; your triceps should now be resting against the arm pads and your elbows aligned with the pivot points.",
    grip: "Firmly grasp the handles and position your upper arms by your sides with your elbows bent.",
    start: "Allow your elbows to bend through the full range of motion in which the machine provides resistance.",
    full: "While keeping your upper arms stationary, press the handles down by fully straightening your elbows.",
    still: "As the rest of your body remains stationary, all the movement should occur from your forearms arcing forward through elbow motion.",
    lower: "Reverse the movement by letting your elbows bend in a controlled manner to raise the handles into the starting position.",
    seat: "Add weight plates of your desired load to the machine, and sit down on the seat with your back against the back pad and your feet flat on the ground.",
  },
});
