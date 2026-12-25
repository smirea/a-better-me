import { rackHeightsFor, smallPropPoint } from "../machines";
import { flatBenchPress } from "./barbell-bench-press";

export const spec = flatBenchPress({
  id: "one-board-press",
  catalogId: "24b5c6f170d88089aa60dc0fdfa4478a",
  name: "One-Board Press",
  safetyY: rackHeightsFor(1.14, 0.725).safetyY,
  // A one-board, 1.5 in (3.8 cm) thick.
  boardFace: -smallPropPoint("prop-bench-board-1", "touch")[1],
  loweringCue: "Lower the bar toward your lower-to-middle chest in a controlled manner",
  touch: {
    id: "board-taps-chest",
    label: "Board taps the lower-to-middle chest",
    cue: "Continue lowering the bar until you are able to tap the board with the bar (if you are using a wooden board) or able to tap the board attachment to your chest.",
  },
  forearmCue: "strive to keep your elbows stacked underneath your mostly straight wrists (when viewed from the side). This will keep your forearms close to vertical (when viewed from the side) throughout the set",
  arcsCue: "The bar will arc slightly back toward your face as you press it, so that you finish the rep with the bar over your shoulders instead of your chest.",
  endElbow: 85,
});
