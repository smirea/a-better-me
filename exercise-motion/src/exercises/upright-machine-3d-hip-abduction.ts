import { abduction3d, ABDUCTION_3D_CUES } from "./_g19-3d-abduction";

export const spec = abduction3d({
  id: "upright-machine-3d-hip-abduction",
  catalogId: "3c85c6f170d880ab8742eca27e901378",
  name: "Upright Machine 3D Hip Abduction",
  loadKg: 40,
  recline: "upright",
  cues: { back: ABDUCTION_3D_CUES.uprightBack, curve: ABDUCTION_3D_CUES.uprightCurve },
});
