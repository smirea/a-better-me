import { backPadSquat, LEVER_SQUAT_CUES } from "./_g18-back-pad-squat";

// The catalog has no instructions for this one; the cues are the standard machine-squat cues of its siblings.
export const spec = backPadSquat({
  id: "pin-loaded-machine-squat",
  catalogId: "3c85c6f170d8805b9b54ce019cd6b4e8",
  name: "Pin-Loaded Machine Squat",
  kg: 80,
  kind: "pin",
  stanceX: 0.16,
  toeOut: 0.25,
  heelAlong: 0.19,
  top: { y: 1.04, z: -0.05, pitch: 0, hip: 4, knee: 6, ankle: 0 },
  bottom: { y: 0.63, z: -0.21, pitch: 24, hip: 95, knee: 108, ankle: 28 },
  bottomKnee: [100, 112],
  ...LEVER_SQUAT_CUES,
});
