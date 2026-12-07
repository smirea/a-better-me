import { checkAt, checkLevelHips, multiHip } from "../_g19-multi-hip";

export const spec = multiHip({
  id: "multi-hip-machine-hip-adduction",
  catalogId: "2ab5c6f170d88035b077f2a722bf2659",
  name: "Multi-Hip Machine Hip Adduction",
  loadKg: 30,
  station: "adduction",
  face: "roller_rear",
  on: "thighInnerLow_R",
  rollerOffset: -0.03,
  startDeg: 60,
  resist: -1,
  motion: { key: "hip_R.abd", start: [35, 45], end: [2, 12] },
  knee: [2, 10],
  hipFlex: [-6, 8],
  lean: [0, 6],
  stance: [-0.05, -0.05],
  phaseLabels: ["Pull in", "Tap", "Release", "Stretch"],
  cues: {
    lower: "There is no need to perform this step extremely slowly, but you should avoid letting the machine rapidly swing your leg up in an uncontrolled fashion.",
    still: "Keep the foot of your resting leg firmly planted on the ground.",
  },
  checks: (body) => [
    checkAt("leg-up", "Leg lifted out to the side", "Allow the machine’s resistance to sweep your leg out to the side and upward in a controlled arcing manner. Let your leg lift as high upward as your flexibility comfortably permits.", "hip_R.abd", "start", 33, 50),
    checkAt("tap", "Leg back beside the stance leg", "You can finish this step by tapping the roller against the inner aspect of your resting stance leg.", "hip_R.abd", "peak", 0, 14),
    checkLevelHips(body, "Continue keeping your kneecap, chest, and imaginary belt buckle pointing straight forward throughout your set."),
  ],
});
