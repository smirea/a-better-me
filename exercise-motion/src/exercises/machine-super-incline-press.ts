import { mostlyUpward, seatedInclinePress } from "./_g17-seated-incline-press";

export const spec = seatedInclinePress({
  id: "machine-super-incline-press",
  catalogId: "2fe5c6f170d8809c9e9de9929f46e34e",
  name: "Machine Super Incline Press",
  defaultLoadKg: 20,
  loadUnit: "perSide",
  machine: "plate",
  arms: "both",
  path: "super",
  seatOffset: -0.06,
  handleCue: "Adjust the machine’s seat to a height that situates the handles approximately level with your upper chest once you are seated.",
  forearmStartCue:
    "With a super incline press, you will be pressing at a high incline that should result in your forearms angling diagonally upward and forward.",
  pressCue: "While keeping your forearms aligned with the angle at which you are pressing, press the handles upward and moderately forward until you have straightened your elbows.",
  lowerCue: "Reverse the movement by allowing the handles to move downward and backward in a controlled manner toward the starting position.",
  forearmCue: "Continue keeping your forearms aligned with the angle of your press.",
  wristCue:
    "Hold the handles on top of the bases of your palms (AKA heels of your hands) with mostly straight wrists that allow for a comfortable and stable grip that you will maintain throughout your set.",
  bladesCue: "Throughout your set, continue keeping your chest up, back snugly against the back pad, and feet planted on the ground.",
  neckCue:
    "Based on your preference and the height of the back pad, you can rest your head against the back pad or keep it just in front of the pad with your neck near a neutral position, like when you are normally looking straight ahead when standing upright.",
  gripCue: { lo: 1.0, hi: 1.3, cue: "Placing your hands mildly outside shoulder width can work well for many people." },
  extraChecks: mostlyUpward(
    "With a greater degree of vertical motion than horizontal motion due to the high incline, you can think about driving your elbows diagonally forward and upward while they progressively straighten.",
  ),
});
