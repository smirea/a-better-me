import { dualPulldown, ELBOWS_IN_HINTS } from "./_g16-dual-pulldown";

export const spec = dualPulldown({
  id: "dual-handle-cable-lat-pulldown",
  catalogId: "30d5c6f170d880e7a00ee1e7319b720d",
  name: "Dual Handle Cable Lat Pulldown",
  loadKg: 25,
  elbows: "in",
  hints: ELBOWS_IN_HINTS,
  cues: {
    torso: "Maintain the slight backward lean of your torso you adopted while setting up, rather than leaning further backward.",
    armsUp: "Finish with your arms overhead and your elbows fully straightened.",
    finish: "When pulling through your full range of motion, you should finish with your elbows close to the sides of your torso.",
    scapulae: "Pull your shoulder blades down away from your ears.",
    lower: "There is no need to perform this step extremely slowly, but you should avoid letting the machine’s resistance yank your arms up in an uncontrolled fashion.",
    forearms:
      "Bend your elbows to the extent that your forearms remain aligned with the cables, allowing you to draw straight lines from your elbows through your wrists to the cables.",
  },
});
