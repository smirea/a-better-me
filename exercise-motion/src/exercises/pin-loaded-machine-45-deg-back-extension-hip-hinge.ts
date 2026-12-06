import { loadedBackExtensionMachine } from "../machines";
import { loadedBackExtension } from "./_g16-loaded-backext";

export const spec = loadedBackExtension({
  id: "pin-loaded-machine-45-deg-back-extension-hip-hinge",
  catalogId: "3015c6f170d8809c8851e83b9e986ac6",
  name: "Pin-Loaded Machine 45° Back Extension (Hip Hinge)",
  defaultLoadKg: 40,
  loadUnit: "total",
  machine: loadedBackExtensionMachine,
  load: "stack",
});
