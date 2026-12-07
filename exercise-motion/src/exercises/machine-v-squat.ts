import { backPadSquat, LEVER_SQUAT_CUES } from "./_g18-back-pad-squat";

export const spec = backPadSquat({
  id: "machine-v-squat",
  catalogId: "1a25c6f170d8809cbb0bc4413178b159",
  name: "Machine V-Squat",
  kg: 80,
  kind: "v",
  stanceX: 0.2,
  toeOut: 0.4,
  heelAlong: 0.14,
  top: { y: 1.16, z: -0.09, pitch: -3, hip: 4, knee: 6, ankle: 3 },
  bottom: { y: 0.66, z: -0.2, pitch: 20, hip: 110, knee: 112, ankle: 22 },
  bottomKnee: [100, 108],
  ...LEVER_SQUAT_CUES,
  cues: { ...LEVER_SQUAT_CUES.cues, lower: "While you do not have to perform an extremely slow lowering phase, you should avoid dropping down in an uncontrolled fashion." },
});
