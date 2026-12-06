import { checkAt, checkKneeHeld, checkNoArch, MULTI_HIP_CUES, multiHip } from "./_g19-multi-hip";

export const spec = multiHip({
  id: "multi-hip-machine-bent-knee-hip-extension",
  catalogId: "1a35c6f170d880649d21c43f501c2b70",
  name: "Multi-Hip Machine Bent-Knee Hip Extension",
  loadKg: 35,
  station: "extension",
  face: "roller_front",
  // The roller sits on the back of the mid thigh: any lower and the calf of the bent knee meets it.
  on: "thighBackMid_R",
  rollerOffset: -0.15,
  startDeg: -110,
  resist: 1,
  motion: { key: "hip_R.flex", start: [95, 110], end: [-15, -6] },
  knee: [84, 96],
  lean: [0, 12],
  stance: [0.055, 0.06],
  phaseLabels: ["Drive back", "Squeeze", "Return", "Knee up"],
  cues: {
    lower: "Reverse the movement in a controlled manner by bringing your knee forward and upward in an arcing motion.",
    still: MULTI_HIP_CUES.still,
  },
  checks: () => [
    checkAt("knee-up", "Knee fully lifted in front", "You should finish in the starting position with your knee bent and fully lifted up in front of you.", "hip_R.flex", "start", 90, 120),
    checkAt("past-vertical", "Thigh a little past vertical", "Most people should be able to finish a little beyond the point at which the thigh is in a vertical position.", "hip_R.flex", "peak", -20, -3),
    checkKneeHeld("Drive your knee down and back in an arcing manner through your hip’s full range of motion. Keep your knee bent throughout your set.", 80, 100),
    checkNoArch(MULTI_HIP_CUES.arch),
  ],
});
