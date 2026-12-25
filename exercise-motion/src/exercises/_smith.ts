import { Vector3 } from "three";
import { anchorPoint, SIDES, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { CheckContext, FormCheck, RequiredContact } from "../exercise";
import { smithMachineMachine } from "../machines";
import { deg, type Vec3 } from "../math";
import type { HandGrip } from "../contracts";
import type { Grasp } from "../grasp";
import type { Goal } from "../solver";

/** The carriage's hidden collider prop, whose position is the bar's centre on every frame. */
const CARRIAGE = "smith-machine.carriage";
const BAR_R = 0.0145;
/** Shaft centre this far off the traps, just clear of the skin, as on the free-bar squat. */
export const BAR_SEAT = BAR_R + 0.006;

/**
 * A Smith machine whose bar height is the rep's one extra unknown, solved with the pose. The bar rides vertical
 * rails in the plane `z = pos[2]`, so only its height moves; the machine stops it at the ends of its rails.
 */
export function smithCarriage(options: { pos?: Vec3; yawDeg?: number; safetyY: number }) {
  return smithMachineMachine({
    pos: options.pos ?? [0, 0, 0],
    yawDeg: options.yawDeg ?? 0,
    safetyY: options.safetyY,
    drive: (_frame, extras) => ({ barY: extras[0] }),
  });
}

/** Seeds the bar's height at one end of the rep; the solve settles it from there. */
export const barNear = (body: Body, y: number, weight = 1): Goal => ({ q, push }) => push(weight * (q[body.dofCount] - y));

/** Where a bar resting on the upper back sits: just behind the traps, square to the upper back. */
export function seatOnBack(body: Body, frame: Frame, out = new Vector3()) {
  anchorPoint(body, frame, "traps", out);
  return out.addScaledVector(new Vector3(0, 0, -1).applyQuaternion(frame.rot[body.index.thoracic]), BAR_SEAT);
}

/**
 * Keeps the upper back under the bar: the seat on the traps at the bar's height and in the rails' plane. Unlike a
 * free bar, the bar can't follow the back forward or back, so the back has to stay on the rails' line.
 */
export function barOnBack(body: Body, railZ: number, weight: number): Goal {
  const seat = new Vector3();
  return ({ frame, q, push }) => {
    seatOnBack(body, frame, seat);
    push(weight * seat.x);
    push(weight * (seat.y - q[body.dofCount]));
    push(weight * (seat.z - railZ));
  };
}

/** The bar's centre on frame `index` of a built rep. */
export function barCentre(context: CheckContext, index: number): Vector3 {
  const i = context.sequence.props.findIndex((prop) => prop.id === CARRIAGE);
  if (i < 0) throw new Error(`No ${CARRIAGE} prop: is the Smith machine driven?`);
  return new Vector3(...context.sequence.propStates[index][i].pos);
}

/** How far the seat on the upper back sits from the bar, in metres. */
export function barOffBack(context: CheckContext, index: number): number {
  return seatOnBack(context.body, context.frames[index]).distanceTo(barCentre(context, index));
}

/** Hip joint above the knee joint, in metres. Zero is a thigh parallel to the floor; negative is below parallel. */
export function thighAboveParallel(body: Body, frame: Frame, side: Side): number {
  return frame.pos[body.index[`hip_${side}`]].y - frame.pos[body.index[`knee_${side}`]].y;
}

/** Every point of both soles on the floor. */
export function soleContacts(sides: Side[] = SIDES): RequiredContact[] {
  return sides.flatMap((side) =>
    (["heel", "ballIn", "ballOut", "toe"] as const).map((part) => ({
      label: `${side === "L" ? "Left" : "Right"} ${part}`,
      anchor: `${part}_${side}`,
      surfaceY: 0,
    })),
  );
}

/** Every point of the named soles stays on the floor through the rep. */
export function solesPlanted(cue: string, sides: Side[] = SIDES): FormCheck {
  return {
    id: "soles-planted",
    label: "Soles stay planted",
    cue,
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) => {
          let worst = 0;
          for (const side of sides)
            for (const part of ["heel", "ballIn", "ballOut", "toe"])
              worst = Math.max(worst, Math.abs(anchorPoint(context.body, frame, `${part}_${side}`).y));
          return worst * 1000;
        },
        12,
        " mm off the floor",
      ),
  };
}

/** The bar stays on the upper back on every frame. */
export function barStaysOnBack(cue: string): FormCheck {
  return {
    id: "bar-on-back",
    label: "Bar stays on the upper back",
    cue,
    evaluate: (context) =>
      everyFrame(context, (_frame, _angles, index) => barOffBack(context, index) * 1000, 8, " mm off the traps"),
  };
}

/**
 * Hand spacing against the shoulders, measured between the grip centres and the shoulder joints at the start.
 * `lo` and `hi` bound how far outside each shoulder joint the hand sits, in metres.
 */
export function gripWidth(id: string, label: string, cue: string, lo: number, hi: number): FormCheck {
  return {
    id,
    label,
    cue,
    evaluate: ({ body, frames, top }) => {
      const frame = frames[top];
      const outside = SIDES.map(
        (side) =>
          Math.abs(anchorPoint(body, frame, `grip_${side}`).x) - Math.abs(frame.pos[body.index[`shoulder_${side}`]].x),
      );
      const least = Math.min(...outside);
      const most = Math.max(...outside);
      return {
        pass: least >= lo && most <= hi,
        measured: `hands ${(least * 100).toFixed(0)} to ${(most * 100).toFixed(0)} cm outside the shoulder joints`,
      };
    },
  };
}

/** How far in front of the bar's plane the back of the heels sits through the rep, in metres. */
export function heelsAheadOfBar(cue: string, lo: number, hi: number, sides: Side[] = SIDES): FormCheck {
  return {
    id: "heels-ahead",
    label: "Heels just in front of the bar",
    cue,
    evaluate: (context) => {
      let least = Infinity;
      let most = -Infinity;
      context.frames.forEach((frame, index) => {
        const bar = barCentre(context, index).z;
        for (const side of sides) {
          const ahead = anchorPoint(context.body, frame, `heel_${side}`).z - bar;
          least = Math.min(least, ahead);
          most = Math.max(most, ahead);
        }
      });
      return {
        pass: least >= lo && most <= hi,
        measured: `back of the heels ${(least * 100).toFixed(1)} to ${(most * 100).toFixed(1)} cm in front of the bar`,
      };
    },
  };
}

/**
 * A hand on the Smith bar. The bar turns freely in its carriage's hooks the way a free bar rolls in the hands, so
 * the palm faces whichever way the hold needs, not the machine's default of down onto the bar.
 */
export function barGrasp(machine: ReturnType<typeof smithCarriage>, side: Side, grip: HandGrip = "bar"): Grasp {
  return { ...machine.grasp(side, "bar", grip), orient: false };
}

/** The middle of both feet: the heels and second toes averaged. */
export function midfoot(body: Body, frame: Frame, out = new Vector3()) {
  out.set(0, 0, 0);
  for (const name of ["heel_L", "heel_R", "secondToe_L", "secondToe_R"]) out.add(anchorPoint(body, frame, name));
  return out.multiplyScalar(0.25);
}

/** Hip's miss of the shoulder-to-midfoot line, and how far the shoulders sit behind the hips (cm). */
export function stack(body: Body, frame: Frame): { hipCm: number; behindCm: number } {
  const shoulder = new Vector3().addVectors(frame.pos[body.index.shoulder_L], frame.pos[body.index.shoulder_R]).multiplyScalar(0.5);
  const hip = new Vector3().addVectors(frame.pos[body.index.hip_L], frame.pos[body.index.hip_R]).multiplyScalar(0.5);
  const mid = midfoot(body, frame);
  const t = (hip.y - shoulder.y) / (mid.y - shoulder.y);
  const lineZ = shoulder.z + t * (mid.z - shoulder.z);
  return { hipCm: Math.abs(hip.z - lineZ) * 100, behindCm: (hip.z - shoulder.z) * 100 };
}

export function stackedTop(cue: string): FormCheck {
  return {
    id: "stacked-top",
    label: "Stands stacked at the top",
    cue,
    evaluate: ({ body, frames, top }) => {
      const { hipCm, behindCm } = stack(body, frames[top]);
      return {
        pass: hipCm <= 5 && behindCm <= 1,
        measured: `hip is ${hipCm.toFixed(1)} cm off the shoulder-to-midfoot line, shoulders ${behindCm.toFixed(1)} cm behind the hips`,
      };
    },
  };
}

/** Shin lean, knee joint ahead of the ankle joint, in metres. */
export function shinLean(body: Body, frame: Frame, side: Side): number {
  return frame.pos[body.index[`knee_${side}`]].z - frame.pos[body.index[`ankle_${side}`]].z;
}

export function shinsVertical(cue: string): FormCheck {
  return {
    id: "shins-vertical",
    label: "Shins stay vertical",
    cue,
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) => Math.max(...SIDES.map((side) => Math.abs(shinLean(context.body, frame, side)))) * 100,
        5,
        " cm of shin lean",
      ),
  };
}

/** Knees bent between `lo` and `hi` degrees on every frame: never locked straight, never squatting. */
export function softKnees(cue: string, lo = 8, hi = 32): FormCheck {
  return {
    id: "soft-knees",
    label: "Knees stay softly bent",
    cue,
    evaluate: (context) => {
      let worst = 0;
      for (const angles of context.angles)
        for (const side of SIDES) {
          const bend = (angles[`knee_${side}.flex`] * 180) / Math.PI;
          worst = Math.max(worst, lo - bend, bend - hi);
        }
      return {
        pass: worst <= 0,
        measured: worst <= 0 ? "both knees stay mildly bent" : `knee bend misses the mild range by ${worst.toFixed(1)}°`,
      };
    },
  };
}

export function hipHinge(cue: string): FormCheck {
  return {
    id: "hip-hinge",
    label: "The hips do the moving",
    cue,
    evaluate: ({ angles }) => {
      const span = (key: string) => {
        let lo = Infinity;
        let hi = -Infinity;
        for (const a of angles) {
          lo = Math.min(lo, a[key]);
          hi = Math.max(hi, a[key]);
        }
        return ((hi - lo) * 180) / Math.PI;
      };
      const hip = Math.min(span("hip_L.flex"), span("hip_R.flex"));
      const knee = Math.max(span("knee_L.flex"), span("knee_R.flex"));
      return { pass: hip >= 45 && hip > knee * 2, measured: `hips move ${hip.toFixed(0)}°, knees move ${knee.toFixed(0)}°` };
    },
  };
}

/** Elbows held straight, within `max` degrees, on every frame. */
export function elbowsStraight(cue: string, max = 12): FormCheck {
  return {
    id: "elbows-straight",
    label: "Elbows stay straight",
    cue,
    evaluate: (context) =>
      everyFrame(
        context,
        (_, angles) => (Math.max(angles["elbow_L.flex"], angles["elbow_R.flex"]) * 180) / Math.PI,
        max,
        "° of elbow bend",
      ),
  };
}

/** How far the trunk leans forward of vertical, hips to traps, in degrees; negative leans back. */
export function trunkLean(body: Body, frame: Frame): number {
  const hip = new Vector3().addVectors(frame.pos[body.index.hip_L], frame.pos[body.index.hip_R]).multiplyScalar(0.5);
  const traps = anchorPoint(body, frame, "traps");
  return (Math.atan2(traps.z - hip.z, traps.y - hip.y) * 180) / Math.PI;
}

/** Where along the bar a hand sits `x` metres to the lifter's left, whichever way round the machine stands. */
export function alongBar(machine: ReturnType<typeof smithCarriage>, x: number): number {
  return x * Math.sign(machine.handles!.bar.axis[0]);
}

const ARM_DOFS = [
  "clavicle_?.prot",
  "clavicle_?.elev",
  "shoulder_?.elev",
  "shoulder_?.plane",
  "shoulder_?.twist",
  "elbow_?.flex",
  "forearm_?.pron",
  "wrist_?.flex",
  "wrist_?.dev",
];

/** Both arms hold the bar the same way, for a stance that isn't mirrored as a whole. */
export function armsMirrored(weight: number): Goal {
  return ({ angles, push }) => {
    for (const dof of ARM_DOFS) push(weight * (angles[dof.replace("?", "L")] - angles[dof.replace("?", "R")]));
  };
}

/** The trunk segment's angle forward of vertical, hip joints to shoulder joints, in degrees, as hinge studies report it. */
export function torsoAngle(body: Body, frame: Frame): number {
  const hip = new Vector3().addVectors(frame.pos[body.index.hip_L], frame.pos[body.index.hip_R]).multiplyScalar(0.5);
  const shoulder = new Vector3().addVectors(frame.pos[body.index.shoulder_L], frame.pos[body.index.shoulder_R]).multiplyScalar(0.5);
  return (Math.atan2(shoulder.z - hip.z, shoulder.y - hip.y) * 180) / Math.PI;
}

/** The hips flexed and the trunk leaned as far as the hamstrings let a hinge go. */
export function hipsToEndRange(cue: string): FormCheck {
  return {
    id: "to-end-range",
    label: "Hinges to the hamstrings' end range",
    cue,
    evaluate: ({ body, frames, angles, bottom }) => {
      const hip = Math.min(deg(angles[bottom]["hip_L.flex"]), deg(angles[bottom]["hip_R.flex"]));
      const lean = torsoAngle(body, frames[bottom]);
      return { pass: hip >= 85 && lean >= 65, measured: `hips flex ${hip.toFixed(0)}°, torso ${lean.toFixed(0)}° forward of vertical at the bottom` };
    },
  };
}
