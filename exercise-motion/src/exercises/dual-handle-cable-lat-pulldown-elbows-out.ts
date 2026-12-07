import { dualPulldown, ELBOWS_OUT_HINTS } from "./_g16-dual-pulldown";

// The catalog has no instructions for this variation; its joint actions (elbow flexion and shoulder adduction, no
// extension) make it a pull in the plane of the shoulders, so the cues below are the dossier's, not quotes.
export const spec = dualPulldown({
  id: "dual-handle-cable-lat-pulldown-elbows-out",
  catalogId: "3a15c6f170d880b2a33ac923355fa96f",
  name: "Dual Handle Cable Lat Pulldown (Elbows-Out)",
  loadKg: 22.5,
  elbows: "out",
  hints: ELBOWS_OUT_HINTS,
  cues: {
    torso: "Sit with your thighs under the pad and your torso leaning slightly back, and hold that lean through the set.",
    armsUp: "Start with your arms overhead in line with the cables and your elbows straight.",
    finish: "Pull the handles down beside your shoulders with your palms facing forward, driving your elbows down and out to your sides.",
    scapulae: "Pull your shoulder blades down away from your ears.",
    lower: "Return the handles overhead under control.",
  },
});
