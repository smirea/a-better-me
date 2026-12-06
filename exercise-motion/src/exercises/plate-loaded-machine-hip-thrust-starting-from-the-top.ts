import { hipThrust } from "./_g19-hip-thrust";

export const spec = hipThrust({
  id: "plate-loaded-machine-hip-thrust-starting-from-the-top",
  catalogId: "2935c6f170d880e9a219eca5177ee822",
  name: "Plate-Loaded Machine Hip Thrust (Starting From The Top)",
  // Below the dossier's 120 kg: the model's horns ride 0.68 m out from the axle against the pad's 0.51 m, so the hips
  // take 1.33 times the plates, and at 120 kg the hip extensors fall 21% short mid-thrust.
  loadKg: 90,
  machine: "drive",
  singleLeg: false,
  heelAlong: 0.11,
});
