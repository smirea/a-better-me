import { ABDUCTOR_CUES, hipAbductor } from "./_g19-hip-abductor";

export const spec = hipAbductor({
  id: "reclined-plate-loaded-machine-hip-adduction",
  catalogId: "2715c6f170d880cda8eaf9264129396b",
  name: "Reclined Plate-Loaded Machine Hip Adduction",
  loadKg: 45,
  plate: true,
  posture: "reclined",
  adduction: true,
  cues: { torso: ABDUCTOR_CUES.reclined, lower: ABDUCTOR_CUES.lowerIn },
});
