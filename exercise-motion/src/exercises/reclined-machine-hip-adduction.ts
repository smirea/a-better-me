import { ABDUCTOR_CUES, hipAbductor } from "./_g19-hip-abductor";

export const spec = hipAbductor({
  id: "reclined-machine-hip-adduction",
  catalogId: "2715c6f170d8804ca482f3f6c6cae592",
  name: "Reclined Machine Hip Adduction",
  loadKg: 60,
  plate: false,
  posture: "reclined",
  adduction: true,
  cues: { torso: ABDUCTOR_CUES.reclined, lower: ABDUCTOR_CUES.lowerIn },
});
