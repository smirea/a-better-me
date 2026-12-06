import { sideArmExercise } from "./_side-arm";

export const spec = sideArmExercise({
  id: "machine-biceps-curl-with-arms-at-sides",
  catalogId: "1a15c6f170d8800ba699c5125f79af15",
  name: "Machine Biceps Curl With Arms At Sides",
  loadKg: 20,
  plate: false,
  kind: "curl",
  bentDeg: 128,
  cues: {
    pads: "Curl the handles upward by bending at your elbows while keeping your upper arms pinned against the machine’s arm pads (rather than allowing your upper arms to swing forward).",
    grip: "After positioning your triceps against the machine’s upper arm pads, grasp the handles with an underhand grip that results in your palms facing forward.",
    start: "Starting from a position where your elbows are straight, curl the handles upward by bending at your elbows.",
    full: "After your elbows have fully bent, reverse the motion by lowering the handles in a controlled manner until your elbows have straightened.",
    still: "Sit down on its seat with an upright posture, your feet flat on the floor, and your back against the backrest.",
    lower: "After your elbows have fully bent, reverse the motion by lowering the handles in a controlled manner until your elbows have straightened.",
    seat: "Select your desired weight with the machine’s loading pin, and sit down on its seat with an upright posture, your feet flat on the floor, and your back against the backrest.",
  },
});
