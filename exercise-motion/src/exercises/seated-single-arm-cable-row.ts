import { cableRow, ROW_HINTS } from "./_g16-cable-row";

export const spec = cableRow({
  id: "seated-single-arm-cable-row",
  catalogId: "1a15c6f170d88023adc2c02536b492c7",
  name: "Seated Single Arm Cable Row",
  loadKg: 27.5,
  // "People often find that the neutral grip feels most natural."
  hold: { kind: "d-handle" },
  flare: [0, 25],
  hints: ROW_HINTS.single,
  waivers: [
    {
      rule: "seat-place",
      reason:
        "The lifter sits off the middle of the seat on purpose: \"Slightly scoot to one side to situate the shoulder on the side you are about to train in front of the cable ... this asymmetrical sitting position will allow you to row straight backward in line with the cable’s resistance.\"",
    },
  ],
  cues: {
    knees: "Allow your knees to bend to an angle that allows you to feel stable and comfortable.",
    upright: "Lean forward at your hips until you are able to use one hand to grasp the handle firmly with an extended elbow before leaning backward until you are sitting with an upright torso.",
    still: "Movement should occur at your shoulder, shoulder blade, and elbow, but your knees, hips, and lower back should remain nearly stationary in a stable position throughout the set.",
    reach: "Finish with your arm fully outstretched in front of you with a straight elbow.",
    finish: "Pull through your available range of motion, which will typically result in your elbow being level with your torso or slightly behind your torso at the end of the lifting phase.",
    blades: "Pull the handle back toward your torso by driving your elbow backward while simultaneously bending and pulling your shoulder blade backward.",
    flare:
      "Move your elbow through a path of motion that feels comfortable to you, which will typically involve keeping it tucked close to your side with this variation rather than notably flaring your elbow up and away from your side.",
    feet: "On the side you are about to train, position your foot in contact with the machine’s foot plate or the base of the adjustable cable station. Position your other foot similarly, or flat on the ground with a bent knee, based on what feels comfortable and stable to you when using your specific cable machine.",
    lower: "Reverse the movement by allowing your elbow to move forward in a controlled manner as it progressively straightens to move the handle forward.",
    square: "As opposed to keeping the center of your chest aligned with the cable (like you would when rowing with both sides simultaneously), this asymmetrical sitting position will allow you to row straight backward in line with the cable’s resistance.",
  },
});
