import { seatedLegCurl } from "./_g18-seated-leg-curl";

export const SEATED_CURL_CUES = {
  pivot: "In this starting position, your knees should be straight and aligned with the machine’s pivot point.",
  ankles: "Pull your toes and feet back toward your shins by moving at your ankles, and maintain this ankle position throughout your set.",
  curl: "At some point, the machine will stop you from bending your knees any further, but most machines will allow you to bend your knees by at least 90 degrees.",
  still: "While your lower legs move through motion at your knees, you should keep the rest of your body stationary throughout your set.",
  lower: "Reverse the movement as you allow your knees to straighten progressively in a controlled manner until you have returned to the starting position.",
};

export const spec = seatedLegCurl({
  id: "seated-hamstring-curl",
  catalogId: "1a35c6f170d88029bc9ff9ded538758c",
  name: "Seated Hamstring Curl",
  kg: 45,
  loading: "stack",
  working: ["L", "R"],
  cues: SEATED_CURL_CUES,
});
