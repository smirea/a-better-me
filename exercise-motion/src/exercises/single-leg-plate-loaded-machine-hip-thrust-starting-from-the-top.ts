import { hipThrust } from "./_g19-hip-thrust";

export const spec = hipThrust({
  id: "single-leg-plate-loaded-machine-hip-thrust-starting-from-the-top",
  catalogId: "2935c6f170d88050a884d6eaff4ec24c",
  name: "Single Leg Plate-Loaded Machine Hip Thrust (Starting From The Top)",
  // Below the dossier's 50 kg: the model's horns put 1.33 times the plates on the hips, and at 50 kg the working hip
  // falls 45% short mid-thrust.
  loadKg: 25,
  machine: "drive",
  singleLeg: true,
  heelAlong: 0.11,
});
