import { legExtension } from "./_g18-leg-extension";
import { LEG_EXTENSION_CUES } from "./leg-extension";

export const SINGLE_LEG_EXTENSION_CUES = {
  ...LEG_EXTENSION_CUES,
  kick: "Through a controlled kicking motion, progressively extend (straighten) one knee to lift up the shin pad until you have fully straightened your knee while you keep your other knee bent.",
  lower:
    "Reverse the movement as you allow your knee to bend progressively in a controlled manner to lower the shin pad until you have returned to the starting position with your knee bent as much as the machine permits.",
  rest: "Keep your resting leg’s knee bent such that this leg does not touch the lower leg pad until you have finished lowering it with your other leg.",
};

export const spec = legExtension({
  id: "single-leg-leg-extension",
  catalogId: "1a25c6f170d880dcb28bc023b51f8285",
  name: "Single Leg Leg Extension",
  kg: 25,
  loading: "stack",
  working: ["R"],
  cues: SINGLE_LEG_EXTENSION_CUES,
});
