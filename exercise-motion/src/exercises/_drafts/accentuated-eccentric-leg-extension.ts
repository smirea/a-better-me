import { legExtension } from "../_g18-leg-extension";
import { LEG_EXTENSION_CUES } from "../leg-extension";

export const ACCENTUATED_ECCENTRIC_CUES = {
  ...LEG_EXTENSION_CUES,
  kick: "Through a controlled kicking motion, progressively extend (straighten) both knees to lift the shin pad up until you have fully straightened your knees.",
  lower:
    "With the leg still in contact with the shin pad, allow your knee to bend in a controlled manner to lower the shin pad until you have returned to the starting position with your knee bent as much as the machine permits.",
  free: "Keep your free leg’s knee bent as you avoid touching the shin pad with your free leg throughout the lowering phase.",
};

export const spec = legExtension({
  id: "accentuated-eccentric-leg-extension",
  catalogId: "2a25c6f170d88052ace5faa69e5a6fbc",
  name: "Accentuated Eccentric Leg Extension",
  kg: 40,
  loading: "stack",
  working: ["L", "R"],
  eccentric: "R",
  cues: ACCENTUATED_ECCENTRIC_CUES,
});
