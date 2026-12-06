import { Vector3 } from "three";
import { anchorPoint, SIDES, sideSign } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { machineSpec, PIN_ROW_LIFT, pinRowMachine } from "../machines";
import { deg } from "../math";
import { flareDeg } from "./_rows";
import { seatedRow } from "./_g21-seated-rows";

type Grip = "neutral" | "overhand" | "underhand" | "wide";

const spec = machineSpec("pin-row-machine");
/**
 * What each hand carries of the stack: both levers lift it at their mean turn, `PIN_ROW_LIFT` metres per radian, and
 * the handle sits its radius from the axle, so a hand pulls half the stack through that ratio.
 */
function stackShare(grip: Grip) {
  const pivot = spec.anchors.pivots!.lever_L.origin;
  const handle = spec.anchors.handles![`${grip}_L`].pos;
  return PIN_ROW_LIFT["pin-row-machine"] / Math.hypot(handle[1] - pivot[1], handle[2] - pivot[2]) / 2;
}

const palm = new Vector3();
const elbowOut = (frame: { pos: Vector3[] }, index: Record<string, number>, side: "L" | "R") =>
  sideSign(side) * (frame.pos[index[`elbow_${side}`]].x - frame.pos[index[`shoulder_${side}`]].x);

/**
 * The chest-supported selectorized row (`pin-row-machine`): seated without a backrest, chest on the small upright pad,
 * feet flat, both levers pulled back to the sides of the torso. The grip sets the handle, the seat and pad settings and
 * how far the elbows flare.
 */
export function pinRow(variant: {
  id: string;
  catalogId: string;
  name: string;
  defaultLoadKg: number;
  grip: Grip;
  seatOffset: number;
  chestPadOffset?: number;
  start: Record<string, number>;
  end: Record<string, number>;
  /** Flare at the finish, in degrees: the cue's range, held at the end key and checked. */
  flare?: [number, number];
  /** The most an elbow may sit out from its shoulder, in metres, where the cue tucks the elbows. */
  elbowOut?: number;
  checks: FormCheck[];
  cue: { chest: string; feet: string; reach: string; apart: string; together: string; finish: string; back: string };
}) {
  const checks: FormCheck[] = [...variant.checks];
  if (variant.flare) {
    const [lo, hi] = variant.flare;
    checks.push({
      id: "flare",
      label: "Elbows flare as the grip asks",
      cue: variant.cue.together,
      evaluate: ({ body, frames, bottom }) => {
        const flare = SIDES.map((side) => flareDeg(body, frames[bottom], side));
        return { pass: flare.every((f) => f >= lo && f <= hi), measured: `elbows flare ${flare.map((f) => f.toFixed(0)).join("° and ")}° at the finish` };
      },
    });
  }
  return seatedRow({
    id: variant.id,
    catalogId: variant.catalogId,
    name: variant.name,
    defaultLoadKg: variant.defaultLoadKg,
    loadUnit: "total",
    machine: pinRowMachine,
    handle: variant.grip,
    style: variant.grip === "wide" ? "overhand" : variant.grip,
    load: stackShare(variant.grip),
    // The levers fall back toward full reach by turning positively about +X.
    falls: 1,
    seatZ: -0.27,
    seatOffset: variant.seatOffset,
    chestPadOffset: variant.chestPadOffset,
    start: variant.start,
    end: variant.end,
    startElev: [70, 95],
    endFlare: variant.flare ? [variant.flare[0] + 3, variant.flare[1] - 3] : undefined,
    endClavicle: [-6, 8],
    elbowOut: variant.elbowOut,
    checks,
    cue: variant.cue,
  });
}

export const PIN_ROW_CUES = {
  apart:
    "To row through your full range of motion, ideally place the chest pad far enough back that you have to push your shoulder blades forward and apart to grasp the handles with your elbows fully straight.",
  finish:
    "Pull through your available range of motion, which will typically result in your elbows being level with your torso or slightly behind your torso at the end of the lifting phase.",
  back: "While you do not have to perform this step extremely slowly, you should avoid letting the weight abruptly yank your arms forward in an uncontrolled fashion.",
  chest: "Keep your chest in contact with the chest pad throughout the set.",
};

/** Shoulders within 12 cm of the handles' height at full reach. */
export function shouldersLevel(cue: string): FormCheck {
  return {
    id: "shoulders-level",
    label: "Shoulders about level with the handles",
    cue,
    evaluate: ({ body, frames, top }) => {
      const off = (frames[top].pos[body.index.shoulder_L].y - anchorPoint(body, frames[top], "grip_L").y) * 100;
      return { pass: Math.abs(off) <= 12, measured: `shoulders ${off.toFixed(1)} cm above the handles at full reach` };
    },
  };
}

/** Elbows no further out from the shoulders than `cm` every frame. */
export function elbowsTucked(cue: string, cm: number): FormCheck {
  return {
    id: "elbows-tucked",
    label: "Elbows tucked by the sides",
    cue,
    evaluate: (context) => everyFrame(context, (frame) => Math.max(...SIDES.map((side) => elbowOut(frame, context.body.index, side))) * 100, cm, " cm of elbow out from the shoulder"),
  };
}

/** Palms within 30° of facing `way` (`in` toward each other, `up`) every frame. */
export function palmsFace(cue: string, way: "in" | "up"): FormCheck {
  return {
    id: `palms-${way}`,
    label: way === "in" ? "Palms face each other" : "Palms face up",
    cue,
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) =>
          Math.max(
            ...SIDES.map((side) => {
              palm.set(-sideSign(side), 0, 0).applyQuaternion(frame.rot[context.body.index[`wrist_${side}`]]);
              const along = way === "in" ? -sideSign(side) * palm.x : palm.y;
              return deg(Math.acos(Math.max(-1, Math.min(1, along))));
            }),
          ),
        30,
        `° of palm off facing ${way}`,
      ),
  };
}
