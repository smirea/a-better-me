import { ABDUCTOR_CUES, hipAbductor } from "./_g19-hip-abductor";

export const spec = hipAbductor({
  id: "leaned-forward-plate-loaded-machine-hip-abduction",
  catalogId: "2705c6f170d880128213e68f5606a514",
  name: "Leaned Forward Plate-Loaded Machine Hip Abduction",
  loadKg: 50,
  plate: true,
  posture: "leaned",
  adduction: false,
  cues: { torso: ABDUCTOR_CUES.leaned, lower: ABDUCTOR_CUES.lower },
});
