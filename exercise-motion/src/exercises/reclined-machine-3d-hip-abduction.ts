import { abduction3d, ABDUCTION_3D_CUES } from "./_g19-3d-abduction";

export const spec = abduction3d({
  id: "reclined-machine-3d-hip-abduction",
  catalogId: "3ca5c6f170d88089830ad024c3f1a013",
  name: "Reclined Machine 3D Hip Abduction",
  loadKg: 40,
  recline: "reclined",
  cues: { back: ABDUCTION_3D_CUES.reclinedBack, curve: ABDUCTION_3D_CUES.reclinedCurve },
});
