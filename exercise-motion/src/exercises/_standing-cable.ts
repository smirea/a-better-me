import { Vector3 } from "three";
import { anchorPoint, SIDES, type Body, type Frame, type Side, sideSign } from "../body";
import { everyFrame } from "../checks";
import type { CheckContext, FormCheck } from "../exercise";
import { deg } from "../math";
import type { Goal } from "../solver";
import { torsoLean } from "./_dumbbells";

/** Helpers shared by the standing cable arm exercises. */

const up = new Vector3();

const arm = new Vector3();
const chestUp = new Vector3();
const chestForward = new Vector3();

/**
 * Where an upper arm points against the torso, seen from the side, in degrees: 0 hangs along the torso, positive
 * reaches forward of it, 180 points straight up past the head.
 */
export function armFromTorso(body: Body, frame: Frame, side: Side): number {
  arm.subVectors(frame.pos[body.index[`elbow_${side}`]], frame.pos[body.index[`shoulder_${side}`]]);
  chestUp.set(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  chestForward.set(0, 0, 1).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(Math.atan2(arm.dot(chestForward), -arm.dot(chestUp)));
}

/** Where an upper arm points in the room, seen from the side: 0 hangs straight down, 90 reaches straight forward. */
export function armFromVertical(body: Body, frame: Frame, side: Side): number {
  arm.subVectors(frame.pos[body.index[`elbow_${side}`]], frame.pos[body.index[`shoulder_${side}`]]);
  return deg(Math.atan2(arm.z, -arm.y));
}

/** Distance between the two hands' grips, in metres. */
export function handSpan(body: Body, frame: Frame): number {
  return anchorPoint(body, frame, "grip_L").distanceTo(anchorPoint(body, frame, "grip_R"));
}

/** The largest and smallest value a quantity takes over the rep. */
export function spanOf(context: CheckContext, read: (frame: Frame, index: number) => number) {
  let lo = Infinity;
  let hi = -Infinity;
  context.frames.forEach((frame, i) => {
    const v = read(frame, i);
    lo = Math.min(lo, v);
    hi = Math.max(hi, v);
  });
  return { lo, hi, range: hi - lo };
}

/** A torso lean the cue allows, held through the set: inside `[lo, hi]` degrees forward and moving at most `drift`. */
export function checkLeanHeld(cue: string, lo: number, hi: number, drift = 6): FormCheck {
  return {
    id: "lean-held",
    label: "Torso lean held",
    cue,
    evaluate: (context) => {
      const { lo: least, hi: most, range } = spanOf(context, (frame) => torsoLean(context.body, frame));
      return {
        pass: least >= lo && most <= hi && range <= drift,
        measured: `torso leans ${least.toFixed(0)}° to ${most.toFixed(0)}° forward`,
      };
    },
  };
}

/** Feet stay flat on the floor through the rep. */
export function checkSolesFlat(cue: string, sides: Side[] = SIDES): FormCheck {
  return {
    id: "soles-flat",
    label: "Feet stay flat",
    cue,
    evaluate: (context) =>
      everyFrame(context, (frame) => {
        let worst = 0;
        for (const side of sides) {
          for (const part of ["heel", "ballIn", "ballOut", "toe"]) {
            worst = Math.max(worst, Math.abs(anchorPoint(context.body, frame, `${part}_${side}`).y));
          }
        }
        return worst * 1000;
      }, 12, " mm off the floor"),
  };
}

/** How far the pelvis tips forward of upright, in degrees, seen from the side. */
export function pelvisTilt(body: Body, frame: Frame): number {
  up.set(0, 1, 0).applyQuaternion(frame.rot[body.index.pelvis]);
  return deg(Math.atan2(up.z, up.y));
}

const thigh = new Vector3();
const shank = new Vector3();

/** How far both knees bend on average, in degrees, from where the joints are: 0 is straight. */
export function kneeBend(body: Body, frame: Frame): number {
  let sum = 0;
  for (const side of SIDES) {
    thigh.subVectors(frame.pos[body.index[`knee_${side}`]], frame.pos[body.index[`hip_${side}`]]);
    shank.subVectors(frame.pos[body.index[`ankle_${side}`]], frame.pos[body.index[`knee_${side}`]]);
    sum += deg(thigh.angleTo(shank));
  }
  return sum / 2;
}

const LEG_ANGLES = ["hip.flex", "hip.abd", "hip.rot", "knee.flex", "ankle.dorsi", "ankle.inv"];

/** Both legs stand alike, for a one-arm exercise where the lifter's stance is still symmetric. */
export function legsAlike(weight: number): Goal {
  return ({ angles: a, push }) => {
    for (const key of LEG_ANGLES) {
      const [joint, motion] = key.split(".");
      push(weight * (a[`${joint}_L.${motion}`] - a[`${joint}_R.${motion}`]));
    }
  };
}

const shin = new Vector3();

/**
 * How far both shins lean forward of vertical on average, in degrees. Held steady with the trunk and knees, it keeps
 * the whole body from rocking on its ankles toward the stack to change the cable's angle, which least effort
 * otherwise does and a lifter doesn't.
 */
export function shinLean(body: Body, frame: Frame): number {
  let sum = 0;
  for (const side of SIDES) {
    shin.subVectors(frame.pos[body.index[`knee_${side}`]], frame.pos[body.index[`ankle_${side}`]]);
    sum += deg(Math.atan2(shin.z, shin.y));
  }
  return sum / 2;
}

const ARM_ANGLES = ["clavicle.elev", "clavicle.prot", "shoulder.elev", "shoulder.plane", "shoulder.twist", "elbow.flex", "forearm.pron", "wrist.flex", "wrist.dev"];

/** Both arms move alike, for a two-armed lift on a stance that isn't symmetric. */
export function armsAlike(weight: number): Goal {
  return ({ angles: a, push }) => {
    for (const key of ARM_ANGLES) {
      const [joint, motion] = key.split(".");
      push(weight * (a[`${joint}_L.${motion}`] - a[`${joint}_R.${motion}`]));
    }
  };
}

const torsoUp = new Vector3();
/** How far the torso tips from upright, any way, in degrees. */
export function torsoTilt(body: Body, frame: Frame) {
  torsoUp.set(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(Math.acos(Math.min(1, torsoUp.y)));
}

/** How far an upper arm points behind (negative) or in front of the chest's side line, in degrees, seen from above. */
export function armForward(body: Body, frame: Frame, side: Side) {
  arm
    .subVectors(frame.pos[body.index[`elbow_${side}`]], frame.pos[body.index[`shoulder_${side}`]])
    .applyQuaternion(frame.rot[body.index.thoracic].clone().invert());
  return deg(Math.atan2(arm.z, sideSign(side) * arm.x));
}

/** How far an upper arm is raised from hanging, in degrees. */
export function armRaise(body: Body, frame: Frame, side: Side) {
  arm.subVectors(frame.pos[body.index[`elbow_${side}`]], frame.pos[body.index[`shoulder_${side}`]]).normalize();
  return deg(Math.acos(Math.max(-1, Math.min(1, -arm.y))));
}

const palm = new Vector3();
/** How far a palm faces forward, as the cosine of its angle from straight ahead. */
export function palmForward(body: Body, frame: Frame, side: Side) {
  return palm.set(-sideSign(side), 0, 0).applyQuaternion(frame.rot[body.index[`wrist_${side}`]]).z;
}

const thumb = new Vector3();
/** How far a thumb points up, as the cosine of its angle from vertical. */
export function thumbUp(body: Body, frame: Frame, side: Side) {
  return thumb.set(0, 0, 1).applyQuaternion(frame.rot[body.index[`wrist_${side}`]]).y;
}

const hand = new Vector3();
/** Where a hand sits from the middle of the chest, in the chest's frame. */
export function handFromChest(body: Body, frame: Frame, side: Side) {
  return hand
    .subVectors(anchorPoint(body, frame, `grip_${side}`), frame.pos[body.index.thoracic])
    .applyQuaternion(frame.rot[body.index.thoracic].clone().invert());
}
