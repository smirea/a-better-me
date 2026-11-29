import { Vector3 } from "three";
import { anchorPoint, sideSign, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { CheckContext, FormCheck, Tempo } from "../exercise";
import { deg } from "../math";

const fwd = new Vector3();
const spine = new Vector3();
const lateral = new Vector3();
const arm = new Vector3();

function thoraxAxes(body: Body, frame: Frame) {
  const rot = frame.rot[body.index.thoracic];
  fwd.set(0, 0, 1).applyQuaternion(rot);
  spine.set(0, 1, 0).applyQuaternion(rot);
  lateral.set(1, 0, 0).applyQuaternion(rot);
}

/** How far an elbow sits behind its shoulder toward the back, in metres: positive is past the torso. */
export function elbowBehind(body: Body, frame: Frame, side: Side) {
  thoraxAxes(body, frame);
  arm.subVectors(frame.pos[body.index[`elbow_${side}`]], frame.pos[body.index[`shoulder_${side}`]]);
  return -arm.dot(fwd);
}

/**
 * How far an upper arm flares out from the side of the torso, in degrees, seen from behind: 0 tucked along the ribs,
 * 90 straight out to the side in a T.
 */
export function flareDeg(body: Body, frame: Frame, side: Side) {
  thoraxAxes(body, frame);
  arm.subVectors(frame.pos[body.index[`elbow_${side}`]], frame.pos[body.index[`shoulder_${side}`]]);
  arm.addScaledVector(fwd, -arm.dot(fwd));
  return deg(Math.atan2(sideSign(side) * arm.dot(lateral), -arm.dot(spine)));
}

/** How far a forearm leans off vertical, in degrees. */
export function forearmTilt(body: Body, frame: Frame, side: Side) {
  arm.subVectors(frame.pos[body.index[`elbow_${side}`]], frame.pos[body.index[`wrist_${side}`]]).normalize();
  return deg(Math.acos(Math.min(1, Math.abs(arm.y))));
}

/** How far a body anchor sits off a flat pad, in centimetres: positive is clear of it. */
export function offPad(body: Body, frame: Frame, anchor: string, origin: Vector3, normal: Vector3) {
  return anchorPoint(body, frame, anchor).sub(origin).dot(normal) * 100;
}

const prot = (context: CheckContext, index: number, pick: (...v: number[]) => number) =>
  pick(deg(context.angles[index]["clavicle_L.prot"]), deg(context.angles[index]["clavicle_R.prot"]));

/** Shoulder blades drawn together at the top of a two-handed row, from where the weight let them part. */
export function bladesTogether(cue: string): FormCheck {
  return {
    id: "blades-together",
    label: "Shoulder blades squeeze together",
    cue,
    evaluate: (context) => {
      const drawn = prot(context, context.top, Math.min) - prot(context, context.bottom, Math.max);
      return { pass: drawn >= 12, measured: `shoulder blades draw back ${drawn.toFixed(0)}°` };
    },
  };
}

/** The weight pulls the shoulder blades apart at the bottom of a two-handed row. */
export function bladesApart(cue: string): FormCheck {
  return {
    id: "blades-apart",
    label: "Weight pulls the shoulder blades apart",
    cue,
    evaluate: (context) => {
      const apart = prot(context, context.top, Math.min);
      return { pass: apart >= 5, measured: `shoulder blades protracted ${apart.toFixed(0)}° at the bottom` };
    },
  };
}

/** Elbows straight at the bottom of a two-handed row. */
export function armsStraight(cue: string): FormCheck {
  return {
    id: "arms-straight",
    label: "Elbows straight at the bottom",
    cue,
    evaluate: ({ angles, top }) => {
      const elbow = Math.max(deg(angles[top]["elbow_L.flex"]), deg(angles[top]["elbow_R.flex"]));
      return { pass: elbow <= 15, measured: `elbows bent ${elbow.toFixed(0)}° at the bottom` };
    },
  };
}

/** Elbows level with the torso or a little behind it at the top of a two-handed row. */
export function elbowsReachTorso(cue: string): FormCheck {
  return {
    id: "elbows-level",
    label: "Elbows reach the torso",
    cue,
    evaluate: ({ body, frames, bottom }) => {
      const behind = Math.min(elbowBehind(body, frames[bottom], "L"), elbowBehind(body, frames[bottom], "R")) * 100;
      return { pass: behind >= -2, measured: `elbows finish ${behind.toFixed(1)} cm behind the shoulders` };
    },
  };
}

/** The chest stays on its pad through the whole rep. */
export function chestOnPad(cue: string, origin: Vector3, normal: Vector3): FormCheck {
  return {
    id: "chest-on-pad",
    label: "Chest stays on the pad",
    cue,
    evaluate: (context) => everyFrame(context, (frame) => offPad(context.body, frame, "chestFront", origin, normal), 1.5, " cm off the pad"),
  };
}

/**
 * A pull's tempo: the rep starts at full reach, so the "lower" phase is the pull and "raise" the return. About
 * one and a half seconds up and two back, with a short squeeze at the contraction (ACSM 2009; Schoenfeld et al. 2015 find
 * 0.5 to 8 s reps grow muscle alike, so the controlled return is for the catalog's "don't let it yank you", not for
 * growth).
 */
export const PULL_TEMPO: Tempo = { lower: 1.5, bottom: 0.5, raise: 2.2, top: 0.4 };
export const PULL_PHASES: [string, string, string, string] = ["Pull", "Squeeze", "Return", "Stretch"];

/** The return is controlled: at least 1.5 s, and no quicker than the pull. */
export function controlledReturn(cue: string): FormCheck {
  return {
    id: "controlled-return",
    label: "Controlled return",
    cue,
    evaluate: ({ sequence }) => {
      const seconds = (name: string) => {
        const phase = sequence.phases.find((p) => p.name === name)!;
        return (phase.to - phase.from + 1) / sequence.fps;
      };
      const pull = seconds("lower");
      const back = seconds("raise");
      return { pass: back >= 1.5 && back >= pull, measured: `pulls in ${pull.toFixed(1)} s, returns in ${back.toFixed(1)} s` };
    },
  };
}
