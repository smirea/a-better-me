import { cablePulldown, NECK_HINTS, SHARED_CUES } from "./_g16-cable-pulldown";

export const spec = cablePulldown({
  id: "wide-grip-behind-the-neck-cable-lat-pulldown",
  catalogId: "1a15c6f170d880d2918fc166e7a820d1",
  name: "Wide Grip Behind The Neck Cable Lat Pulldown",
  loadKg: 40,
  // "About 50% further apart than your shoulder width".
  hold: { kind: "lat-bar", grip: 0.31, style: "overhand" },
  finish: "neck",
  thighPadOffset: 0.005,
  hints: NECK_HINTS,
  forearmsStacked: [-0.04, 0.04],
  cues: {
    ...SHARED_CUES,
    torso: "As you are seated upright, nod your head to bring your chin closer toward your chest, which reduces the likelihood of your head obstructing the bar path.",
    armsUp: "Finish with your arms overhead and your elbows fully straightened.",
    finish:
      "If your shoulders feel comfortable doing so, you can pull the bar downward until it contacts your upper back, but you should not force yourself into any range of motion that produces shoulder discomfort.",
    elbows: "Pull the bar down behind your head toward your upper back by driving your elbows down toward your sides as you progressively bend them.",
    chin: "As you are seated upright, nod your head to bring your chin closer toward your chest, which reduces the likelihood of your head obstructing the bar path.",
  },
});
