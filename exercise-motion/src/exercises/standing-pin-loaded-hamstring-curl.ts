import { legCurlOneLeg } from "./_g18-standing-leg-curl";

export const STANDING_CURL_CUES = {
  pivot: "In this starting position, your knees should be straight and aligned with the machine’s pivot point.",
  straight: "In this starting position, your knees should be straight and aligned with the machine’s pivot point.",
  ankle: "On the side you are about to train, pull your toes and foot up toward your shin by moving at your ankle. Maintain this ankle position throughout your set.",
  curl: "Drive your heel toward your buttock by bending your knee through the full range of motion you can perform without moving your other leg.",
  thigh: "Avoid lifting your thigh off the pad or excessively arching your lower back.",
  still: "While your lower leg moves through motion at your one knee, you should keep the rest of your body stationary throughout your set.",
  lower: "Reverse the movement as you allow your knee to straighten progressively in a controlled manner until you have returned to the starting position.",
  back: "Rather than being excessively arched or rounded, your lower back should be near a neutral position with its natural curvature, like when you are normally standing upright.",
  other: "Continue keeping the foot of your resting leg planted on the ground/foot plate.",
};

export const spec = legCurlOneLeg({
  id: "standing-pin-loaded-hamstring-curl",
  catalogId: "1a35c6f170d88010a78aecec412b3fe4",
  name: "Standing Pin-Loaded Hamstring Curl",
  kg: 20,
  stance: "standing",
  model: "pin",
  curled: [110, 120],
  cues: STANDING_CURL_CUES,
});
