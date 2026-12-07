import { plateLoadedShoulderPressNeutralMachine } from "../machines";
import { seatedLeverShoulderPress } from "./_machine-shoulder-press";

export const spec = seatedLeverShoulderPress({
  id: "neutral-grip-plate-loaded-machine-shoulder-press",
  catalogId: "1a15c6f170d88076b7f5e24347a8d8a0",
  name: "Neutral Grip Plate-Loaded Machine Shoulder Press",
  defaultLoadKg: 60,
  machine: plateLoadedShoulderPressNeutralMachine,
  load: { plates: true },
  style: "neutral",
  seatOffset: 0.05,
  handleHeight: {
    lo: 0.02,
    hi: 0.14,
    cue: "Adjust the machine’s seat to a height that places the handles slightly above shoulder level once you are seated.",
  },
  pressCue: "Press the handles up overhead until you have straightened your elbows.",
});
