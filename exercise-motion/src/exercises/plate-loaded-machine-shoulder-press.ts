import { plateLoadedShoulderPressMachine } from "../machines";
import { seatedLeverShoulderPress } from "./_machine-shoulder-press";

const KG = 60;

export const spec = seatedLeverShoulderPress({
  id: "plate-loaded-machine-shoulder-press",
  catalogId: "1a15c6f170d880208cfdca4035bdedab",
  name: "Plate-Loaded Machine Shoulder Press",
  defaultLoadKg: KG,
  machine: plateLoadedShoulderPressMachine,
  load: { plates: true },
  style: "overhand",
  seatOffset: 0.05,
  handleHeight: {
    lo: -0.04,
    hi: 0.08,
    cue: "Adjust the machine’s seat to a height that places the handles near shoulder level once you are seated.",
  },
  pressCue: "Press the handles up overhead until you have straightened your elbows.",
});
