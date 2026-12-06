import { reclinedInclinePress } from "./_g17-reclined-incline-press";

export const spec = reclinedInclinePress({
  id: "reclined-pin-loaded-machine-incline-press",
  catalogId: "26a5c6f170d880eb8aeccd0491568960",
  name: "Reclined Pin-Loaded Machine Incline Press",
  defaultLoadKg: 50,
  loadUnit: "total",
  machine: "pin",
  grip: "overhand",
  arms: "both",
  band: "middleToUpper",
  handleCue: "Adjust the machine’s seat to a height that situates the handles level with your middle-to-upper chest once you are seated.",
  pressCue: "Press the handles upward until you have straightened your elbows.",
  lowerCue: "Reverse the movement by lowering the handles in a controlled manner toward the starting position.",
  forearmCue: "While motion simultaneously occurs at your shoulders and elbows, keep your elbows stacked under your wrists and the handles to maintain vertical forearms when viewed from the side.",
  wristCue: "Hold the handles on top of the bases of your palms (AKA heels of your hands) with mostly straight wrists that allow for a comfortable and stable grip that you will maintain throughout your set.",
  bladesCue: "Throughout your set, continue keeping your shoulder blades pulled back together, buttocks on the seat, back against the back pad, and feet planted on the ground.",
  gripCue: { lo: 1.1, hi: 1.5, cue: "Placing your hands moderately outside shoulder width can work well for many people." },
});
