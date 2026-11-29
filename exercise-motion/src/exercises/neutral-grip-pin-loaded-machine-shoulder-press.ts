import { shoulderPressMachine } from "../machines";
import { seatedLeverShoulderPress } from "./_machine-shoulder-press";

const bind = shoulderPressMachine();
const pivot = bind.pivots!.arm_L.origin;
const handle = bind.handles!.handle_L.pos;
/** The stack rises 0.3 m for every radian the two arms turn together (`lever-press.ts`). */
const LIFT = 0.3;

export const spec = seatedLeverShoulderPress({
  id: "neutral-grip-pin-loaded-machine-shoulder-press",
  catalogId: "1a15c6f170d880a19fdfee37bb2e5ee3",
  name: "Neutral Grip Pin-Loaded Machine Shoulder Press",
  defaultLoadKg: 60,
  machine: shoulderPressMachine,
  load: { stackShare: LIFT / Math.hypot(handle[1] - pivot[1], handle[2] - pivot[2]) / 2 },
  style: "neutral",
  seatOffset: 0.05,
  handleHeight: {
    lo: 0.02,
    hi: 0.14,
    cue: "Adjust the machine’s seat to a height that places the handles slightly above shoulder level once you are seated.",
  },
  pressCue: "Press the handles up overhead until you have straightened your elbows.",
});
