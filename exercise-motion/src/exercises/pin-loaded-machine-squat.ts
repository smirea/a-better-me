import { pinLoadedSquatMachine } from "../machines";
import { leverSquat } from "./_lever-squat";

// The catalog has no instructions for this one; the cues are the standard machine-squat cues of its siblings.
export const spec = leverSquat({
  id: "pin-loaded-machine-squat",
  catalogId: "3c85c6f170d8805b9b54ce019cd6b4e8",
  name: "Pin-Loaded Machine Squat",
  kg: 50,
  build: pinLoadedSquatMachine,
  node: "arm",
  sign: -1,
  stanceX: 0.16,
  toeOut: 0.25,
  heelAlong: 0.19,
  top: { y: 1.04, z: -0.05, pitch: 0, hip: 4, knee: 6, ankle: 0 },
  bottom: { y: 0.63, z: -0.21, pitch: 24, hip: 95, knee: 108, ankle: 28 },
  depth: { min: 90, max: 125, cue: "Squat down until your thighs are about parallel to the platform, keeping your back against the pad." },
  lockoutCue: "Stand back up until your knees are straight or just slightly bent.",
  backCue: "Keep your back flat against the back pad through the whole rep.",
  neckCue: "Keep your neck in line with your back, looking straight ahead.",
});
