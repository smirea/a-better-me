import { pressCalf } from "./_g18-press-calf";

export const spec = pressCalf({
  id: "pin-loaded-leg-press-calf-raise",
  catalogId: "1ac5c6f170d8803f915fec32a9820548",
  name: "Pin-Loaded Leg Press Calf Raise",
  kg: 80,
  press: "pin",
  feet: "both",
  stanceX: 0.17,
  toeOut: 0.1,
  ballAlong: 0.03,
  kind: "raise",
  knee: { start: 10, end: 10 },
  ankle: { start: 20, end: -30 },
  sledSeed: 0.4,
  cues: {
    stretch: "Strive to lower your heels as far as you can, and you will likely feel a stretching sensation in your calf at the bottom position.",
    point: "Press the platform away from you by pointing the balls of your feet away from you (in a manner similar to stepping on a car’s gas pedal) through the available range of motion of your ankles.",
    knees: "Motion should occur exclusively at your ankles, while knees and hips do not move.",
    lowering: "In a controlled manner, reverse the motion by allowing the front halves of your feet to move back toward you through the available range of motion of your ankles.",
    edge: "With approximately a shoulder width stance, place the front halves of your feet onto the bottom of the foot plate with your heels hanging off the edge.",
    back: "Your low back should be in a fairly flat position rather than being meaningfully rounded, like in a slouched position, which could occur if you sit your hips excessively forward.",
    tension: "If the seat is positioned too far back, the machine may not be able to provide tension throughout your full ankle range of motion.",
  },
});
