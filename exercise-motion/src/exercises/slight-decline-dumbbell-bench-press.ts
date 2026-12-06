import { dumbbellPress } from "./_dumbbell-press";

export const spec = dumbbellPress({
  id: "slight-decline-dumbbell-bench-press",
  catalogId: "2535c6f170d8801bab2af2748abfe4e1",
  name: "Slight Decline Dumbbell Bench Press",
  loadKg: 22.5,
  backAngle: 0,
  // "A plate with a thickness of approximately 1-2in (2.5-5cm) ... often includes 25-45lb (and 10-20kg) plates."
  riserKg: 20,
  kind: "bench",
  flare: [45, 75],
  seatAlong: 0.1,
  stanceX: 0.3,
  heelZ: 0.3,
  camera: { view: "Angle", azimuthDeg: -50, elevationDeg: 20, zoom: 1.2 },
  cues: {
    lower: "There is no need to lower the dumbbells extremely slowly, but you should actively control the entire descent.",
    feet: "Once you are lying down, your feet should be flat on the ground, approximately shoulder width apart from each other, in a stable position stacked under your bent knees.",
    bench: "Throughout your set, keep your feet flat on the floor and your buttocks, upper back, and head in contact with the bench.",
    blades: "Pull your shoulder blades back together and keep them in this position throughout your set.",
    back: "Brace your core by tensing the front and sides of your abdominals outward, like you would if you were bracing for someone to strike your stomach with a punch or forcible slap.",
    flare:
      "Flare your elbows moderately out to your sides such that your upper arms form approximately 45-75-degree angles with your torso (when 0 degrees means your upper arms are tucked by your sides and 90 degrees means your upper arms form a “T-shape” with your torso).",
    flareLabel: "Elbows flare 45-75°",
    forearms:
      "While motion simultaneously occurs at your shoulders and elbows, keep your forearms in a vertical position throughout the press, as your wrists and dumbbells remain stacked over your elbows.",
    handles:
      "You should now be holding the dumbbells right by your chest with your forearms in a vertical position, and your wrists stacked over your elbows as the handles of the dumbbells are parallel to your upper arms.",
    top: "Press the dumbbells up by driving your elbows upward and inward in an arcing manner as you progressively straighten them until your arms are directed straight up toward the ceiling. At the end of the lifting phase, the dumbbells should be situated vertically over your shoulders.",
    bottom:
      "How far you can lower the dumbbells with vertical forearms will be affected by your individual shoulder mobility, but most people have the mobility to descend until their hands are at least level with their chest.",
  },
});
