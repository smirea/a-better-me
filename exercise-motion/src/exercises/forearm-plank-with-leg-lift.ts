import { plankLift } from "./_g01-plank-limb";

export const spec = plankLift({
  id: "forearm-plank-with-leg-lift",
  catalogId: "1f55c6f170d8803dba14eefc04ac5e66",
  name: "Forearm Plank With Leg Lift",
  arms: "forearm",
  footLift: 0.16,
  legLevel: 8,
  cues: {
    line: "In this position, you should be able to draw a straight line from your legs through your hips to your torso.",
    sag: "Particularly avoid letting your lower back dynamically arch or letting your hip bone (on the side of the leg you are lifting) tilt up.",
    chest: "Do not allow your chest to sag down, which would result in your shoulder blades being pinched back together.",
    neck: "Keep your neck near a neutral position like you would normally do when standing upright.",
    arms: "You should be bearing your bodyweight into the ground through your elbows and feet.",
    feet: "Straighten one knee to move your foot behind you and position the bottom of its toes onto the ground before doing the same with your other leg.",
    lift: "Lifting your leg until it is approximately parallel to the ground is an appropriate range of motion, but you can lift it up slightly higher if you are able to do so without arching your lower back, which can otherwise easily occur if you lift it up too far.",
    hips: "Particularly avoid letting your lower back dynamically arch or letting your hip bone (on the side of the leg you are lifting) tilt up.",
    still: "Except for the one leg you are moving, the rest of your body should be as close to stationary as is physically possible for you.",
  },
});
