import { plateLoadedBackExtensionMachine } from "../machines";
import { machineBackExtension } from "./_machine-back-extension";

export const spec = machineBackExtension({
  id: "plate-loaded-machine-45-deg-back-extension-hip-hinge",
  catalogId: "34a5c6f170d880be9c93c600ef5f237f",
  name: "Plate-Loaded Machine 45° Back Extension (Hip Hinge)",
  defaultLoadKg: 40,
  machine: plateLoadedBackExtensionMachine,
  load: { plates: true },
});
