import { Vector3 } from "three";
import { anchorPoint, SIDES, sideSign, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import { palmContact, type FormCheck, type RequiredContact } from "../exercise";
import { deg } from "../math";
import { braceHandOnSurface, keepAbove, type Goal } from "../solver";

/**
 * Inverted presses (dossier g02, "Inverted presses"): the hands flat on the floor and the body above them, head down,
 * lowered until the head nearly touches the floor and pressed back up, as in a pike push-up on the balls of the feet.
 */

/** Palms flat on the floor at ±`x`, `z`, fingers along `ahead` turned a little out. */
export function palmsOnFloor(body: Body, x: number, z: number, ahead: 1 | -1, outDeg = 8): Goal[] {
  const out = (outDeg * Math.PI) / 180;
  return [
    ...SIDES.flatMap((side) => [
      ...braceHandOnSurface(body, side, 0, new Vector3(sideSign(side) * x, 0, z), new Vector3(ahead * sideSign(side) * Math.sin(out), 0, ahead * Math.cos(out)), 160, -0.007),
      keepAbove(body, `palmHeel_${side}`, 0.005, 80),
      keepAbove(body, `fingertips_${side}`, 0.005, 80),
    ]),
    ({ frame, push }) => {
      for (const side of SIDES) {
        const elbow = frame.pos[body.index[`elbow_${side}`]];
        const wrist = frame.pos[body.index[`wrist_${side}`]];
        const low = Math.min(elbow.y - 0.046, wrist.y - 0.04);
        push(50 * Math.min(0, low - 0.004));
      }
    },
  ];
}

export const palmsRequired: RequiredContact[] = SIDES.map((side) => ({ label: `${side === "L" ? "Left" : "Right"} palm`, anchor: `palm_${side}`, surfaceY: 0 }));
export const palmsContacts = SIDES.map((side) => palmContact(side));

/**
 * How far an elbow points out to the side rather than to the front of the chest, across the trunk: 0° is straight
 * ahead of the chest (tucked), 90° straight out to the side.
 */
export function overheadFlareDeg(body: Body, frame: Frame, side: Side): number {
  const thorax = frame.rot[body.index.thoracic];
  const arm = frame.pos[body.index[`elbow_${side}`]].clone().sub(frame.pos[body.index[`shoulder_${side}`]]);
  const across = new Vector3(1, 0, 0).applyQuaternion(thorax);
  const front = new Vector3(0, 0, 1).applyQuaternion(thorax);
  return deg(Math.atan2(Math.abs(arm.dot(across)), arm.dot(front)));
}

export const elbowsLocked: FormCheck = {
  id: "elbows-straight",
  label: "Elbows finish straight",
  cue: "Reverse the movement by pressing into the ground to lift your head, torso, and hips up in unison until you have fully straightened your elbows.",
  evaluate: ({ angles, top }) => {
    const left = deg(angles[top]["elbow_L.flex"]);
    const right = deg(angles[top]["elbow_R.flex"]);
    return { pass: Math.max(left, right) <= 10, measured: `elbows ${left.toFixed(0)}° and ${right.toFixed(0)}° bent at the top` };
  },
};

export const headTaps = (cue: string): FormCheck => ({
  id: "head-taps",
  label: "Head reaches the floor",
  cue,
  evaluate: ({ body, frames, bottom }) => {
    const gap = anchorPoint(body, frames[bottom], "headTop").y;
    return { pass: gap >= -0.005 && gap <= 0.04, measured: `top of the head ${(gap * 100).toFixed(1)} cm above the floor at the bottom` };
  },
});

export const mildFlare = (cue: string, lo = 20, hi = 60): FormCheck => ({
  id: "elbow-flare",
  label: "Elbows flare mildly",
  cue,
  evaluate: ({ body, frames, bottom }) => {
    const left = overheadFlareDeg(body, frames[bottom], "L");
    const right = overheadFlareDeg(body, frames[bottom], "R");
    const ok = (v: number) => v >= lo && v <= hi;
    return { pass: ok(left) && ok(right), measured: `elbows ${left.toFixed(0)}° and ${right.toFixed(0)}° out from the front of the chest at the bottom` };
  },
});

export const neckNeutral = (cue: string): FormCheck => ({
  id: "neck-neutral",
  label: "Neck stays neutral",
  cue,
  evaluate: (context) => everyFrame(context, (_, a) => Math.abs(deg(a["neck.flex"])), 15, "° of neck bend"),
});
