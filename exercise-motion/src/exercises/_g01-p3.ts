import { Vector3 } from "three";
import { anchorPoint, clavicleRhythm, SIDES, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { deg } from "../math";
import { within, type Goal } from "../solver";

const mid = (body: Body, frame: Frame, joint: string) =>
  frame.pos[body.index[`${joint}_L`]].clone().add(frame.pos[body.index[`${joint}_R`]]).multiplyScalar(0.5);

/** How far a point sits off the line through two others, in metres. */
export function offLine(point: Vector3, a: Vector3, b: Vector3) {
  const along = b.clone().sub(a);
  const len = along.length();
  return point.clone().sub(a).cross(along).length() / len;
}

/** The hips' distance off the line from the shoulders to `end` (`ankle` for a straight body, `knee` for one on the knees). */
export const hipOffLine = (body: Body, frame: Frame, end: "ankle" | "knee" = "ankle") =>
  offLine(mid(body, frame, "hip"), mid(body, frame, "shoulder"), mid(body, frame, end));

export function straightLineCheck(cue: string, end: "ankle" | "knee" = "ankle", limitCm = 4): FormCheck {
  return {
    id: "straight-line",
    label: "Body stays in a straight line",
    cue,
    evaluate: (context) =>
      everyFrame(context, (frame) => hipOffLine(context.body, frame, end) * 100, limitCm, ` cm of the hips off the shoulder–${end} line`),
  };
}

/** Both sides of an angle at the start or the peak, each within `lo..hi` degrees. */
export function bothWithinAt(
  id: string,
  label: string,
  cue: string,
  joint: string,
  at: "start" | "peak",
  lo: number,
  hi: number,
): FormCheck {
  return {
    id,
    label,
    cue,
    evaluate: ({ angles, top, bottom }) => {
      const a = angles[at === "start" ? top : bottom];
      const values = SIDES.map((side) => deg(a[`${joint.replace(".", `_${side}.`)}`]));
      return {
        pass: values.every((v) => v >= lo && v <= hi),
        measured: `${joint} ${values.map((v) => v.toFixed(0)).join("° and ")}° at the ${at} (target ${lo}° to ${hi}°)`,
      };
    },
  };
}

/** An angle on the named sides stays at or under `limit` degrees every frame. */
export function angleEveryFrame(id: string, label: string, cue: string, joint: string, limit: number, sides: Side[] = SIDES): FormCheck {
  return {
    id,
    label,
    cue,
    evaluate: (context) => {
      const results = sides.map((side) => everyFrame(context, (_, a) => deg(a[joint.replace(".", `_${side}.`)]), limit, `° ${joint} ${side}`));
      return { pass: results.every((r) => r.pass), measured: results.map((r) => r.measured).join("; ") };
    },
  };
}

/** An anchor stays within `limitCm` of the floor every frame. */
export function onFloorCheck(id: string, label: string, cue: string, anchors: string[], limitCm = 1.5): FormCheck {
  return {
    id,
    label,
    cue,
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) => Math.max(...anchors.map((anchor) => Math.abs(anchorPoint(context.body, frame, anchor).y))) * 100,
        limitCm,
        " cm off the floor",
      ),
  };
}


/**
 * The collarbone rising with its arm by scapulohumeral rhythm, which is what the drift and shrug rules measure it
 * against: held at one angle instead, an arm that lifts overhead reads as a collarbone that drops.
 */
export const girdleRhythm = (body: Body, side: Side, weight = 300): Goal =>
  within(({ angles }) => deg(angles[`clavicle_${side}.elev`]) - clavicleRhythm(deg(angles[`shoulder_${side}.elev`])), -3, 3, weight / 60);
