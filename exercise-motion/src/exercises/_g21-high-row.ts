import { anchorPoint, SIDES, type Side } from "../body";
import type { FormCheck } from "../exercise";
import { leverRowHighMachine, machineSpec, PIN_ROW_LIFT, pinRowHighMachine } from "../machines";
import { deg } from "../math";
import { seatedRow, trunkLean } from "./_g21-seated-rows";

const pin = machineSpec("pin-row-high");
const pivot = pin.anchors.pivots!.lever_L.origin;
const handle = pin.anchors.handles!.handle_L.pos;
/** Each arm lifts its own stack `PIN_ROW_LIFT` metres per radian, so a hand at the handle's radius carries that ratio of it. */
const STACK_SHARE = PIN_ROW_LIFT["pin-row-high"] / Math.hypot(handle[1] - pivot[1], handle[2] - pivot[2]);

/**
 * The seated high row (`lever-row-high` with plates, `pin-row-high` with a stack per arm): thighs under the pad, chest
 * on the upright pad, the arms raised overhead in line with the levers, then the elbows driven down and back to the
 * sides as the blades come down and together. `single` rows the right arm with the left hand on the centre handle.
 */
export function highRow(variant: {
  id: string;
  catalogId: string;
  name: string;
  defaultLoadKg: number;
  loading: "plates" | "stack";
  single?: boolean;
  cue: { chest: string; feet: string; reach: string; apart: string; together: string; finish: string; back: string; upright: string; overhead: string };
}) {
  const one = variant.single === true;
  const sides: Side[] = one ? ["R"] : [...SIDES];
  const machine = variant.loading === "stack" ? pinRowHighMachine : leverRowHighMachine;
  // The pad all the way down its rail: the seated thighs sit just under its lowest setting.
  const thighPadOffset = -0.045;
  const thighPad = machine({ thighPadOffset }).surfaces!;
  const checks: FormCheck[] = [
    {
      id: "thighs-under-pad",
      label: "Thighs snug under the thigh pad",
      cue: "Adjust the thigh pad or seat to a height that lets you position your thighs snugly against the thigh pad while sitting with your feet flat on the floor.",
      evaluate: ({ body, frames }) => {
        const gap = Math.max(
          ...frames.flatMap((frame) => SIDES.map((side) => (thighPad[`thigh_pad_${side}`].origin[1] - anchorPoint(body, frame, `thighFrontLow_${side}`).y) * 100)),
        );
        return { pass: gap <= 2, measured: `thighs up to ${gap.toFixed(1)} cm under the pad` };
      },
    },
    {
      id: "upright",
      label: "Torso stays upright",
      cue: variant.cue.upright,
      evaluate: ({ body, frames }) => {
        const lean = frames.map((frame) => trunkLean(body, frame));
        const change = Math.max(...lean) - Math.min(...lean);
        const worst = Math.max(...lean.map(Math.abs));
        return { pass: worst <= 12 && change <= 3, measured: `trunk ${worst.toFixed(0)}° off upright, changing ${change.toFixed(1)}° over the rep` };
      },
    },
    {
      id: "arms-overhead",
      label: "Arms raised overhead at full reach",
      cue: variant.cue.overhead,
      evaluate: ({ angles, top }) => {
        const elev = Math.min(...sides.map((side) => deg(angles[top][`shoulder_${side}.elev`])));
        return { pass: elev >= 130, measured: `upper arm raised ${elev.toFixed(0)}° at full reach` };
      },
    },
    {
      id: "blades-down",
      label: "Shoulder blades pulled down",
      cue: variant.cue.together,
      evaluate: ({ angles, top, bottom }) => {
        const drop = Math.min(...sides.map((side) => deg(angles[top][`clavicle_${side}.elev`]) - deg(angles[bottom][`clavicle_${side}.elev`])));
        return { pass: drop >= 12, measured: `collarbone drops ${drop.toFixed(0)}° over the pull` };
      },
    },
  ];
  return seatedRow({
    id: variant.id,
    catalogId: variant.catalogId,
    name: variant.name,
    defaultLoadKg: variant.defaultLoadKg,
    loadUnit: one ? "total" : "perSide",
    machine,
    handle: "handle",
    load: variant.loading === "plates" ? "plates" : STACK_SHARE,
    // The levers draw the handles down by turning negatively about +X, so they fall back by turning positively.
    falls: 1,
    seatZ: -0.27,
    thighPad: true,
    thighPadOffset,
    upright: true,
    single: one ? "R" : undefined,
    start: {
      "clavicle.elev": 20,
      "clavicle.prot": 15,
      "shoulder.elev": 145,
      "shoulder.plane": 60,
      "shoulder.twist": 10,
      "elbow.flex": 5,
      "forearm.pron": 40,
    },
    end: { "clavicle.elev": 0, "clavicle.prot": -15, "shoulder.elev": 35, "shoulder.plane": -65, "shoulder.twist": 20, "elbow.flex": 110 },
    startElev: [135, 160],
    startClavicle: [14, 28],
    endClavicle: [-6, 6],
    endBehind: [0.015, 0.07],
    // The handles finish beside the chest with the elbows down by the ribs, not out to the sides at shoulder height.
    // Past about 36° the pin-loaded model's levers meet its frame.
    endPull: variant.loading === "stack" ? [30, 36] : [32, 38],
    endElev: [20, 60],
    // The elbows come down and back by the ribs; swung out to the sides they only reach the torso's line.
    endFlare: [5, 30],
    elbowOut: 0.12,
    checks,
    cue: variant.cue,
  });
}
