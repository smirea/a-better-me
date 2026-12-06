import { fatGripDumbbellProp, propHandles } from "../machines";
import { standingCurl } from "./_standing-curl";

export const spec = standingCurl({
  id: "standing-fat-grip-dumbbell-hammer-curl",
  catalogId: "2a95c6f170d8807b8876cbb06d90c203",
  name: "Standing Fat Grip Dumbbell Hammer Curl",
  loadKg: 10,
  pronation: [-20, 20],
  handle: [65, 90],
  stanceX: 0.12,
  gripLabel: "Neutral grip throughout",
  armOut: 8,
  fullFlexDeg: 130,
  dumbbell: { prop: fatGripDumbbellProp, handle: propHandles("prop-dumbbell-fat").grip },
  cues: {
    stance:
      "In an approximately hip width stance, stand upright and hold the dumbbells by your sides with straight elbows as your palms are facing in toward your sides (resulting in a neutral grip that is also called a hammer grip).",
    grip: "Curl the dumbbells upward in an arcing manner by bending your elbows while keeping palms facing in toward each other.",
    upperArms: "Keep your upper arms fixed by your sides rather than allowing them to swing forward through shoulder motion.",
    full: "At the top of the curl, your elbows should be fully bent with your forearms touching your biceps.",
    extended: "Reverse the movement by lowering the dumbbells in a controlled manner until you have straightened your elbows.",
    sides: "Keep your upper arms fixed by your sides rather than allowing them to swing forward through shoulder motion.",
  },
});
