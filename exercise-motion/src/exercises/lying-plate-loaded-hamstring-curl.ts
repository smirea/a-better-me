import { lyingLegCurl } from "./_g18-lying-leg-curl";
import { LYING_CURL_CUES } from "./lying-hamstring-curl";

export const spec = lyingLegCurl({
  id: "lying-plate-loaded-hamstring-curl",
  catalogId: "1a35c6f170d8805d8db1ecd651309719",
  name: "Lying Plate-Loaded Hamstring Curl",
  // The dossier's 40 kg is more than the lifter's knees can curl here: the model's horns sit 56 cm out, so 20 kg a
  // lever turns 110 N·m at each knee.
  kg: 30,
  model: "plate",
  working: ["L", "R"],
  cues: LYING_CURL_CUES,
});
