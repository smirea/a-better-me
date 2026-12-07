import { wallSit } from "./_g02-wall-sit";

export const spec = wallSit({
  id: "bodyweight-wall-sit",
  catalogId: "1a25c6f170d880e988f9f3837d4eb70b",
  name: "Bodyweight Wall Sit",
  kind: "sit",
  legs: ["L", "R"],
  // "Situate your feet near shoulder width apart".
  stanceX: 0.17,
  checks: [],
});
