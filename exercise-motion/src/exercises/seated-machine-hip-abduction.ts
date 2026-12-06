import { ABDUCTOR_CUES, hipAbductor } from "./_g19-hip-abductor";

export const spec = hipAbductor({
  id: "seated-machine-hip-abduction",
  catalogId: "1a35c6f170d8801e907be574e89e5c65",
  name: "Seated Machine Hip Abduction",
  loadKg: 70,
  plate: false,
  posture: "upright",
  adduction: false,
  cues: { torso: ABDUCTOR_CUES.upright, lower: ABDUCTOR_CUES.lower },
});
