import { lyingLegCurl } from "./_g18-lying-leg-curl";
import { LYING_SINGLE_CURL_CUES } from "./lying-single-leg-hamstring-curl";

export const spec = lyingLegCurl({
  id: "lying-single-leg-plate-loaded-hamstring-curl",
  catalogId: "1a35c6f170d8801e93a0e605a61d2274",
  name: "Lying Single Leg Plate-Loaded Hamstring Curl",
  // The two-leg plate rep's 15 kg a lever: the model's horns sit 56 cm out, past what one knee curls at the dossier's 20.
  kg: 15,
  model: "plate",
  working: ["R"],
  cues: LYING_SINGLE_CURL_CUES,
});
