import { vSquatMachine } from "../machines";
import { leverSquat } from "./_lever-squat";

export const spec = leverSquat({
  id: "machine-v-squat",
  catalogId: "1a25c6f170d8809cbb0bc4413178b159",
  name: "Machine V-Squat",
  kg: 40,
  build: vSquatMachine,
  node: "lever",
  sign: -1,
  stanceX: 0.16,
  toeOut: 0.25,
  heelAlong: 0.22,
  top: { y: 1.16, z: -0.09, pitch: -3, hip: 4, knee: 6, ankle: 3 },
  bottom: { y: 0.72, z: -0.26, pitch: 14, hip: 88, knee: 104, ankle: 24 },
  depth: { min: 95, max: 130, cue: "Squat down in a controlled manner by simultaneously bending at your knees and hips." },
  lockoutCue: "Your knees should now be straight or just slightly bent.",
  backCue: "Rather than being rounded in a slouched posture, your back should be near a neutral position, like when you are normally standing upright.",
  neckCue: "Regardless, keep your neck near a neutral position, like when you are normally looking straight ahead while standing upright.",
});
