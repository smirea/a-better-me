import { chestToFloor, FLARE, flatHands, pushUp } from "./_g02-push-up";

/** Hands "about twice shoulder width distance apart": ±0.40 m on a 0.40 m biacromial width, fingers a little out. */
export const spec = pushUp({
  id: "wide-grip-push-up",
  catalogId: "1a05c6f170d88091bae1f8c38abe474e",
  name: "Wide Grip Push-Up",
  hands: flatHands(0.4, 0.25, 15),
  flare: FLARE.wide,
  depth: chestToFloor(),
});
