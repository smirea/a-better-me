import { pecDeckOverhandMachine } from "../machines";
import { pecDeckFly } from "./_pec-deck-fly";

export const spec = pecDeckFly({
  id: "overhand-grip-pec-deck-fly",
  catalogId: "1a05c6f170d880cfb83be785c3640967",
  name: "Overhand Grip Pec Deck Fly",
  defaultLoadKg: 50,
  machine: pecDeckOverhandMachine,
  handle: "overhand",
  // The hands sit outside the drops, which meet with the hands about 13 cm apart.
  meet: [0.125, 0.15],
  // The bars swing from fore-and-aft at the T to side-to-side at the squeeze, so no world-fixed style holds the
  // thumb's direction through the rep; the handles' palm-down normal sets the grip.
  arms: {
    start: { "shoulder.plane": -4, "shoulder.twist": -10, "forearm.pron": 80 },
    end: { "shoulder.plane": 86, "shoulder.twist": 0, "forearm.pron": 80 },
  },
});
