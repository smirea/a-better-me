import { ABDUCTOR_CUES, hipAbductor } from "./_g19-hip-abductor";

export const spec = hipAbductor({
  id: "seated-machine-hip-adduction",
  catalogId: "1a45c6f170d88070b25eec47bc2e1940",
  name: "Seated Machine Hip Adduction",
  loadKg: 70,
  plate: false,
  posture: "upright",
  adduction: true,
  cues: { torso: ABDUCTOR_CUES.upright, lower: ABDUCTOR_CUES.lowerIn },
});
