import { ABDUCTOR_CUES, hipAbductor } from "./_g19-hip-abductor";

export const spec = hipAbductor({
  id: "leaned-forward-machine-hip-abduction",
  catalogId: "2705c6f170d88038bf28f3c74a0dc59a",
  name: "Leaned Forward Machine Hip Abduction",
  loadKg: 70,
  plate: false,
  posture: "leaned",
  adduction: false,
  cues: { torso: ABDUCTOR_CUES.leaned, lower: ABDUCTOR_CUES.lower },
});
