import { preacherCurl } from "./_g20-pad-curls";

export const spec = preacherCurl({
  id: "single-arm-plate-loaded-machine-preacher-curl",
  catalogId: "2185c6f170d8807192f5fde56bf665f3",
  name: "Single Arm Plate-Loaded Machine Preacher Curl",
  loadKg: 15,
  plate: true,
  working: ["R"],
  cues: {
    pad: "While keeping your elbow and the back of your upper arm in contact with the arm pad, curl the handle upward and back toward you in an arcing motion by bending at your elbow until it is fully bent.",
    pivot:
      "With one arm, position the back of your upper arm and elbow on top of the arm pad as your elbow is aligned with the machine’s pivot point, which is the center about which the machine’s lever arm rotates.",
    grip: "While your arm is aligned with the front of your shoulder, firmly grasp the handle with your palm angled upward.",
    wrists: "Your wrist should be mostly straight throughout your set after grasping the handles.",
    start: "In the starting position, your elbow should be fully straightened to allow you to train through a full range of motion.",
    still: "While your one forearm moves through elbow motion, the rest of your body should remain stationary throughout your set.",
    lower: "After your elbow has fully bent, reverse the motion by lowering the handle in a slow and controlled manner until your elbow has returned to a fully straightened position.",
    feet: "After adding weight plates to the machine, sit down on the seat with your feet on the ground.",
    free: "For additional stability, you can use your other hand to hold onto the top of the arm pad, or you can place it wherever you prefer, so long as it does not touch the handle.",
  },
});
