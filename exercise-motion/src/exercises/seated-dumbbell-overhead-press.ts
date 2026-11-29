import { dumbbellPress } from "./_dumbbell-press";

export const spec = dumbbellPress({
  id: "seated-dumbbell-overhead-press",
  catalogId: "1a05c6f170d88060bbffeeb9acaa3c80",
  name: "Seated Dumbbell Overhead Press",
  loadKg: 16,
  backAngle: 90,
  kind: "overhead",
  flare: [60, 75],
  seatAlong: 0.12,
  heelZ: 0.53,
  // Nearly front on: both elbows' flare and the dumbbells over the shoulders.
  camera: { view: "Angle", azimuthDeg: -35, elevationDeg: 10, zoom: 1.25 },
  cues: {
    lower: "Reverse the movement by lowering the dumbbells in a controlled manner as your elbows progressively bend while simultaneously moving outward and downward until you have returned to the starting position with the dumbbells by the sides of your shoulders.",
    feet: "After doing so, your feet should be flat on the ground, approximately shoulder width apart from each other, in a stable position stacked under your bent knees.",
    bench: "Throughout your set, continue keeping your feet flat on the floor along with your buttocks, upper back, and head in contact with the bench.",
    blades: "Assume a “proud chest” posture that puffs your chest slightly up toward the ceiling, and maintain this posture throughout your set.",
    back: "Rather than excessively arching your lower back, maintain the natural curvature of your lower back like when you are normally standing upright.",
    flare:
      "When 0 degrees of elbow flare means that your wrists are directly in front of your shoulders with your palms facing each other, and 90 degrees of elbow flare means that your wrists are fully out to your sides with your palms facing straight forward, using about 60-75 degrees of elbow flare is commonly appropriate.",
    flareLabel: "Elbows flare 60-75°",
    forearms:
      "While motion simultaneously occurs at your shoulders and elbows, your forearms should be in a vertical position throughout the press as your wrists and dumbbells remain stacked over your elbows.",
    handles:
      "You should now be holding the dumbbells right by your shoulders with your forearms in a vertical position, and your wrists stacked over your elbows as the handles of the dumbbells are parallel to your upper arms.",
    top: "Press the dumbbells upward by driving your elbows upward and inward in an arcing manner as you progressively straighten your elbows until they are fully straightened with your arms directed straight up toward the ceiling. At the end of the lifting phase, the dumbbells should be situated vertically over your shoulders.",
    bottom:
      "Lower the dumbbells as far as you can while keeping your wrists in a straight position stacked over your elbows as your forearms remain vertical, which should result in your elbows being lower than your shoulders.",
  },
});
