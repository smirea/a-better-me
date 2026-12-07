import { sideOnFlight } from "./_g20-multi-flight";

export const spec = sideOnFlight({
  id: "lateral-raise-machine-front-raise",
  catalogId: "3895c6f170d88080b166f879970d462b",
  name: "Lateral Raise Machine Front Raise",
  loadKg: 10,
  move: "front-raise",
  cues: {
    pivot: "While facing sideways relative to the weight stack and away from the handle you will not use, align the side of your shoulder (that you will train during this set) with the machine’s pivot point.",
    grip: "With your arm closer to the handle, firmly grasp the handle with your palm facing backward (i.e., overhand grip).",
    elbow: "Based on your preference, you can keep your elbow fully straight or maintain a slight bend in your elbow throughout the exercise.",
    start: "In the starting position, you should be standing upright with your arm directed down toward the ground.",
    finish: "Sweep your arm forward and upward in an arcing manner to lift the handle near shoulder height.",
    still: "All the movement should occur from shoulder motion while you keep your legs and torso stationary throughout the exercise.",
    lower: "Reverse the motion by lowering your arm lower in toward the starting position in a controlled manner.",
    feet: "Select your desired load with the machine’s loading pin, and stand on the foot plate.",
  },
});
