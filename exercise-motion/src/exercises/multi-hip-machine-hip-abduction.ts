import { checkAt, checkLevelHips, MULTI_HIP_CUES, multiHip } from "./_g19-multi-hip";

export const spec = multiHip({
  id: "multi-hip-machine-hip-abduction",
  catalogId: "2495c6f170d8804aa9fad2105cc974b7",
  name: "Multi-Hip Machine Hip Abduction",
  loadKg: 25,
  station: "abduction",
  face: "roller_rear",
  on: "thighOuterLow_R",
  rollerOffset: -0.03,
  startDeg: 25,
  resist: -1,
  motion: { key: "hip_R.abd", start: [-12, -9], end: [30, 40] },
  knee: [2, 8],
  hipFlex: [-7, -2],
  lean: [4, 15],
  stance: [0.07, 0.12],
  phaseLabels: ["Lift out", "Top", "Return", "Crossed"],
  cues: {
    lower: "Reverse the movement in a controlled manner by allowing your leg to sweep downward and inward in an arcing motion.",
    still: "Strive to have all the motion come from your hip while making sure the rest of your body remains stationary.",
  },
  checks: (body) => [
    checkAt("crossed", "Leg crossed over the midline", "You should finish in the starting position with your leg crossed across the midline of your body.", "hip_R.abd", "start", -25, -8),
    checkAt("out", "Thigh 30–45° out", "Most people should be able to finish with the thigh reasonably close to being angled 30-45 degrees from a vertical position.", "hip_R.abd", "peak", 28, 47),
    checkLevelHips(body, MULTI_HIP_CUES.level),
  ],
});
