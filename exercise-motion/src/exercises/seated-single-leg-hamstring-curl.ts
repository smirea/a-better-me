import { seatedLegCurl } from "./_g18-seated-leg-curl";
import { SEATED_CURL_CUES } from "./seated-hamstring-curl";

export const SEATED_SINGLE_CURL_CUES = {
  ...SEATED_CURL_CUES,
  ankles: "On the side you are about to train, pull your toes and foot back toward your shin by moving at your ankle. Maintain this ankle position throughout your set.",
  curl: "At some point, the machine will stop you from bending your knee any further, but most machines will allow you to bend your knee by at least 90 degrees.",
  still: "While your lower leg moves through motion at your one knee, you should keep the rest of your body stationary throughout your set.",
  lower: "Reverse the movement as you allow your knee to straighten progressively in a controlled manner until you have returned to the starting position.",
  free: "Continue keeping your other knee straightened.",
};

export const spec = seatedLegCurl({
  id: "seated-single-leg-hamstring-curl",
  catalogId: "1a35c6f170d880f6884cda44975bf858",
  name: "Seated Single Leg Hamstring Curl",
  kg: 22,
  loading: "stack",
  working: ["R"],
  cues: SEATED_SINGLE_CURL_CUES,
});
