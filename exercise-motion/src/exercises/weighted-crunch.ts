import { CRUNCH_CUES, floorCrunch } from "./_g01-floor-crunch";

export const spec = floorCrunch({
  id: "weighted-crunch",
  catalogId: "1a35c6f170d8801b9d6af6cb4040482f",
  name: "Weighted Crunch",
  arms: "chest-weight",
  kg: 10,
  cues: {
    ...CRUNCH_CUES,
    chest:
      "At the end of the lifting phase, your chest should be facing at an angle between forward and upward as opposed to only facing upward as it did in the starting position.",
    arms: "While keeping the weight close to your chest, tighten your abdominal muscles to press your lower back down into the ground while you lift your head and shoulder blades up off the ground by curling your middle back.",
    feet: "Lie down on your back next to your weight with your knees bent as the soles of your feet are flat on the ground and approximately hip width apart.",
  },
});
