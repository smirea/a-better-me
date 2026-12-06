import { seatedHinge } from "./_g16-seated-hinge";

/** Photo `_a`: the left foot is down beside the seat, so the right leg works. */
export const spec = seatedHinge({
  id: "seated-single-leg-cable-romanian-deadlift",
  catalogId: "2e35c6f170d880f88707f8674c880239",
  name: "Seated Single Leg Cable Romanian Deadlift",
  kg: 30,
  seatZ: -0.63,
  knee: [15, 30],
  top: [10, 14],
  forward: [16, 21],
  floorFoot: { side: "L", x: 0.3, z: -0.45 },
  freeLeg: { "hip_L.flex": 70, "hip_L.abd": 20, "knee_L.flex": 90, "ankle_L.dorsi": 5 },
});
