import { elbowsTucked, palmsFace, PIN_ROW_CUES, pinRow } from "./_g21-pin-row";

const reach =
  "Sit down with your chest resting snugly against the torso pad and your feet on the floor before reaching fully forward with straight elbows to grasp the handles firmly with your palms angled upward.";

export const spec = pinRow({
  id: "chest-supported-underhand-grip-pin-loaded-machine-row",
  catalogId: "39a5c6f170d88068a174c97856456c71",
  name: "Chest-Supported Underhand Grip Pin-Loaded Machine Row",
  defaultLoadKg: 50,
  grip: "underhand",
  // "It will generally be preferable to set the seat higher when using an underhand grip compared to an overhand grip":
  // the overhand row already sits at the top setting, so both use it.
  seatOffset: 0.1,
  start: { "clavicle.prot": 15, "shoulder.elev": 85, "shoulder.plane": 90, "shoulder.twist": -5, "elbow.flex": 5, "forearm.pron": -80 },
  end: { "clavicle.prot": -15, "shoulder.elev": 40, "shoulder.plane": -65, "shoulder.twist": 5, "elbow.flex": 105 },
  flare: [0, 30],
  checks: [
    palmsFace(reach, "up"),
    elbowsTucked(
      "Move your elbows through a path of motion that feels comfortable to you, which will typically involve keeping them tucked close to your sides with this grip rather than notably flaring your elbows away from your sides (which is typically more comfortable with a wider overhand grip).",
      8,
    ),
  ],
  cue: {
    ...PIN_ROW_CUES,
    feet: reach,
    reach,
    together: "Pull the handles back toward the sides of your torso by driving your elbows backward while simultaneously bending them and pulling your shoulder blades together.",
  },
});
