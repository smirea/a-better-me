import { adjustableBenchMachine } from "./adjustable-bench";
import { aerobicStepMachine } from "./aerobic-step";
import { backExtensionBenchMachine } from "./back-extension-bench";
import { chestPressMachine } from "./chest-press-machine";
import { declineBenchMachine } from "./decline-bench";
import { SPECS } from "./core";
import { dipPullupStationMachine } from "./dip-pullup-station";
import { cableCrossoverMachine, dualAdjustablePulleyMachine } from "./dual-adjustable-pulley";
import { ghdMachine } from "./ghd";
import { landmineMachine } from "./landmine";
import { abCrunchMachine, preacherCurlMachine, seatedDipMachine } from "./lever-arms";
import { plateLoadedInclinePressMachine, plateLoadedShoulderPressMachine, shoulderPressMachine } from "./lever-press";
export type { LeverPressState } from "./lever-press";
import { latPulldownMachine } from "./lat-pulldown";
import { legExtensionMachine } from "./leg-extension";
import { legPress45Machine } from "./leg-press-45";
import { olympicInclineBenchMachine } from "./olympic-incline-bench";
import { PEC_DECK_LIFT, pecDeckMachine } from "./pec-deck";
import { plyoBoxMachine } from "./plyo-box";
import { powerRackMachine, rackHeightsFor } from "./power-rack";
import { rowMachine } from "./row-machine";
import { preacherBenchMachine } from "./preacher-bench";
import { seatedCableRowMachine } from "./seated-cable-row";
import { seatedLegCurlMachine } from "./seated-leg-curl";
import { seatedLegPressMachine } from "./seated-leg-press";
import { singleCableTowerMachine } from "./single-cable-tower";
import { slantBoardMachine } from "./slant-board";
import { smithMachineMachine } from "./smith-machine";
import { tBarRowMachine } from "./t-bar-row";

export * from "./core";
export * from "./free-weights";
export * from "./skins";
export {
  PEC_DECK_LIFT,
  abCrunchMachine,
  adjustableBenchMachine,
  aerobicStepMachine,
  backExtensionBenchMachine,
  cableCrossoverMachine,
  chestPressMachine,
  declineBenchMachine,
  dipPullupStationMachine,
  dualAdjustablePulleyMachine,
  ghdMachine,
  landmineMachine,
  latPulldownMachine,
  legExtensionMachine,
  legPress45Machine,
  olympicInclineBenchMachine,
  pecDeckMachine,
  plateLoadedInclinePressMachine,
  plateLoadedShoulderPressMachine,
  plyoBoxMachine,
  powerRackMachine,
  rackHeightsFor,
  rowMachine,
  preacherBenchMachine,
  preacherCurlMachine,
  seatedCableRowMachine,
  seatedDipMachine,
  seatedLegCurlMachine,
  seatedLegPressMachine,
  shoulderPressMachine,
  singleCableTowerMachine,
  slantBoardMachine,
  smithMachineMachine,
  tBarRowMachine,
};

/** Every canonical machine's default instance, keyed by id (also the GLB file name under `models/machines/`). */
export const MACHINES = {
  "adjustable-bench": () => adjustableBenchMachine(),
  "power-rack": () => powerRackMachine(),
  "olympic-incline-bench": () => olympicInclineBenchMachine(),
  "dual-adjustable-pulley": () => dualAdjustablePulleyMachine(),
  "cable-crossover": () => cableCrossoverMachine(),
  "single-cable-tower": () => singleCableTowerMachine(),
  "lat-pulldown": () => latPulldownMachine(),
  "seated-cable-row": () => seatedCableRowMachine(),
  "smith-machine": () => smithMachineMachine(),
  "leg-press-45": () => legPress45Machine(),
  "seated-leg-press": () => seatedLegPressMachine(),
  "leg-extension": () => legExtensionMachine(),
  "seated-leg-curl": () => seatedLegCurlMachine(),
  "chest-press-machine": () => chestPressMachine(),
  "dip-pullup-station": () => dipPullupStationMachine(),
  "preacher-bench": () => preacherBenchMachine(),
  "back-extension-bench": () => backExtensionBenchMachine(),
  "plyo-box": () => plyoBoxMachine(),
  "aerobic-step": () => aerobicStepMachine(),
  landmine: () => landmineMachine(),
  "decline-bench": () => declineBenchMachine(),
  ghd: () => ghdMachine(),
  "slant-board": () => slantBoardMachine(),
  "t-bar-row": () => tBarRowMachine(),
  "row-machine": () => rowMachine(),
  "pec-deck": () => pecDeckMachine(),
  "shoulder-press-machine": () => shoulderPressMachine(),
  "plate-loaded-shoulder-press": () => plateLoadedShoulderPressMachine(),
  "plate-loaded-incline-press": () => plateLoadedInclinePressMachine(),
  "preacher-curl-machine": () => preacherCurlMachine(),
  "seated-dip-machine": () => seatedDipMachine(),
  "ab-crunch-machine": () => abCrunchMachine(),
} as const;

export type MachineId = keyof typeof MACHINES;

for (const spec of Object.values(SPECS)) {
  if (spec.kind === "machine" && !(spec.id in MACHINES)) throw new Error(`anchors.json has ${spec.id} but no factory`);
}
