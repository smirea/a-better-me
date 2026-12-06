import { legPress45 } from "./_g18-leg-press-45";

export const spec = legPress45({
  id: "single-leg-45-deg-leg-press",
  catalogId: "1a25c6f170d8806ba0efd970f13028c3",
  name: "Single Leg 45° Leg Press",
  kg: 50,
  feet: "R",
  heelAlong: 0.28,
  stanceX: 0.18,
  toeOut: 0.3,
  sledTop: 0.6,
  bottom: { knee: 90, hip: 112, ankle: 22 },
  depth: {
    cue: "People can commonly lower the sled until reaching at least 90 degrees of knee bend.",
    lo: 82,
    hi: 115,
  },
  cues: {
    lockout: "Based on your preference, you can finish with your knee fully straightened or ever so slightly bent.",
    knees: "Strive to keep your knee aligned with your second toe (the toe next to your big toe) or third toe as you avoid letting your knee cave inward relative to your foot.",
    range: "Lower the sled toward you in a controlled manner by simultaneously bending at your knee and hip.",
    back: "Continue keeping your foot fully on the platform, buttocks on the seat, back against the back rest, and knee aligned over your foot.",
    rest: "Lift one foot off the platform and place it in a comfortable position that will keep that leg from contacting the platform throughout your set.",
    neck: "Regardless, keep your neck near a neutral position, like when you are normally looking straight ahead while standing upright.",
  },
});
