import { pressCalf } from "./_g18-press-calf";

export const spec = pressCalf({
  id: "45-deg-leg-press-calf-raise",
  catalogId: "1a15c6f170d88074b3d4e1548e32c508",
  name: "45° Leg Press Calf Raise",
  kg: 100,
  press: "45",
  feet: "both",
  stanceX: 0.17,
  toeOut: 0.1,
  ballAlong: 0.03,
  kind: "raise",
  knee: { start: 4, end: 4 },
  ankle: { start: 12, end: -43 },
  sledSeed: 0.5,
  cues: {
    stretch: "Strive to lower your heels as far as you can, and you will likely feel a stretching sensation in your calf at the bottom position.",
    point: "Press the platform away from you by pointing the balls of your feet away from you (in a manner similar to stepping on a car’s gas pedal) through the available range of motion of your ankles.",
    knees: "Motion should occur exclusively at your ankles, while knees and hips do not move.",
    lowering: "In a controlled manner, reverse the motion by allowing the front halves of your feet to move back toward you through the available range of motion of your ankles.",
    edge: "With approximately a shoulder width stance, place the front halves of your feet onto the bottom of the foot plate with your heels hanging off the edge.",
    back: "Your lower back should be in a fairly flat position rather than being meaningfully rounded, like in a slouched position, which could occur if you sit your hips excessively forward when sitting down.",
  },
});
