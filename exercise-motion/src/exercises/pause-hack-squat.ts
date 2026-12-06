import type { FormCheck } from "../exercise";
import { backPadSquat, HACK_SQUAT_CUES } from "./_g18-back-pad-squat";

const PAUSE_S = 1.5;

const pause: FormCheck = {
  id: "bottom-pause",
  label: "Holds still at the bottom",
  cue: "Once you have reached the bottom of your hack squat, pause in that position as you remain completely stationary for a brief period of time (e.g., 1-2 seconds) while staying tight.",
  evaluate: ({ sequence }) => {
    const bottom = sequence.phases.find((p) => p.name === "bottom")!;
    const seconds = (bottom.to - bottom.from + 1) / sequence.fps;
    return { pass: seconds >= 1 && seconds <= 2, measured: `holds ${seconds.toFixed(1)} s at the bottom` };
  },
};

export const spec = backPadSquat({
  id: "pause-hack-squat",
  catalogId: "29c5c6f170d880278b3ec11248f37c9f",
  name: "Pause Hack Squat",
  kg: 80,
  kind: "hack",
  ...HACK_SQUAT_CUES,
  tempo: { lower: 2, bottom: PAUSE_S, raise: 1.5, top: 0.4 },
  extraChecks: [pause],
});
