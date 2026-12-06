import { armHorizontalCurlMachine } from "../machines";
import { padArmExercise, stackRig } from "./_pad-arm";

export const spec = padArmExercise({
  id: "machine-horizontal-biceps-curl",
  catalogId: "2f25c6f170d880c0ae20d65312649ada",
  name: "Machine Horizontal Biceps Curl",
  loadKg: 25,
  rig: stackRig("arm-horizontal-curl", armHorizontalCurlMachine),
  mode: "curl",
  bentDeg: 132,
  style: "underhand",
  sitting: {
    "root.pitch": 4,
    "hip.flex": 85,
    "hip.abd": 8,
    "knee.flex": 75,
    "lumbar.flex": 2,
    "thoracic.flex": 4,
    "shoulder.elev": 74,
    "shoulder.plane": 88,
    "shoulder.twist": 0,
    "forearm.pron": -80,
  },
  // The trunk upright, the chest just behind the pad's top edge: the upper arms lie near level, so the shoulders sit
  // further back from the edge than on the steep preacher pad.
  shouldersBehindPad: [-0.24, -0.14],
  cues: {
    pad: "While keeping your elbows and triceps in contact with the arm pad, fully bend your elbows to curl the bar toward you.",
    pivot: "Position the back of your upper arms and elbows on top of the arm pad with your armpits just behind the pad.",
    grip: "Firmly grasp the handles with an approximately shoulder-width grip as your palms face upward.",
    wrists: "Your wrists should be mostly straight throughout your set after grasping the handles.",
    start: "In the starting position, your elbows should be fully straightened to allow you to train through a full range of motion.",
    still: "While your forearms move in an arc through elbow motion, the rest of your body should remain stationary throughout your set.",
    lower: "Reverse the motion by letting the bar move forward in a controlled manner until your elbows have returned to a fully straightened position.",
    feet: "After selecting your desired weight with the machine’s loading pin, sit down on the seat with your feet on the ground.",
  },
});
