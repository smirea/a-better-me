import { dumbbellPress } from "./_dumbbell-press";

export const spec = dumbbellPress({
  id: "neutral-grip-dumbbell-bench-press",
  catalogId: "1a05c6f170d880a6b539ef74691f8c75",
  name: "Neutral Grip Dumbbell Bench Press",
  loadKg: 22.5,
  backAngle: 0,
  kind: "bench",
  flare: [20, 40],
  neutral: true,
  seatAlong: 0.1,
  stanceX: 0.3,
  heelZ: 0.3,
  // From past the feet and above: the tucked elbows and the palms facing each other read from here.
  camera: { view: "Angle", azimuthDeg: -30, elevationDeg: 40, zoom: 1.25 },
  cues: {
    lower: "There is no need to lower the dumbbells extremely slowly, but you should actively control the entire descent.",
    feet: "Once you are lying down, your feet should be flat on the ground, approximately shoulder width apart from each other, in a stable position stacked under your bent knees.",
    bench: "Keep your feet flat on the floor and your buttocks, upper back, and head in contact with the bench throughout the exercise.",
    blades: "Pull your shoulder blades back together and keep them in this position throughout your set.",
    back: "Rather than excessively arching your lower back, maintain the natural curvature of your lower back like when you are normally standing upright.",
    flare:
      "Keeping your elbows tucked to the extent that your upper arms form near 30-degree angles with your torso (when viewed from above) is generally appropriate. Strive to finish with your upper arms forming close to 30-degree angles with your torso.",
    flareLabel: "Elbows tucked near 30°",
    forearms:
      "While motion simultaneously occurs at your shoulders and elbows, keep your forearms in a vertical position throughout the press, as your wrists and dumbbells remain stacked over your elbows.",
    handles:
      "Throughout the set, keep your palms facing each other as you avoid notably flaring your elbows out away from your sides, like you otherwise do with a standard dumbbell bench press.",
    top: "Press the dumbbells upward by driving your elbows upward as you progressively straighten them until your arms are directed straight up toward the ceiling. At the end of the lifting phase, the dumbbells should be situated vertically over your shoulders.",
    bottom:
      "How far you can lower the dumbbells with vertical forearms will be affected by your individual shoulder mobility, but most people have the mobility to descend until their hands are at least level with their chest.",
  },
});
