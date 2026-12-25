import { Vector3 } from "three";
import { anchorPoint, SIDES, worldPoint, type Body, type Frame, type Side, sideSign } from "../body";
import { everyFrame } from "../checks";
import type { CheckContext, FormCheck, RequiredContact } from "../exercise";
import { deg } from "../math";
import type { Goal } from "../solver";

/** Shared by the dumbbell presses, curls and raises: each foot's four sole points on the floor. */
export const SOLE_POINTS = ["heel", "ballIn", "ballOut", "toe"] as const;

export const sideName = (side: Side) => (side === "L" ? "Left" : "Right");

export function solesOnFloor(): RequiredContact[] {
  return SIDES.flatMap((side) =>
    SOLE_POINTS.map((part) => ({ label: `${sideName(side)} ${part}`, anchor: `${part}_${side}`, surfaceY: 0 })),
  );
}

/** The highest any sole point rises off the floor, in millimetres. */
export function soleLift(body: Body, frame: Frame): number {
  let worst = 0;
  for (const side of SIDES)
    for (const part of SOLE_POINTS) worst = Math.max(worst, Math.abs(anchorPoint(body, frame, `${part}_${side}`).y));
  return worst * 1000;
}

export function feetFlatCheck(cue: string): FormCheck {
  return {
    id: "feet-flat",
    label: "Feet stay flat",
    cue,
    evaluate: (context) => everyFrame(context, (frame) => soleLift(context.body, frame), 12, " mm off the floor"),
  };
}

const up = new Vector3();
/** How far the upper torso leans forward of vertical, in degrees, seen from the side; negative leans back. */
export function torsoLean(body: Body, frame: Frame): number {
  up.set(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(Math.atan2(up.z, up.y));
}

/** How far the upper arm points forward of hanging straight down, in degrees, seen from the side. */
export function upperArmForward(body: Body, frame: Frame, side: Side): number {
  const shoulder = frame.pos[body.index[`shoulder_${side}`]];
  const elbow = frame.pos[body.index[`elbow_${side}`]];
  return deg(Math.atan2(elbow.z - shoulder.z, shoulder.y - elbow.y));
}

/** How far the upper arm swings out to the side of hanging straight down, in degrees, seen from the front. */
export function upperArmOut(body: Body, frame: Frame, side: Side): number {
  const shoulder = frame.pos[body.index[`shoulder_${side}`]];
  const elbow = frame.pos[body.index[`elbow_${side}`]];
  const s = side === "L" ? 1 : -1;
  return deg(Math.atan2(s * (elbow.x - shoulder.x), shoulder.y - elbow.y));
}

/** Holds a per-side reading inside a range on both sides, as a goal; `weight` is per unit of the reading. */
export function bothWithin(read: (frame: Frame, side: Side) => number, lo: number, hi: number, weight: number): Goal {
  return ({ frame, push }) => {
    for (const side of SIDES) {
      const value = read(frame, side);
      push(weight * (Math.max(0, lo - value) + Math.max(0, value - hi)));
    }
  };
}

/** The span a per-side reading covers over the rep, worst side. */
export function spanOver(context: CheckContext, read: (frame: Frame, side: Side) => number): number {
  let worst = 0;
  for (const side of SIDES) {
    let lo = Infinity;
    let hi = -Infinity;
    for (const frame of context.frames) {
      const v = read(frame, side);
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
    }
    worst = Math.max(worst, hi - lo);
  }
  return worst;
}

/** The worst a per-side reading gets on either side over every frame. */
export function worstOver(context: CheckContext, read: (frame: Frame, side: Side) => number, pick: "max" | "min"): number {
  let worst = pick === "max" ? -Infinity : Infinity;
  for (const frame of context.frames)
    for (const side of SIDES) worst = pick === "max" ? Math.max(worst, read(frame, side)) : Math.min(worst, read(frame, side));
  return worst;
}

const thumb = new Vector3();
/**
 * How far a held dumbbell's handle turns off the side-to-side line, in degrees: 0 runs straight across the body,
 * 90 runs front to back or up and down. The handle lies along the thumb, the wrist's Z axis.
 */
export function handleOffAcross(body: Body, frame: Frame, side: Side): number {
  thumb.set(0, 0, 1).applyQuaternion(frame.rot[body.index[`wrist_${side}`]]);
  return deg(Math.acos(Math.min(1, Math.abs(thumb.x))));
}

/** Centre of the handle to the far face of a head: a dumbbell's reach along its handle either way, in metres. */
export const DUMBBELL_REACH = 0.162;
/** A head's radius: how far a dumbbell reaches square to its handle. */
const HEAD_RADIUS = 0.081;

const handle = new Vector3();
/** How far a held dumbbell reaches toward the body's midline from the centre of its handle, in metres. */
function reachInward(body: Body, frame: Frame, side: Side): number {
  handle.set(0, 0, 1).applyQuaternion(frame.rot[body.index[`wrist_${side}`]]);
  const across = Math.min(1, Math.abs(handle.x));
  return across * DUMBBELL_REACH + Math.sqrt(1 - across * across) * HEAD_RADIUS;
}

/**
 * Keeps two hand-held dumbbells clear of the thighs while they hang beside them, and clear of each other in front
 * of the body, whichever way their handles run.
 */
export function dumbbellsClearOfBody(body: Body, weight: number): Goal {
  const grip = new Vector3();
  const other = new Vector3();
  const thigh = new Vector3();
  return ({ frame, push }) => {
    for (const side of SIDES) {
      const s = side === "L" ? 1 : -1;
      anchorPoint(body, frame, `grip_${side}`, grip);
      anchorPoint(body, frame, `thighOuter_${side}`, thigh);
      const hip = frame.pos[body.index[`hip_${side}`]];
      // Fades in as the hand drops past the hip, so the clearance can't switch on in one frame and pop the arm.
      const beside = Math.min(1, Math.max(0, (hip.y + 0.05 - grip.y) / 0.15));
      push(weight * beside * Math.min(0, s * (grip.x - thigh.x) - reachInward(body, frame, side) - 0.01));
    }
    anchorPoint(body, frame, "grip_L", grip);
    anchorPoint(body, frame, "grip_R", other);
    push(weight * Math.min(0, grip.x - other.x - reachInward(body, frame, "L") - reachInward(body, frame, "R") - 0.02));
  };
}

const hinge = new Vector3();
/**
 * Which way the elbow's hinge points, seen from above, in radians: how far the upper arm is turned about its own
 * length while it hangs. A curl or raise sets this once and keeps it.
 */
export function elbowHingeYaw(body: Body, frame: Frame, side: Side): number {
  hinge.set(1, 0, 0).applyQuaternion(frame.rot[body.index[`elbow_${side}`]]);
  return Math.atan2(-hinge.z, hinge.x);
}

/**
 * How far the elbow's hinge tips toward pointing forward, in degrees. Zero means the elbow bends the hand straight
 * forward, whether the arm hangs or is raised out to the side: the upper arm is in neutral rotation.
 */
export function elbowHingeForward(body: Body, frame: Frame, side: Side): number {
  hinge.set(1, 0, 0).applyQuaternion(frame.rot[body.index[`elbow_${side}`]]);
  return deg(Math.asin(Math.max(-1, Math.min(1, hinge.z))));
}

/**
 * Keeps each dumbbell's inner head at least `halfWidth` out from the midline while the hand is below `belowY`: the
 * spine and struts of a bench the dumbbells hang beside.
 */
export function clearOfMidline(body: Body, halfWidth: number, belowY: number, weight: number): Goal {
  const grip = new Vector3();
  return ({ frame, push }) => {
    for (const side of SIDES) {
      const s = side === "L" ? 1 : -1;
      anchorPoint(body, frame, `grip_${side}`, grip);
      const below = Math.min(1, Math.max(0, (belowY - grip.y) / 0.1));
      push(weight * below * Math.min(0, s * grip.x - reachInward(body, frame, side) - halfWidth));
    }
  };
}

/** How far the hand sits toward the midline from its elbow, in centimetres: a forearm curling across the body. */
export function handAcross(body: Body, frame: Frame, side: Side): number {
  const elbow = frame.pos[body.index[`elbow_${side}`]];
  const grip = anchorPoint(body, frame, `grip_${side}`);
  return (side === "L" ? elbow.x - grip.x : grip.x - elbow.x) * 100;
}

const upperArm = new Vector3();
const forearm = new Vector3();
/** The elbow's bend read off the frame, in degrees, for a rep's progress. */
export function elbowBend(body: Body, frame: Frame, side: Side): number {
  const shoulder = frame.pos[body.index[`shoulder_${side}`]];
  const elbow = frame.pos[body.index[`elbow_${side}`]];
  const wrist = frame.pos[body.index[`wrist_${side}`]];
  upperArm.subVectors(elbow, shoulder).normalize();
  forearm.subVectors(wrist, elbow).normalize();
  return deg(Math.acos(Math.max(-1, Math.min(1, upperArm.dot(forearm)))));
}

/** Centre of a head from the centre of the handle, along the handle, in metres. */
const HEAD_CENTRE = 0.113;
const segA = new Vector3();
const segB = new Vector3();
const headAt = new Vector3();
const toward = new Vector3();
const closest = new Vector3();

/**
 * Keeps both heads of each hand-held dumbbell out of the trunk and thighs, measured against the body's own capsules.
 * The solver's collision term is too soft to hold a dumbbell off the body against goals that place the hands.
 */
export function dumbbellsOffTrunk(body: Body, weight: number, parts = ["pelvis", "abdomen", "chest", "thigh_L", "thigh_R"]): Goal {
  const unknown = parts.filter((id) => body.colliderIndex[id] === undefined);
  if (unknown.length) throw new Error(`dumbbellsOffTrunk: unknown collider ${unknown.join(", ")}`);
  // A part is drawn by its capsule and those that stand in for it (the glutes for the pelvis, the belly for the abdomen).
  const capsules = body.colliders.filter((c) => parts.includes(c.id) || (c.contactAs !== undefined && parts.includes(c.contactAs)));
  const grip = new Vector3();
  return ({ frame, push }) => {
    for (const side of SIDES) {
      anchorPoint(body, frame, `grip_${side}`, grip);
      handle.set(0, 0, 1).applyQuaternion(frame.rot[body.index[`wrist_${side}`]]);
      for (const sign of [1, -1]) {
        headAt.copy(grip).addScaledVector(handle, sign * HEAD_CENTRE);
        for (const c of capsules) {
          worldPoint(frame, c.joint, c.a, segA);
          worldPoint(frame, c.joint, c.b, segB);
          toward.subVectors(segB, segA);
          const t = Math.max(0, Math.min(1, closest.subVectors(headAt, segA).dot(toward) / toward.lengthSq()));
          closest.copy(segA).addScaledVector(toward, t);
          // The capsules reach past the skin by their slack; the heads are kept off the skin.
          const radius = c.ra + (c.rb - c.ra) * t - c.slack;
          push(weight * Math.min(0, headAt.distanceTo(closest) - radius - HEAD_RADIUS - 0.005));
        }
      }
    }
  };
}

/** How far the hip bones tip off level, in degrees: the pelvis's side-to-side axis against the floor. */
export function pelvisTilt(body: Body, frame: Frame): number {
  const across = new Vector3(1, 0, 0).applyQuaternion(frame.rot[body.index.pelvis]);
  return deg(Math.asin(Math.min(1, Math.abs(across.y))));
}

/** How far an arm, shoulder to grip, hangs off plumb, in degrees. */
export function armOffPlumb(body: Body, frame: Frame, side: "L" | "R"): number {
  const arm = anchorPoint(body, frame, `grip_${side}`).sub(frame.pos[body.index[`shoulder_${side}`]]).normalize();
  return deg(Math.acos(Math.min(1, -arm.y)));
}

/** Each dumbbell hangs a hand's width outside its thigh. */
export function atSides(body: Body, weight: number): Goal {
  const grip = new Vector3();
  return ({ frame, push }) => {
    for (const side of SIDES) {
      anchorPoint(body, frame, `grip_${side}`, grip);
      push(weight * Math.min(0, sideSign(side) * (grip.x - frame.pos[body.index[`hip_${side}`]].x) - 0.2));
    }
  };
}
