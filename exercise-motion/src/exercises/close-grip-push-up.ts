import { chestToFloor, FLARE, flatHands, pushUp } from "./_g02-push-up";

/** Hands "directly underneath your shoulders (i.e., shoulder-width apart)", elbows tucked. */
export const spec = pushUp({
  id: "close-grip-push-up",
  catalogId: "1a05c6f170d880dfb02cf76f7519927d",
  name: "Close Grip Push-Up",
  hands: flatHands(0.2, 0.25, 5),
  flare: FLARE.tucked,
  depth: chestToFloor(),
});
