import { elbowsTucked, palmsFace, PIN_ROW_CUES, pinRow, shouldersLevel } from "./_g21-pin-row";

const reach = "Reach fully forward with straight elbows to grasp the parallel handles firmly with your palms facing each other (i.e., a neutral grip).";

export const spec = pinRow({
  id: "neutral-grip-pin-loaded-machine-row",
  catalogId: "1a15c6f170d8807188c0da98a91c30c3",
  name: "Neutral Grip Pin-Loaded Machine Row",
  defaultLoadKg: 55,
  grip: "neutral",
  seatOffset: 0,
  elbowOut: 0.075,
  start: { "clavicle.prot": 15, "shoulder.elev": 80, "shoulder.plane": 90, "shoulder.twist": 0, "elbow.flex": 5, "forearm.pron": 0 },
  end: { "clavicle.prot": -15, "shoulder.elev": 35, "shoulder.plane": -60, "elbow.flex": 100 },
  checks: [
    palmsFace(reach, "in"),
    shouldersLevel(
      "While you can initially adjust the seat to a height that situates your shoulders approximately level with the parallel handles, the seat height that is best for you depends on the specific machine you use, and trying out different positions may be helpful.",
    ),
    elbowsTucked(
      "Move your elbows through a path of motion that feels comfortable to you, which will typically involve keeping them tucked close to your sides with this grip rather than notably flaring your elbows away from your sides.",
      8,
    ),
  ],
  cue: {
    ...PIN_ROW_CUES,
    feet: "Sit down with your chest resting snugly against the chest pad and your feet flat on the floor.",
    reach,
    together: "Pull the handles back toward the sides of your torso by driving your elbows backward while simultaneously bending them and pulling your shoulder blades together.",
  },
});
