import { legExtension } from "./_g18-leg-extension";
import { LEG_EXTENSION_CUES } from "./leg-extension";

export const spec = legExtension({
  id: "plate-loaded-leg-extension",
  catalogId: "1a25c6f170d880d5a6f1ec2faf744260",
  name: "Plate-Loaded Leg Extension",
  kg: 40,
  loading: "plates",
  working: ["L", "R"],
  cues: LEG_EXTENSION_CUES,
});
