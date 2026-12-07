import { seatedInclinePress } from "./_g17-seated-incline-press";

export const spec = seatedInclinePress({
  id: "seated-pin-loaded-machine-incline-press",
  catalogId: "1a05c6f170d880088024e8984aed4e6a",
  name: "Seated Pin-Loaded Machine Incline Press",
  defaultLoadKg: 60,
  loadUnit: "total",
  machine: "pin",
  arms: "both",
  path: "incline",
  handleCue: "Adjust the machine’s seat to a height that situates the handles level with your middle-to-upper chest once you are seated.",
  forearmStartCue: "Consequently, you can initially position your elbows so that your forearms form approximately 30-45-degree angles with the ground.",
  pressCue: "While keeping your forearms aligned with the angle at which you are pressing, press the handles forward and upward until you have straightened your elbows.",
  lowerCue: "Reverse the movement by allowing the handles to move downward and backward in a controlled manner toward the starting position.",
  forearmCue: "Continue keeping your forearms aligned with the angle at which you are pressing.",
  wristCue:
    "Hold the handles on top of the bases of your palms (AKA heels of your hands) with mostly straight wrists that allow for a comfortable and stable grip that you will maintain throughout your set.",
  bladesCue: "Throughout your set, continue keeping your shoulder blades pulled back together, back snugly against the back pad, and feet planted on the ground.",
  neckCue: "If the back pad is sufficiently tall, rest your head against it. Otherwise, keep your neck near a neutral position, like when you are normally looking straight ahead.",
  gripCue: { lo: 1.1, hi: 1.5, cue: "Placing your hands moderately outside shoulder width can work well for many people." },
});
