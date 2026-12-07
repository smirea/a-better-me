import { checkAt, checkKneeHeld, checkNoArch, MULTI_HIP_CUES, multiHip } from "../_g19-multi-hip";

export const spec = multiHip({
  id: "multi-hip-machine-straight-knee-hip-extension",
  catalogId: "1a35c6f170d8801fbba8d7c384c3973e",
  name: "Multi-Hip Machine Straight-Knee Hip Extension",
  loadKg: 30,
  station: "extension",
  face: "roller_front",
  on: "thighBackLow_R",
  rollerOffset: -0.03,
  startDeg: -85,
  resist: 1,
  motion: { key: "hip_R.flex", start: [60, 72], end: [-15, -6] },
  knee: [5, 15],
  lean: [0, 12],
  stance: [0.06, -0.01],
  phaseLabels: ["Drive back", "Squeeze", "Return", "Leg up"],
  cues: {
    lower: "Reverse the movement in a controlled manner by bringing your leg forward and upward in an arcing motion.",
    still: MULTI_HIP_CUES.still,
  },
  checks: () => [
    checkAt("leg-up", "Leg lifted in front", "You should finish in the starting position with your knee fairly straight and fully lifted up in front of you. In this position, you should feel a notable stretching sensation in your hamstrings.", "hip_R.flex", "start", 55, 80),
    checkAt("past-vertical", "Thigh a little past vertical", "Most people should be able to finish a little beyond the point at which the thigh is in a vertical position.", "hip_R.flex", "peak", -20, -3),
    checkKneeHeld("Drive your leg down and back in an arcing manner through your hip’s full range of motion. Keep your knee fairly straight throughout your set.", 0, 20),
    checkNoArch(MULTI_HIP_CUES.arch),
  ],
});
