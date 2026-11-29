import { Vector3 } from "three";
import { statics } from "../biomech";
import { anchorPoint, type Body, type Frame } from "../body";
import type { FormCheck } from "../exercise";
import { deg } from "../math";

/**
 * The trunk's lean off vertical, in degrees: the line from between the hips to between the tops of the shoulders, the
 * hip-to-C7 or hip-to-shoulder segment squat studies measure (Fry et al., 1993).
 */
export function hipShoulderLean(body: Body, frame: Frame): number {
  const shoulders = anchorPoint(body, frame, "shoulderTop_L").add(anchorPoint(body, frame, "shoulderTop_R")).multiplyScalar(0.5);
  const hips = new Vector3().addVectors(frame.pos[body.index.hip_L], frame.pos[body.index.hip_R]).multiplyScalar(0.5);
  return deg(Math.atan2(shoulders.z - hips.z, shoulders.y - hips.y));
}

export function trunkLeanAtBottom(cue: string, lo: number, hi: number): FormCheck {
  return {
    id: "trunk-lean",
    label: "Torso leans forward to balance the bar",
    cue,
    evaluate: ({ body, frames, bottom }) => {
      const lean = hipShoulderLean(body, frames[bottom]);
      return { pass: lean >= lo && lean <= hi, measured: `trunk ${lean.toFixed(0)}° off vertical at the bottom (target ${lo}° to ${hi}°)` };
    },
  };
}

/**
 * Hip extensor moment over knee extensor moment at the bottom, held still, as the quasi-static inverse dynamics of
 * squat studies read it. Loaded parallel squats measure 0.86 (Lorenzetti et al., 2012, unrestricted, 50% of
 * bodyweight) to 1.65 (Wretenberg et al., 1996, high bar): the hips carry at least about as much as the knees.
 */
export function hipKneeMomentRatio(cue: string, lo: number, hi: number): FormCheck {
  return {
    id: "hip-knee-moments",
    label: "Hips share the work with the knees",
    cue,
    evaluate: ({ body, sequence, frames, angles, bottom }) => {
      const solved = statics(body, sequence, sequence.loadKg)(frames[bottom], angles[bottom]);
      const hip = -(solved.demands["hip_L.flex"] + solved.demands["hip_R.flex"]);
      const knee = -(solved.demands["knee_L.flex"] + solved.demands["knee_R.flex"]);
      const ratio = hip / knee;
      return {
        pass: ratio >= lo && ratio <= hi,
        measured: `hip ${(hip / 2).toFixed(0)} N·m over knee ${(knee / 2).toFixed(0)} N·m a side: ${ratio.toFixed(2)} at the bottom (target ${lo} to ${hi})`,
      };
    },
  };
}
