import { Vector3 } from "three";
import { anchorPoint, type Body, type Frame } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { deg } from "../math";
import { lockAngle, within } from "../solver";
import { torsoTilt } from "./_standing-cable";

/** Cable shoulder rotation with the arm at the side, turning out or in: the right arm works. */

/** The working (right) upper arm's angles from hanging straight down, against the chest: forward of it, and out to the side. */
export function upperArm(body: Body, frame: Frame) {
  const d = new Vector3()
    .subVectors(frame.pos[body.index.elbow_R], frame.pos[body.index.shoulder_R])
    .applyQuaternion(frame.rot[body.index.thoracic].clone().invert());
  return { forward: deg(Math.atan2(d.z, -d.y)), out: deg(Math.atan2(-d.x, -d.y)) };
}

const forearm = new Vector3();
/** How far the working forearm points above level, in degrees. */
export function forearmPitch(body: Body, frame: Frame) {
  forearm.subVectors(frame.pos[body.index.wrist_R], frame.pos[body.index.elbow_R]);
  return deg(Math.asin(forearm.y / forearm.length()));
}

/** The forearm's heading round the elbow seen from above, in radians: 0 points across the body, π/2 straight ahead. */
export function forearmHeading(body: Body, frame: Frame) {
  forearm.subVectors(frame.pos[body.index.wrist_R], frame.pos[body.index.elbow_R]);
  return Math.atan2(forearm.z, forearm.x);
}

const ahead = new Vector3();
/** Which way the hips face, in radians about the vertical. */
export function pelvisYaw(body: Body, frame: Frame) {
  ahead.set(0, 0, 1).applyQuaternion(frame.rot[body.index.pelvis]);
  return Math.atan2(ahead.x, ahead.z);
}

const palm = new Vector3();
/** How far the working palm turns from facing straight backward, in degrees. */
export function palmOffBack(body: Body, frame: Frame) {
  palm.set(1, 0, 0).applyQuaternion(frame.rot[body.index.wrist_R]);
  return deg(Math.acos(Math.max(-1, Math.min(1, -palm.z))));
}

/** How far in front of the abdomen the middle of the working forearm sits, in metres. */
export function forearmToAbdomen(body: Body, frame: Frame) {
  return anchorPoint(body, frame, "forearmMid_R").z - anchorPoint(body, frame, "belly").z;
}

/** The working arm's place at the side, its elbow's bend and its wrist. */
export const armAtSideChecks: FormCheck[] = [
  {
    id: "upper-arm-still",
    label: "Upper arm stays at the side, slightly forward",
    cue: "On the side holding the handle, position your upper arm by your side and slightly forward while bending your elbow to approximately 90 degrees and keeping your wrist in a fairly straight position. Maintain this position throughout your set.",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) => {
          const { forward, out } = upperArm(context.body, frame);
          return Math.max(0, 2 - forward, forward - 30, out - 15);
        },
        0,
        "° outside a slightly forward upper arm at the side",
      ),
  },
  {
    id: "elbow-90",
    label: "Elbow stays near 90°",
    cue: "Bending your elbow to approximately 90 degrees and keeping your wrist in a fairly straight position. Maintain this position throughout your set.",
    evaluate: (context) =>
      everyFrame(context, (_, a) => Math.abs(deg(a["elbow_R.flex"]) - 90), 15, "° from a right-angled elbow"),
  },
  {
    id: "wrist-straight",
    label: "Wrist stays fairly straight",
    cue: "Keeping your wrist in a fairly straight position. Maintain this position throughout your set.",
    evaluate: (context) =>
      everyFrame(
        context,
        (_, a) => Math.max(Math.abs(deg(a["wrist_R.flex"])), Math.abs(deg(a["wrist_R.dev"]))),
        20,
        "° of wrist bend",
      ),
  },
];

/** The rest of the body holds still while the forearm sweeps round the elbow. */
export const pivotChecks: FormCheck[] = [
  {
    id: "upright",
    label: "Stands upright and still",
    cue: "All of this movement should occur from shoulder rotation, and your upper arm should not raise away from your torso.",
    evaluate: (context) => everyFrame(context, (frame) => torsoTilt(context.body, frame), 8, "° of torso tilt"),
  },
  {
    id: "clock-hand",
    label: "The forearm sweeps level, like a clock's hand",
    cue: "When thinking about this technique, it can be helpful to view your forearm as a clock's hand, while your elbow is the center about which rotation occurs without any side-to-side motion.",
    evaluate: (context) => everyFrame(context, (frame) => Math.abs(forearmPitch(context.body, frame)), 15, "° of forearm tilt from level"),
  },
  {
    id: "elbow-pivot",
    label: "The elbow stays put as the pivot",
    cue: "It can be helpful to view your forearm as a clock's hand, while your elbow is the center about which rotation occurs without any side-to-side motion.",
    evaluate: (context) => {
      const start = context.frames[context.top].pos[context.body.index.elbow_R];
      return everyFrame(context, (frame) => frame.pos[context.body.index.elbow_R].distanceTo(start) * 100, 4, " cm of elbow travel");
    },
  },
];

/** Spine, hips and neck held as they stand, and the forearm level. */
export const stillGoals = (body: Body) => [
  lockAngle(body, "lumbar.flex", -2, 22),
  lockAngle(body, "thoracic.flex", -2, 20),
  lockAngle(body, "lumbar.twist", 0, 60),
  lockAngle(body, "thoracic.twist", 0, 60),
  within(({ frame }) => pelvisYaw(body, frame), -0.05, 0.05, 200),
  lockAngle(body, "neck.flex", 0, 8),
  lockAngle(body, "neck.bend", 0, 20),
  lockAngle(body, "neck.twist", 0, 10),
  lockAngle(body, "lumbar.bend", 0, 40),
  lockAngle(body, "thoracic.bend", 0, 40),
  within(({ frame }) => forearmPitch(body, frame) / 57, -8 / 57, 8 / 57, 300),
];
