import { cablePulldown, SHARED_CUES, SINGLE_ARM_HINTS } from "./_g16-cable-pulldown";

export const spec = cablePulldown({
  id: "single-arm-cable-lat-pulldown",
  catalogId: "1d55c6f170d88028a79af1239c96794e",
  name: "Single Arm Cable Lat Pulldown",
  loadKg: 27.5,
  // A D-handle on the one cable, the palm facing in, which the catalog lets the lifter choose.
  hold: { kind: "d-handle" },
  finish: "side",
  thighPadOffset: 0.005,
  hints: SINGLE_ARM_HINTS,
  elbowsBehind: [0, 0.06],
  elbowsTucked: [-0.03, 0.05],
  bendProgress: 0.15,
  armsPastRibs: true,
  waivers: [
    {
      rule: "seat-place",
      reason:
        "The lifter sits off the middle of the seat on purpose: \"If you are using a machine with only one cable, sit with both feet on the same side of the seat, and press the thigh closest to the middle of the seat under the thigh pad ... this asymmetrical sitting position allows you to pull down in line with the cable’s resistance.\"",
    },
  ],
  cues: {
    ...SHARED_CUES,
    torso: "With your arm closer to the cable, reach overhead to grasp the handle firmly with your elbow straight, then lean your torso slightly backward at the hips.",
    armsUp: "Finish with your elbow fully straightened and your arm overhead, aligned with the cable.",
    finish: "Drive your elbow downward and then backward in an arcing manner while progressively bending it to pull the handle down toward the side of your upper chest.",
    elbows: "Pull through your available range of motion, which will typically result in your elbow being level with your torso or slightly behind your torso at the end of the pull.",
    scapulae: "Simultaneously pull your shoulder blade down away from your ear.",
    feet: "Adjust the height of the thigh pad to a level that allows you to position your thigh snugly against it while sitting with your feet flat on the floor.",
    lower: "There is no need to perform this step extremely slowly, but you should avoid letting the machine’s resistance yank your arm up in an uncontrolled fashion.",
    elbowPoint:
      "After the initial portion of the pull, when your upper arm is approximately parallel with the ground, the bony prominence on the back of your elbow should be pointing predominantly forward as your upper arm is situated in front of your body, rather than having your elbow and upper arm flared out to your side.",
    forearmOnCable: "Keep your forearm aligned in the same direction as the cable, which will naturally occur with the appropriate degree of elbow bend.",
  },
});
