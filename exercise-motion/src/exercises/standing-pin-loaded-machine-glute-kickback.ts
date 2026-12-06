import { gluteKickback, STANDING_CUES } from "./_g19-glute-kickback";

export const spec = gluteKickback({
  id: "standing-pin-loaded-machine-glute-kickback",
  catalogId: "1a35c6f170d8805391a2e2f61009d836",
  name: "Standing Pin-Loaded Machine Glute Kickback",
  machine: "kickback-standing",
  loadKg: 40,
  footOffset: 0,
  lean: [35, 50],
  startHip: [70, 90],
  endHip: [-20, -8],
  endKnee: [25, 55],
  trunk: { pad: "chest_pad", on: ["chestFront"], along: [0.15, 0.19] },
  tapAtStretch: true,
  cues: {
    pad: "During the entire set, keep your chest snugly against the chest pad and your imaginary belt buckle pointing straight ahead.",
    planted: STANDING_CUES.planted,
  },
});
