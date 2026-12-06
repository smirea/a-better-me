import { padArmExercise, platePreacherRig } from "./_pad-arm";

export const spec = padArmExercise({
  id: "plate-loaded-machine-triceps-extension",
  catalogId: "2985c6f170d88033b7dbcb838dbd3faa",
  name: "Plate-Loaded Machine Triceps Extension",
  loadKg: 20,
  // The combo preacher with its horn re-pinned behind the lever, the same bar gripped overhand.
  rig: platePreacherRig("extension"),
  mode: "extension",
  bentDeg: 118,
  style: "overhand",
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
    "forearm.pron": 75,
  },
  shouldersBehindPad: [-0.22, -0.12],
  cues: {
    pad: "While keeping your triceps in contact with the arm pad, press the handles/hand pads away from you by straightening your elbows.",
    pivot: "Position the back of your upper arms and elbows on top of the arm pad as your elbows are aligned with the machine’s pivot point.",
    grip: "When using a machine with handles, whether it is most comfortable to grasp them with your palms facing each other (i.e., neutral grip) or facing forward (i.e., overhand grip) depends on how the handles are designed.",
    wrists: "If your machine has handles, firmly grasp them with your elbows bent.",
    start: "Move through the full range of motion permitted by the machine to return to the starting position with your elbows as close to fully bent as you can achieve.",
    still: "As the rest of your body remains stationary, all the movement should occur from your forearms arcing forward through elbow motion.",
    lower: "Reverse the movement by allowing your elbows to bend in a controlled manner to bring the handles/hand pads backward.",
    feet: "Remain seated with your feet planted on the foot bar or ground throughout your set.",
  },
});
