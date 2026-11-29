import { cablePulldown } from "./_pulldown";

export const spec = cablePulldown({
  id: "wide-grip-cable-lat-pulldown",
  catalogId: "1a15c6f170d8809d8cdbf9394bfb079c",
  name: "Wide Grip Cable Lat Pulldown",
  loadKg: 50,
  /**
   * The hands sit on the straight part of the bar at one and a half times shoulder width, as in the catalog's photos
   * and the grip studies call wide (Andersen et al., 2014), not out on the cranked ends.
   */
  grip: 0.31,
  style: "overhand",
  forearmsStacked: true,
  cues: {
    lean: "In the seated position, slightly lean your torso backward at your hips. Maintain this slight backward lean throughout your set, rather than leaning further backward.",
    armsUp:
      "From this position, your elbows should be straight, with your arms overhead and slightly forward (rather than completely vertical).",
    barToChest:
      "When pulling through your full range of motion, you should finish with the bar touching your upper chest or very close to doing so.",
    elbowsDown:
      "Pull the bar down toward your upper chest by driving your elbows down toward your sides as you progressively bend them.",
    scapulaeDown: "Simultaneously pull your shoulder blades down away from your ears.",
    feetFlat:
      "Adjust the thigh pad to a height that lets you position your thighs snugly against it while sitting with your feet flat on the floor.",
  },
});
