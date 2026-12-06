import { backPadSquat, LEVER_SQUAT_CUES } from "./_g18-back-pad-squat";

export const spec = backPadSquat({
  id: "pendulum-squat",
  catalogId: "1a25c6f170d8800b8768c160b4808e67",
  name: "Pendulum Squat",
  kg: 60,
  kind: "pendulum",
  stanceX: 0.16,
  toeOut: 0.25,
  heelAlong: 0.16,
  top: { y: 1.2, z: -0.24, pitch: -10, hip: 4, knee: 8, ankle: -32 },
  bottom: { y: 0.6, z: -0.3, pitch: -33, hip: 95, knee: 122, ankle: 20 },
  bottomKnee: [112, 120],
  ...LEVER_SQUAT_CUES,
  cues: { ...LEVER_SQUAT_CUES.cues, neck: "Keep your neck near a neutral position, like when you are normally looking straight ahead while standing upright." },
});
