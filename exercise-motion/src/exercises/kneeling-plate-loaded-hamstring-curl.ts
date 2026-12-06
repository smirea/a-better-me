import { legCurlOneLeg } from "./_g18-standing-leg-curl";
import { KNEELING_CURL_CUES } from "./kneeling-pin-loaded-hamstring-curl";

export const spec = legCurlOneLeg({
  id: "kneeling-plate-loaded-hamstring-curl",
  catalogId: "3195c6f170d88047ade5ffba8d73534a",
  name: "Kneeling Plate-Loaded Hamstring Curl",
  kg: 20,
  stance: "kneeling",
  model: "plate",
  curled: [110, 120],
  cues: KNEELING_CURL_CUES,
});
