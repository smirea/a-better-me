import { pendulumSquatMachine } from "../machines";
import { leverSquat } from "./_lever-squat";

export const spec = leverSquat({
  id: "pendulum-squat",
  catalogId: "1a25c6f170d8800b8768c160b4808e67",
  name: "Pendulum Squat",
  kg: 60,
  build: pendulumSquatMachine,
  node: "arm",
  sign: 1,
  stanceX: 0.16,
  toeOut: 0.25,
  heelAlong: 0.12,
  top: { y: 1.2, z: -0.24, pitch: -10, hip: 4, knee: 8, ankle: -32 },
  bottom: { y: 0.6, z: -0.3, pitch: -33, hip: 95, knee: 122, ankle: 20 },
  depth: { min: 100, max: 140, cue: "Squat down in a controlled manner by simultaneously bending at your knees and hips." },
  lockoutCue: "Your knees should now be straight or just slightly bent.",
  backCue: "Rather than being rounded in a slouched posture, your back should be near a neutral position, like when you are normally standing upright.",
  neckCue: "Keep your neck near a neutral position, like when you are normally looking straight ahead while standing upright.",
});
