import { Vector3 } from "three";
import { sideSign, worldPoint, type Body, type Frame, type Side } from "../body";
import { clamp, deg, type Vec3 } from "../math";
import { lockAngle, type Goal } from "../solver";

/**
 * Where a bar to the front finishes: the upper chest, a band on the front of the ribcage from just under the
 * collarbones down to the top of the breastbone's body, in the thorax's frame.
 */
const UPPER_CHEST = [new Vector3(0, 0.225, 0.135), new Vector3(0, 0.265, 0.12)];
const bandLow = new Vector3();
const bandHigh = new Vector3();
export function upperChest(body: Body, frame: Frame, height: number, out = new Vector3()) {
  worldPoint(frame, body.index.thoracic, UPPER_CHEST[0], bandLow);
  worldPoint(frame, body.index.thoracic, UPPER_CHEST[1], bandHigh);
  return out.lerpVectors(bandLow, bandHigh, clamp((height - bandLow.y) / (bandHigh.y - bandLow.y), 0, 1));
}

const up = new Vector3();
/** How far the torso leans back of vertical, in degrees: negative leans forward. */
export function torsoLean(body: Body, frame: Frame) {
  up.set(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(Math.atan2(-up.z, up.y));
}
/** How far the pelvis tips back of its seated upright, in degrees. */
export function pelvisTilt(body: Body, frame: Frame) {
  up.set(0, 1, 0).applyQuaternion(frame.rot[body.index.pelvis]);
  return deg(Math.atan2(-up.z, up.y));
}

/** How far an elbow finishes below its shoulder, in metres. */
export const elbowBelow = (body: Body, frame: Frame, side: Side) =>
  frame.pos[body.index[`shoulder_${side}`]].y - frame.pos[body.index[`elbow_${side}`]].y;
/** How far an elbow sits out from its shoulder, seen from above, in metres. */
export const elbowOut = (body: Body, frame: Frame, side: Side) =>
  sideSign(side) * (frame.pos[body.index[`elbow_${side}`]].x - frame.pos[body.index[`shoulder_${side}`]].x);
/** How far an elbow sits outside its wrist, seen from the front, in metres. */
export const elbowOutsideWrist = (body: Body, frame: Frame, side: Side) =>
  sideSign(side) * (frame.pos[body.index[`elbow_${side}`]].x - frame.pos[body.index[`wrist_${side}`]].x);

/** How far an elbow sits in front of the shoulders' plane, in metres; negative is behind the torso. */
export const elbowAhead = (body: Body, frame: Frame, side: Side) =>
  frame.pos[body.index[`elbow_${side}`]].z - frame.pos[body.index[`shoulder_${side}`]].z;

const forearm = new Vector3();
const cable = new Vector3();
/** How far a forearm points off the line from its wrist to the pulley, in degrees. */
export function forearmOffCable(body: Body, frame: Frame, side: Side, pulley: Vec3) {
  const wrist = frame.pos[body.index[`wrist_${side}`]];
  forearm.subVectors(wrist, frame.pos[body.index[`elbow_${side}`]]);
  cable.set(pulley[0], pulley[1], pulley[2]).sub(wrist);
  return deg(forearm.angleTo(cable));
}

/** The setup and return cues every pulldown on this station words the same way. */
export const SHARED_CUES = {
  armsUp: "Finish with your arms overhead and your elbows fully straightened.",
  scapulae: "Simultaneously pull your shoulder blades down away from your ears.",
  feet: "Adjust the thigh pad to a height that lets you position your thighs snugly against it while sitting with your feet flat on the floor.",
  lower: "There is no need to perform this step extremely slowly, but you should avoid letting the machine’s resistance yank your arms up in an uncontrolled fashion.",
};

export const LEANING = {
  "root.pitch": -11,
  "hip.flex": 100,
  "hip.abd": 6,
  "hip.rot": 4,
  "knee.flex": 78,
  "ankle.dorsi": 4,
  "lumbar.flex": -4,
  "thoracic.flex": -2,
  "neck.flex": 0,
  "clavicle.prot": -4,
  "wrist.flex": 0,
  "wrist.dev": 0,
};

/** One arm pulling on one side mustn't bend or turn the trunk: the pelvis faces the machine and the spine stays square on it. */
export function squareTrunk(body: Body): Goal[] {
  const forward = new Vector3();
  const across = new Vector3();
  return [
    ...["lumbar", "thoracic"].flatMap((spine) => [lockAngle(body, `${spine}.bend`, 0, 120), lockAngle(body, `${spine}.twist`, 0, 120)]),
    ({ frame, push }) => {
      forward.set(0, 0, 1).applyQuaternion(frame.rot[body.index.pelvis]);
      across.set(1, 0, 0).applyQuaternion(frame.rot[body.index.pelvis]);
      push(150 * forward.x);
      push(150 * across.y);
    },
  ];
}
