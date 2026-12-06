import { floorCalfRaise } from "./_g02-ankle-raise";

export const spec = floorCalfRaise({
  id: "standing-on-ground-single-leg-bodyweight-calf-raise",
  catalogId: "1a15c6f170d88036a293d329ecf9fd76",
  name: "Standing On Ground Single Leg Bodyweight Calf Raise",
  feet: ["L"],
  hand: "L",
  // The standing foot under the body's centre of mass so the support stays between foot and hand.
  stanceX: 0.03,
});
