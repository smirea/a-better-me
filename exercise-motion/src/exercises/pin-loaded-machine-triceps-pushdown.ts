import { sideArmExercise } from "./_side-arm";

export const spec = sideArmExercise({
  id: "pin-loaded-machine-triceps-pushdown",
  catalogId: "3b55c6f170d8800982aec9cb5ae2d235",
  name: "Pin-Loaded Machine Triceps Pushdown",
  loadKg: 25,
  plate: false,
  kind: "pushdown",
  bentDeg: 112,
  cues: {
    pads: "Firmly grasp the handles and position your upper arms by your sides with your elbows bent; your triceps should now be resting against the arm pads and your elbows aligned with the pivot points.",
    grip: "Firmly grasp the handles and position your upper arms by your sides with your elbows bent.",
    start: "Allow your elbows to bend through the full range of motion in which the machine provides resistance.",
    full: "While keeping your upper arms stationary, press the handles down by fully straightening your elbows.",
    still: "As the rest of your body remains stationary, all the movement should occur from your forearms arcing forward through elbow motion.",
    lower: "Reverse the movement by letting your elbows bend in a controlled manner to raise the handles into the starting position.",
    seat: "Select your desired weight with the loading pin, and sit down on the seat with your back against the back pad and your feet flat on the ground.",
  },
});
