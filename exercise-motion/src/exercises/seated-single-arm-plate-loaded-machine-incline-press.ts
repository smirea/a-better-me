import { seatedInclinePress } from "./_g17-seated-incline-press";

export const spec = seatedInclinePress({
  id: "seated-single-arm-plate-loaded-machine-incline-press",
  catalogId: "2cc5c6f170d8800798eddcf4b873de4c",
  name: "Seated Single Arm Plate-Loaded Machine Incline Press",
  defaultLoadKg: 25,
  loadUnit: "total",
  machine: "plate",
  arms: "right",
  path: "incline",
  handleCue: "Adjust the machine’s seat to a height that situates the handles level with your middle-to-upper chest once you are seated.",
  forearmStartCue: "Consequently, you can initially position your elbow so that your forearm forms approximately a 30-45 angle with the ground.",
  pressCue: "While keeping your forearm aligned with the angle at which you are pressing, press the handle forward and upward until you have straightened your elbow.",
  lowerCue: "Reverse the movement by allowing the handle to move downward and backward in a controlled manner toward the starting position.",
  forearmCue: "Continue keeping your forearm aligned with the angle of your press.",
  wristCue: "Hold the handle on top of the base of your palm (AKA heel of your hand) with a mostly straight wrist that allows for a comfortable and stable grip throughout your set.",
  bladesCue: "Throughout your set, continue keeping your shoulder blades pulled back together, back snugly against the back pad, and feet planted on the ground.",
  neckCue: "If the back pad is sufficiently tall, rest your head against it. Otherwise, keep your neck near a neutral position, like when you are normally looking straight ahead.",
  gripCue: {
    lo: 1.1,
    hi: 1.5,
    cue: "Grasping the handle where it would result in a moderately outside shoulder-width grip if you used both handles works well for many lifters.",
  },
});
