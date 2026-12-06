import { ABDUCTOR_CUES, hipAbductor } from "./_g19-hip-abductor";

export const spec = hipAbductor({
  id: "reclined-machine-hip-abduction",
  catalogId: "2715c6f170d880968598e22593be442d",
  name: "Reclined Machine Hip Abduction",
  loadKg: 60,
  plate: false,
  posture: "reclined",
  adduction: false,
  cues: { torso: ABDUCTOR_CUES.reclined, lower: ABDUCTOR_CUES.lower },
});
