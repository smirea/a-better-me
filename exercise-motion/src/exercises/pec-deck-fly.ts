import { pecDeckMachine } from "../machines";
import { pecDeckFly } from "./_pec-deck-fly";

export const spec = pecDeckFly({
  id: "pec-deck-fly",
  catalogId: "1a15c6f170d8804d834cef49a7b23f12",
  name: "Pec Deck Fly",
  defaultLoadKg: 50,
  machine: pecDeckMachine,
  handle: "handle",
  style: "neutral",
  arms: {
    start: { "shoulder.plane": -4, "shoulder.twist": -85, "forearm.pron": 5 },
    end: { "shoulder.plane": 86, "shoulder.twist": -10, "forearm.pron": 5 },
  },
});
