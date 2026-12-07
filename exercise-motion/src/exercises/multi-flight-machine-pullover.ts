import { sideOnFlight } from "./_g20-multi-flight";

// The catalog also says "In the starting position, you should be standing upright with your arm directed down toward
// the ground", the front raise's template line; its technique starts overhead ("reach up and firmly grasp the handle",
// "rotate the handles as high up as your machine allows") and sweeps "down and back", which is what is built.
export const spec = sideOnFlight({
  id: "multi-flight-machine-pullover",
  catalogId: "39a5c6f170d88075895df332b966b775",
  name: "Multi-Flight Machine Pullover",
  loadKg: 15,
  move: "pullover",
  cues: {
    pivot: "While facing sideways relative to the weight stack and toward the handle you will use, align the side of your shoulder (that you will train during this set) with the machine’s pivot point.",
    grip: "With your arm closer to the handle, reach up and firmly grasp the handle with your palm facing backward (i.e., overhand grip) while standing with a “proud chest” posture.",
    elbow: "Based on your preference, you can keep your elbow fully straight or maintain a slight bend in your elbow throughout the exercise.",
    start: "If you are using a multi flight machine that lets you adjust the starting position of its handles, rotate the handles as high up as your machine allows.",
    finish: "Sweep your arm down and back in an arcing manner to pull the handle toward you until it is right by your thigh.",
    still: "All the movement should occur from shoulder motion while you keep your legs and torso stationary throughout the exercise.",
    lower: "Reverse the motion by letting your arm move forward and upward toward the starting position in a controlled manner.",
    feet: "Select your desired load with the machine’s loading pin, and stand on the foot plate.",
    chest: "With your arm closer to the handle, reach up and firmly grasp the handle with your palm facing backward (i.e., overhand grip) while standing with a “proud chest” posture.",
  },
});
