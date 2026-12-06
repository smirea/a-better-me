import { ABDUCTOR_CUES, hipAbductor } from "./_g19-hip-abductor";

export const spec = hipAbductor({
  id: "reclined-plate-loaded-machine-hip-abduction",
  catalogId: "2715c6f170d8809d9053d14348011d17",
  name: "Reclined Plate-Loaded Machine Hip Abduction",
  loadKg: 45,
  plate: true,
  posture: "reclined",
  adduction: false,
  cues: { torso: ABDUCTOR_CUES.reclined, lower: ABDUCTOR_CUES.lower },
});
