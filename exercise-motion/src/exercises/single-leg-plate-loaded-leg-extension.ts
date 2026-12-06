import { legExtension } from "./_g18-leg-extension";
import { SINGLE_LEG_EXTENSION_CUES } from "./single-leg-leg-extension";

export const spec = legExtension({
  id: "single-leg-plate-loaded-leg-extension",
  catalogId: "1a25c6f170d880b2a727d44db1872fd0",
  name: "Single Leg Plate-Loaded Leg Extension",
  kg: 20,
  loading: "plates",
  working: ["R"],
  cues: SINGLE_LEG_EXTENSION_CUES,
});
