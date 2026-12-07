import { hackSquat, LYING_HACK } from "./_g18-body-moving-press";

export const spec = hackSquat({
  id: "horizontal-hack-squat",
  catalogId: "3575c6f170d880b4a611eae88e33ed83",
  name: "Horizontal Hack Squat",
  kg: 90,
  kind: "lying",
  heelAlong: 0.38,
  stanceX: 0.17,
  toeOut: 0.1,
  hints: {
    start: { ...LYING_HACK, "root.y": 0.55, "root.z": 0.1, "hip.flex": 15, "knee.flex": 10, "ankle.dorsi": -10 },
    end: { ...LYING_HACK, "root.y": 0.47, "root.z": 0.55, "hip.flex": 110, "knee.flex": 105, "ankle.dorsi": 20 },
  },
  topKnee: 10,
  depth: {
    cue: "Adjust the sled to a distance away from the foot platform that allows you to squat through a full range of motion without rounding your lower back.",
    lo: 85,
    hi: 125,
  },
  cues: {
    lockout: "Based on your preference, you can finish with your knees fully straightened or ever so slightly bent.",
    stop: "A sign of an appropriately controlled movement is having the weights you selected lightly contact the rest of the weight stack at the end range.",
    knees: "Strive to keep each knee aligned with the second toe (the toe next to your big toe) or the third toe of that side’s foot as you avoid letting your knees cave inward relative to your feet.",
    range: "Reverse the movement by bending at your knees and hips in a controlled manner until you have returned to the starting position.",
    back: "Continue keeping your back and the back of your hip bones snugly up against the backrest.",
    neck: "Regardless, keep your neck near a neutral position, like when you are normally looking straight ahead while standing upright.",
  },
});
