import { facePull } from "./cable-face-pull";

export const spec = facePull({
  id: "low-pulley-cable-face-pull",
  catalogId: "2ab5c6f170d88056b4b7ecef4d1ae9b4",
  name: "Low Pulley Cable Face Pull",
  // Near hip height, clearly below the chest, so the cable runs diagonally up to the face.
  pulleyY: 0.95,
  outstretched: {
    label: "Starts with straight arms angled down along the cable, palms down, hands together with the stoppers between them",
    cue: "You should finish in the starting position with your elbows straightened and arms angled forward and downward in front of you.",
    maxRaise: 80,
  },
  startElev: 62,
  lowestRaise: 40,
  eyesCue: "Drive your elbows diagonally backward and upward while flaring them out away from your sides. Simultaneously spread your hands apart as you pull the cable up toward your eyes.",
  stanceCue: "With your feet hip-width apart, slightly bend your knees, and adopt a staggered stance with one foot slightly in front of the other, or keep your feet symmetrical.",
  loweringCue: "You do not have to perform this lowering phase with an extremely slow tempo, but you should actively control it the entire time rather than letting the cable abruptly pull your arms forward.",
});
