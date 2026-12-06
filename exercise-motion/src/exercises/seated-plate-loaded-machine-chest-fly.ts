import { plateLoadedPecDeckMachine } from "../machines";
import { pecDeckFly } from "./_pec-deck-fly";

export const spec = pecDeckFly({
  id: "seated-plate-loaded-machine-chest-fly",
  catalogId: "2f25c6f170d880b696a0cfc98fa59e7b",
  name: "Seated Plate-Loaded Machine Chest Fly",
  defaultLoadKg: 40,
  machine: plateLoadedPecDeckMachine,
  handle: "handle",
  style: "neutral",
  plates: true,
  arms: {
    start: { "shoulder.plane": -4, "shoulder.twist": -85, "forearm.pron": 5 },
    end: { "shoulder.plane": 86, "shoulder.twist": -10, "forearm.pron": 5 },
  },
});
