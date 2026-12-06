import { pressCalf } from "./_g18-press-calf";

export const spec = pressCalf({
  id: "single-leg-pin-loaded-leg-press-calf-raise",
  catalogId: "1ac5c6f170d88096a00cda012fa6cad7",
  name: "Single Leg Pin-Loaded Leg Press Calf Raise",
  kg: 40,
  press: "pin",
  feet: "R",
  stanceX: 0.1,
  toeOut: 0.1,
  ballAlong: 0.10,
  kind: "raise",
  knee: { start: 11, end: 11 },
  ankle: { start: 20, end: -30 },
  sledSeed: 0.4,
  freeFoot: { x: 0.42, z: 0.35 },
  cues: {
    stretch: "Strive to lower your heels as far as you can, and you will likely feel a stretching sensation in your calf at the bottom position.",
    point: "Press the platform away from you by pointing the ball of your foot away from you (in a manner similar to stepping on a car’s gas pedal) through your ankle’s available range of motion.",
    knees: "Motion should occur exclusively at your ankle, while your knee and hip do not move.",
    lowering: "In a controlled manner, reverse the motion by allowing the front half of your foot to move back toward you through your ankle’s available range of motion.",
    edge: "Place the front half of one foot onto the bottom of the foot plate with your heel hanging off the edge.",
    back: "Your low back should be in a fairly flat position rather than being meaningfully rounded, like in a slouched position, which could occur if you sit your hips excessively forward.",
    tension: "If the seat is positioned too far back, the machine may not be able to provide tension throughout your full ankle range of motion.",
  },
});
