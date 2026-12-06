import { armPreacherCurlStackMachine } from "../machines";
import { padArmExercise, stackRig } from "./_pad-arm";

export const spec = padArmExercise({
  id: "pin-loaded-machine-preacher-curl",
  catalogId: "1a15c6f170d880b08845d6f0fe186dd1",
  name: "Pin-Loaded Machine Preacher Curl",
  loadKg: 25,
  rig: stackRig("arm-preacher-curl-stack", armPreacherCurlStackMachine),
  mode: "curl",
  bentDeg: 132,
  style: "underhand",
  sitting: {
    "root.pitch": 12,
    "hip.flex": 80,
    "hip.abd": 8,
    "knee.flex": 70,
    "lumbar.flex": 4,
    "thoracic.flex": 6,
    "shoulder.elev": 60,
    "shoulder.plane": 88,
    "shoulder.twist": 0,
    "forearm.pron": -75,
  },
  // Shoulders behind the pad's top edge, armpits over it: leaning further puts the weight of the trunk on the arms.
  shouldersBehindPad: [-0.16, -0.08],
  cues: {
    pad: "While keeping your elbows and the back of your upper arms in contact with the arm pad, curl the handles upward and back toward you in an arcing motion by bending at your elbows until they are fully bent.",
    pivot:
      "Position the back of your upper arms and elbows on top of the arm pad as your elbows are aligned with the machine’s pivot point, which is the center about which the machine’s lever arm rotates that is denoted by a small dot or circle in some machines.",
    grip: "Firmly grasp the handles with your hands approximately shoulder width apart as your palms are angled upward.",
    wrists: "Your wrists should be mostly straight throughout your set after grasping the handles.",
    start: "In the starting position, your elbows should be fully straightened to allow you to train through a full range of motion.",
    still: "While your forearms move through elbow motion, the rest of your body should remain stationary throughout your set.",
    lower: "After your elbows have fully bent, reverse the motion by lowering the handles in a slow and controlled manner until your elbows have returned to a fully straightened position.",
    feet: "After selecting your desired weight with the machine’s loading pin, sit down on the seat with your feet on the ground.",
  },
});
