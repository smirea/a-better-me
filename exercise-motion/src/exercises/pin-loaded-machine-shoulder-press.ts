import { shoulderPressMachineOverhand } from "../machines";
import { seatedLeverShoulderPress } from "./_machine-shoulder-press";

const bind = shoulderPressMachineOverhand();
const pivot = bind.pivots!.arm_L.origin;
const handle = bind.handles!.handle_L.pos;
/** The stack rises 0.3 m for every radian the two arms turn together (`lever-press.ts`). */
const LIFT = 0.3;

export const spec = seatedLeverShoulderPress({
  id: "pin-loaded-machine-shoulder-press",
  catalogId: "1a15c6f170d880fc9e97e840aa8098c7",
  name: "Pin-Loaded Machine Shoulder Press",
  defaultLoadKg: 50,
  machine: shoulderPressMachineOverhand,
  load: { stackShare: LIFT / Math.hypot(handle[1] - pivot[1], handle[2] - pivot[2]) / 2 },
  style: "overhand",
  seatOffset: 0.05,
  handleHeight: {
    lo: -0.04,
    hi: 0.1,
    cue: "Adjust the machine’s seat to a height that places the handles near shoulder level once you are seated.",
  },
  pressCue: "Press the handles up overhead until you have straightened your elbows.",
});
