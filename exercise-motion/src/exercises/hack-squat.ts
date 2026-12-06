import { backPadSquat, HACK_SQUAT_CUES } from "./_g18-back-pad-squat";

export const spec = backPadSquat({
  id: "hack-squat",
  catalogId: "1a25c6f170d88008a9adde9f71881c36",
  name: "Hack Squat",
  kg: 100,
  kind: "hack",
  ...HACK_SQUAT_CUES,
});
