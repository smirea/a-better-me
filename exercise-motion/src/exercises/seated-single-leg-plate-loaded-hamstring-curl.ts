import { seatedLegCurl } from "./_g18-seated-leg-curl";
import { SEATED_SINGLE_CURL_CUES } from "./seated-single-leg-hamstring-curl";

export const spec = seatedLegCurl({
  id: "seated-single-leg-plate-loaded-hamstring-curl",
  catalogId: "1a35c6f170d880f99a95c9f681832465",
  name: "Seated Single Leg Plate-Loaded Hamstring Curl",
  kg: 20,
  loading: "plates",
  working: ["R"],
  cues: SEATED_SINGLE_CURL_CUES,
});
