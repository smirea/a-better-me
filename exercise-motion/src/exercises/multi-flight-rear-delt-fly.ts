import { hingedFly } from "./_g20-multi-flight";

export const spec = hingedFly({
  id: "multi-flight-rear-delt-fly",
  catalogId: "3895c6f170d880f58c37ec914c041543",
  name: "Multi-Flight Rear Delt Fly",
  loadKg: 20,
  working: ["L", "R"],
  cues: {
    setup: "Adjust the machine to a setting that will align the machine’s pivot points with the height of your shoulders once you are standing on the foot plate while leaning forward at your hips.",
    grip: "Incline your torso as close to horizontal as needed to grasp the handles with your elbows slightly bent and palms facing each other.",
    finish: "Sweep your arms out and away from each other in a wide, arcing motion until your elbows are near shoulder height.",
    hinge: "Statically maintain your hinged torso position and slightly bent elbows throughout the set as you avoid moving your lower body or lower back.",
    elbows: "Statically maintain your hinged torso position and slightly bent elbows throughout the set as you avoid moving your lower body or lower back.",
    lower: "In a controlled arcing manner, reverse the movement by letting your arms move down and in toward each other until you have returned to the starting position with your hands close together.",
    feet: "Select your desired load with the machine’s loading pin, and stand centered on the foot plate facing toward the machine with the handles slightly in front of your torso.",
  },
});
