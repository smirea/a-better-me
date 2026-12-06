import { legCurlOneLeg } from "./_g18-standing-leg-curl";

export const KNEELING_CURL_CUES = {
  pivot: "In this starting position, your knee should be aligned with the machine’s pivot point (i.e., the center about which the machine’s lever arm rotates), which should naturally occur when your thigh is against the thigh pad.",
  straight: "Reverse the movement by lowering your heel in a controlled manner to straighten your knee and return to the starting position.",
  ankle: "Pull your toes and foot back up toward your shin by moving at your ankle. Maintain this ankle position throughout your set.",
  curl: "Without moving your thigh, drive your heel toward your buttock by bending your knee through the full range of motion you can perform.",
  thigh: "Particularly avoid lifting your thigh off the pad or excessively arching your lower back.",
  still: "While your lower leg moves through knee motion, keep the rest of your body stationary.",
  lower: "Reverse the movement by lowering your heel in a controlled manner to straighten your knee and return to the starting position.",
  back: "Rather than being excessively arched or rounded, your lower back and neck should be near a neutral position with their natural curvature, like when you are normally standing upright.",
  other: "Since you will keep this non-working leg in a kneeling position throughout your set, all the subsequent directions will apply to your working leg.",
};

export const spec = legCurlOneLeg({
  id: "kneeling-pin-loaded-hamstring-curl",
  catalogId: "3195c6f170d88024b33cd1e10edad3a3",
  name: "Kneeling Pin-Loaded Hamstring Curl",
  kg: 25,
  stance: "kneeling",
  model: "pin",
  curled: [110, 120],
  cues: KNEELING_CURL_CUES,
});
