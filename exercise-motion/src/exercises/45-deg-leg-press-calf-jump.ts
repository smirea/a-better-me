import { pressCalf } from "./_g18-press-calf";

export const spec = pressCalf({
  id: "45-deg-leg-press-calf-jump",
  catalogId: "2ab5c6f170d88083b07ce7a4c4efcc7d",
  name: "45° Leg Press Calf “jump”",
  kg: 80,
  press: "45",
  feet: "both",
  stanceX: 0.11,
  toeOut: 0.1,
  ballAlong: 0.03,
  kind: "jump",
  knee: { start: 25, end: 3 },
  ankle: { start: 12, end: -43 },
  sledSeed: 0.45,
  cues: {
    stretch: "Reverse the movement in a controlled manner, by allowing your feet to point back closer toward you through the full range of motion your calf flexibility permits while mildly bending your knees.",
    point: "Once you have pointed your feet as far as your ankle mobility permits with your knees fully straightened, you have finished the lifting phase.",
    knees: "While simultaneously straightening your knees quickly, forcefully push through the balls of your feet to point your feet away from you (like when stepping on a car’s gas pedal) and press the platform away.",
    lowering: "As you use your calves to perform most of the work with some assistance from your quads, this quick movement should resemble a jump rope motion but without the ball of your foot leaving the platform.",
    edge: "With a near hip width stance, place the balls of your feet onto the bottom of the foot plate with your heels hanging off the edge.",
    back: "Your back should be flat rather than being rounded in a slouched posture, which may occur if you do not situate your hips far enough back against the back rest.",
  },
});
