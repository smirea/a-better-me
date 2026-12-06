import { backPadSquat, HACK_SQUAT_CUES, LEVERAGE_SETUP } from "./_g18-back-pad-squat";

export const spec = backPadSquat({
  id: "leverage-machine-squat",
  catalogId: "2fe5c6f170d8809c9102d308364d3f41",
  name: "Leverage Machine Squat",
  kg: 80,
  ...LEVERAGE_SETUP,
  stanceX: 0.2,
  toeOut: 0.35,
  // "Starting near the middle of the footplate is often appropriate."
  heelAlong: 0.28,
  // "Straighten your knees to stand upright and lift the machine’s lever arm off the stopper."
  topHip: [0, 15],
  // "Simultaneously bend at your hips and knees to squat down." The yoke's arc takes the pads 5 cm back on the way
  // down, so the shoulders must follow them back: the hips go back far enough that the torso leans only about 20°.
  hipPath: 0.4,
  extraGoals: LEVERAGE_SETUP.goals,
  top: { y: 1.04, z: -0.02, pitch: 6, hip: 8, knee: 6, ankle: 2 },
  bottom: { y: 0.62, z: -0.3, pitch: 18, hip: 90, knee: 102, ankle: 26 },
  bottomKnee: [98, 108],
  depth: {
    lo: 90,
    hi: 135,
    cue: "People can commonly descend until their knees are bent by at least 90 degrees, and some lifters can reach the point at which their thighs touch their calves with their knees fully bent.",
  },
  lockout: {
    lo: 0,
    hi: 15,
    cue: "Based on your preference, you can finish with your knees fully straightened or ever so slightly bent.",
  },
  cues: {
    knees: HACK_SQUAT_CUES.cues.knees,
    back: "Simultaneously bend at your hips and knees to squat down in a controlled manner while keeping your chest up and lower back flat.",
    neck: "Rather than being rounded in a slouched posture, your back and neck should be near a neutral position, like when you are normally standing upright and looking straight ahead.",
    lower: "While you do not have to perform an extremely slow lowering phase, you should be actively in control the entire time.",
  },
});
