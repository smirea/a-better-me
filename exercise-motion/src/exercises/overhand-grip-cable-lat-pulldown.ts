import { cablePulldown } from "./_pulldown";

export const spec = cablePulldown({
  id: "overhand-grip-cable-lat-pulldown",
  catalogId: "1a15c6f170d8800d8fc9d2c235673bf6",
  name: "Overhand Grip Cable Lat Pulldown",
  loadKg: 55,
  // "Slightly outside shoulder-width": the hands a little outside the shoulders, which sit 0.19 m off the midline.
  grip: 0.25,
  style: "overhand",
  cues: {
    lean: "In the seated position, slightly lean your torso backward at your hips. Maintain this slight backward lean throughout your set.",
    armsUp:
      "From this position, your elbows should be straight, with your arms overhead and slightly forward (rather than completely vertical).",
    barToChest:
      "When pulling through your full range of motion, you should finish with the bar touching your upper chest or very close to doing so.",
    elbowsDown:
      "Pull the bar down toward your upper chest by driving your elbows down toward your sides as you progressively bend them.",
    scapulaeDown: "Simultaneosuly pull your shoulder blades down away from your ears.",
    feetFlat:
      "Adjust the thigh pad to a height that lets you position your thighs snugly against it while sitting with your feet flat on the floor.",
  },
});
