import { seatedLegCurl } from "./_g18-seated-leg-curl";
import { SEATED_CURL_CUES } from "./seated-hamstring-curl";

export const spec = seatedLegCurl({
  id: "seated-plate-loaded-hamstring-curl",
  catalogId: "1a35c6f170d8801eb2ecf5da7cc1caea",
  name: "Seated Plate-Loaded Hamstring Curl",
  kg: 40,
  loading: "plates",
  working: ["L", "R"],
  cues: SEATED_CURL_CUES,
});
