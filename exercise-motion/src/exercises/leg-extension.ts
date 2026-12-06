import { legExtension } from "./_g18-leg-extension";

export const LEG_EXTENSION_CUES = {
  pivot: "Your knees are aligned with the machine’s pivot point if you can draw a straight line through the center of both knees to the pivot point.",
  seat: "As your lower legs move through motion at your knees, you should keep the rest of your body stationary throughout your set as your thighs remain in contact with the seat.",
  kick: "Through a controlled kicking motion, progressively extend (straighten) your knees to lift up the shin pad until you have fully straightened your knees.",
  lower:
    "Reverse the movement as you allow your knees to bend progressively in a controlled manner to lower the shin pad until you have returned to the starting position with your knees bent as much as the machine permits.",
  handles: "For additional stability, firmly grasp the handles and continue holding them throughout your set.",
};

export const spec = legExtension({
  id: "leg-extension",
  catalogId: "1a25c6f170d880c59f17ce7802758fc3",
  name: "Leg Extension",
  kg: 50,
  loading: "stack",
  working: ["L", "R"],
  cues: LEG_EXTENSION_CUES,
});
