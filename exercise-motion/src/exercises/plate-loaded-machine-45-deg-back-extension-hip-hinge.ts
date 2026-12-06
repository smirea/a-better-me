import { plateLoadedBackExtensionMachine } from "../machines";
import { loadedBackExtension } from "./_g16-loaded-backext";

export const spec = loadedBackExtension({
  id: "plate-loaded-machine-45-deg-back-extension-hip-hinge",
  catalogId: "34a5c6f170d880be9c93c600ef5f237f",
  name: "Plate-Loaded Machine 45° Back Extension (Hip Hinge)",
  defaultLoadKg: 20,
  loadUnit: "perSide",
  machine: plateLoadedBackExtensionMachine,
  load: "plates",
});
