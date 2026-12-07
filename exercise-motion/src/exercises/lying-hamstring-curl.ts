import { lyingLegCurl } from "./_g18-lying-leg-curl";

export const LYING_CURL_CUES = {
  pivot: "Lie down on the body pad with your lower legs under the lower leg pad and your knees aligned with the machine’s pivot point.",
  straight: "In this starting position, your knees should be straight.",
  ankles: "Pull your toes and feet back toward your shins by moving at your ankles, and maintain this ankle position throughout your set.",
  curl: "Drive your heels toward your buttocks by bending your knees through the full range of motion you can perform.",
  hips: "Avoid lifting your hips up off the pad or excessively arching your lower back.",
  lower: "Reverse the movement as you allow your knees to straighten progressively in a controlled manner until you have returned to the starting position.",
};

export const spec = lyingLegCurl({
  id: "lying-hamstring-curl",
  catalogId: "1a35c6f170d8800bab2dca0110e26c4a",
  name: "Lying Hamstring Curl",
  kg: 40,
  model: "pin",
  working: ["L", "R"],
  cues: LYING_CURL_CUES,
});
