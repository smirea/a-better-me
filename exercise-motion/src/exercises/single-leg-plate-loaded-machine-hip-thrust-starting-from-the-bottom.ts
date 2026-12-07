import { hipThrust } from "./_g19-hip-thrust";

export const spec = hipThrust({
  id: "single-leg-plate-loaded-machine-hip-thrust-starting-from-the-bottom",
  catalogId: "2935c6f170d88090a53bf1651f70606c",
  name: "Single Leg Plate-Loaded Machine Hip Thrust (Starting From The Bottom)",
  // Below the dossier's 45 kg: the model's horns put 1.25 times the plates on the hips, and at 45 kg the working hip
  // falls 30% short at the bottom.
  loadKg: 25,
  machine: "plate",
  singleLeg: true,
  seatOffset: -0.08,
  heelAlong: 0.12,
});
