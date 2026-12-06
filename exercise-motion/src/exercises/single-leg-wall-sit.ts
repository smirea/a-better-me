import { wallSit } from "./_g02-wall-sit";

export const spec = wallSit({
  id: "single-leg-wall-sit",
  catalogId: "2055c6f170d8805e89edc426eed603c6",
  name: "Single Leg Wall Sit",
  kind: "sit",
  legs: ["L"],
  // "Situate your feet near hip width apart from each other with your toes facing straight ahead."
  stanceX: 0.12,
  checks: [],
});
