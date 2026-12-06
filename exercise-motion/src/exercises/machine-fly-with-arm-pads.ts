import { pecDeckArmPadsMachine } from "../machines";
import { pecDeckFly } from "./_pec-deck-fly";

export const spec = pecDeckFly({
  id: "machine-fly-with-arm-pads",
  catalogId: "2a45c6f170d880589653e06d4066b50f",
  name: "Machine Fly with Arm Pads",
  defaultLoadKg: 50,
  machine: pecDeckArmPadsMachine,
  handle: "pad_handle",
  // The short handles turn from side-to-side to fore-and-aft with the arms; their palm normal sets the grip.
  elbowFlex: [80, 100],
  // The pad frames meet with the hands about 25 cm apart; closing further would cross the arms.
  meet: [0.25, 0.28],
  // The forearms ride the pads by a goal, not a required contact: the body's forearm anchor is on the back of it.
  forearmPads: true,
  // Upper arms level in the T, elbows bent square, forearms upright against the pads.
  arms: {
    start: { "shoulder.plane": -4, "shoulder.twist": -80, "elbow.flex": 90, "forearm.pron": 5 },
    end: { "shoulder.plane": 80, "shoulder.twist": -80, "elbow.flex": 90, "forearm.pron": 5 },
  },
});
