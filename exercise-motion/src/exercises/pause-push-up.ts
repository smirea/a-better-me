import type { FormCheck } from "../exercise";
import { chestToFloor, FLARE, flatHands, pushUp } from "./_g02-push-up";

const pauses: FormCheck = {
  id: "pause",
  label: "Pauses at the bottom",
  cue: "Once your chest is touching the ground, pause in this bottom position as you remain completely stationary for a brief period of time (e.g., 1-2 seconds).",
  evaluate: ({ sequence }) => {
    const phase = sequence.phases.find((p) => p.name === "bottom")!;
    const seconds = (phase.to - phase.from + 1) / sequence.fps;
    return { pass: seconds >= 1 && seconds <= 2, measured: `holds the bottom for ${seconds.toFixed(1)} s` };
  },
};

export const spec = pushUp({
  id: "pause-push-up",
  catalogId: "2315c6f170d8808181a4f18d581bd552",
  name: "Pause Push-Up",
  hands: flatHands(0.31, 0.25, 10),
  flare: FLARE.moderate,
  depth: chestToFloor(),
  tempo: { lower: 1.8, bottom: 1.5, raise: 1.5, top: 0.35 },
  extraChecks: [pauses],
});
