import { plateLoadedShoulderPressMachine } from "../machines";
import { seatedLeverShoulderPress } from "../shoulder-press";

const KG = 60;
/** The horns sit 0.45 of the way out from the axle to the handles (`lever_machines.py`), each with half the plates. */
const HORN_ARM = 0.45;

export const spec = seatedLeverShoulderPress({
  id: "plate-loaded-machine-shoulder-press",
  catalogId: "1a15c6f170d880208cfdca4035bdedab",
  name: "Plate-Loaded Machine Shoulder Press",
  defaultLoadKg: KG,
  machine: plateLoadedShoulderPressMachine,
  share: HORN_ARM / 2,
  platesPerHorn: KG / 2,
  style: "overhand",
  seatOffset: 0.05,
  handleHeight: {
    lo: -0.04,
    hi: 0.08,
    cue: "Adjust the machine’s seat to a height that places the handles near shoulder level once you are seated.",
  },
  pressCue: "Press the handles up overhead until you have straightened your elbows.",
});
