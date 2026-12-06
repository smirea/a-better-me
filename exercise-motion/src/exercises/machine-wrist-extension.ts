import { multiForearmWrist } from "./_g20-wrist";

// Extensors are about half as strong as the flexors, hence half the wrist curl's stack.
export const spec = multiForearmWrist({
  id: "machine-wrist-extension",
  catalogId: "3065c6f170d880af969ccfcd27b46502",
  name: "Machine Wrist Extension",
  loadKg: 10,
  mode: "extension",
});
