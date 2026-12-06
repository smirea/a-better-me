import { armTricepsExtensionMachine } from "../machines";
import { padArmExercise, stackRig } from "./_pad-arm";

export const spec = padArmExercise({
  id: "machine-triceps-extension",
  catalogId: "2985c6f170d8800b94d6cc7918bfe6db",
  name: "Machine Triceps Extension",
  loadKg: 25,
  rig: stackRig("arm-triceps-extension", armTricepsExtensionMachine),
  mode: "extension",
  bentDeg: 118,
  style: "neutral",
  sitting: {
    "root.pitch": 10,
    "hip.flex": 82,
    "hip.abd": 8,
    "knee.flex": 72,
    "lumbar.flex": 3,
    "thoracic.flex": 5,
    "shoulder.elev": 62,
    "shoulder.plane": 88,
    "shoulder.twist": 0,
    "forearm.pron": 0,
  },
  shouldersBehindPad: [-0.2, -0.11],
  cues: {
    pad: "While keeping your triceps in contact with the arm pad, press the handles away from you by straightening your elbows.",
    pivot: "Position the back of your upper arms and elbows on top of the arm pad as your elbows are aligned with the machine’s pivot point.",
    grip: "Firmly grasp the handles with your elbows bent and palms facing in toward each other.",
    wrists: "With the appropriate set-up, you should now feel stable in the starting position.",
    start: "Move through the full range of motion permitted by the machine to return to the starting position with your elbows as close to fully bent as you can achieve.",
    still: "As the rest of your body remains stationary, all the movement should occur from your forearms arcing forward through elbow motion.",
    lower: "Reverse the movement by allowing your elbows to bend in a controlled manner to bring the handles backward.",
    feet: "Remain seated with your feet planted on the foot bar or ground throughout your set.",
  },
});
