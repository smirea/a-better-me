import { legExtension } from "../_g18-leg-extension";
import { ACCENTUATED_ECCENTRIC_CUES } from "./accentuated-eccentric-leg-extension";

export const spec = legExtension({
  id: "accentuated-eccentric-plate-loaded-leg-extension",
  catalogId: "2a25c6f170d880d0808effec1172895f",
  name: "Accentuated Eccentric Plate-Loaded Leg Extension",
  kg: 40,
  loading: "plates",
  working: ["L", "R"],
  eccentric: "R",
  cues: ACCENTUATED_ECCENTRIC_CUES,
});
