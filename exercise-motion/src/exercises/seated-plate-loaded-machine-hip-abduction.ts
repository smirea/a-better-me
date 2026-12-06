import { ABDUCTOR_CUES, hipAbductor } from "./_g19-hip-abductor";

export const spec = hipAbductor({
  id: "seated-plate-loaded-machine-hip-abduction",
  catalogId: "2705c6f170d880af8ae3e16679ad01c3",
  name: "Seated Plate-Loaded Machine Hip Abduction",
  loadKg: 50,
  plate: true,
  posture: "upright",
  adduction: false,
  cues: { torso: ABDUCTOR_CUES.upright, lower: ABDUCTOR_CUES.lower },
});
