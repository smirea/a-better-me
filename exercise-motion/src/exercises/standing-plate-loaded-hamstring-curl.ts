import { legCurlOneLeg } from "./_g18-standing-leg-curl";
import { STANDING_CURL_CUES } from "./standing-pin-loaded-hamstring-curl";

export const spec = legCurlOneLeg({
  id: "standing-plate-loaded-hamstring-curl",
  catalogId: "1a35c6f170d880c18fc6d848bac682fd",
  name: "Standing Plate-Loaded Hamstring Curl",
  kg: 20,
  stance: "standing",
  model: "plate",
  curled: [110, 120],
  cues: STANDING_CURL_CUES,
});
