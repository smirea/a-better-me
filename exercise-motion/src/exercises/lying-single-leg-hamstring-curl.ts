import { lyingLegCurl } from "./_g18-lying-leg-curl";
import { LYING_CURL_CUES } from "./lying-hamstring-curl";

export const LYING_SINGLE_CURL_CUES = {
  ...LYING_CURL_CUES,
  ankles: "On the side you are about to train, pull your toes and foot back toward your shin by moving at your ankle. Maintain this ankle position throughout your set.",
  curl: "While keeping one knee straightened, use your other leg to drive your heel toward your buttock by bending your knee through the full range of motion you can perform.",
  lower: "Reverse the movement as you allow your knee to straighten progressively in a controlled manner until you have returned to the starting position.",
  free: "Continue keeping your other knee straightened.",
};

export const spec = lyingLegCurl({
  id: "lying-single-leg-hamstring-curl",
  catalogId: "1a35c6f170d88040b8dfd3164ac15d8a",
  name: "Lying Single Leg Hamstring Curl",
  kg: 20,
  model: "pin",
  working: ["R"],
  cues: LYING_SINGLE_CURL_CUES,
});
