import { PIN_ROW_CUES, pinRow, shouldersLevel } from "./_g21-pin-row";

export const spec = pinRow({
  id: "overhand-grip-pin-loaded-machine-row",
  catalogId: "1a15c6f170d880409004f87e18f9b974",
  name: "Overhand Grip Pin-Loaded Machine Row",
  defaultLoadKg: 50,
  grip: "overhand",
  // "Situates your shoulders approximately level with the horizontal handles": the seat's top setting.
  seatOffset: 0.1,
  start: { "clavicle.prot": 15, "shoulder.elev": 85, "shoulder.plane": 90, "shoulder.twist": 15, "elbow.flex": 5, "forearm.pron": 80 },
  end: { "clavicle.prot": -15, "shoulder.elev": 62, "shoulder.plane": -30, "shoulder.twist": 30, "elbow.flex": 100 },
  flare: [35, 65],
  checks: [
    shouldersLevel(
      "While you can initially adjust the seat to a height that situates your shoulders approximately level with the horizontal handles, the seat height that is best for you depends on the specific machine you use, and trying out different positions may be helpful.",
    ),
  ],
  cue: {
    ...PIN_ROW_CUES,
    feet: "Sit down with your chest resting snugly against the chest pad and your feet flat on the floor.",
    reach: "Reach fully forward with straight elbows to grasp the horizontally directed handles firmly with your palms facing down (i.e., an overhand grip).",
    together:
      "Allow your elbows naturally to flare out away from your sides in a manner that feels comfortable to you, rather than trying to keep them tucked close to your sides (which is typically more comfortable with a closer underhand or neutral grip).",
  },
});
