import { ABDUCTOR_CUES, hipAbductor } from "./_g19-hip-abductor";

export const spec = hipAbductor({
  id: "seated-plate-loaded-machine-hip-adduction",
  catalogId: "2715c6f170d880b0b393dba8a2473347",
  name: "Seated Plate-Loaded Machine Hip Adduction",
  loadKg: 50,
  plate: true,
  posture: "upright",
  adduction: true,
  cues: { torso: ABDUCTOR_CUES.upright, lower: ABDUCTOR_CUES.lowerIn },
});
