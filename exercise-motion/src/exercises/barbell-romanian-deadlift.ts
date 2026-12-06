import { Vector3 } from "three";
import { anchorPoint, SIDES, worldPoint, type Body, type Frame } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { carryProp, graspProp, holdGrasp } from "../grasp";
import { BAR_RADIUS } from "../equipment";
import { closestSegments, deg } from "../math";
import { loadedBarbell, propHandles } from "../machines";
import { checkFlatBack, checkNeutralNeck, plantBothFeet, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";
import { midfoot, torsoAngle } from "./_smith";
import { angleWithin, lockAngle, mirrored, within } from "../solver";

const LOAD_KG = 60;
/** Heels this far either side of the midline: a near hip-width stance. */
const STANCE_X = 0.13;
const HEEL_Z = -0.08;
/** Half the grip: shoulder width, so the arms hang straight down at right angles to the bar. */
const GRIP = 0.21;
/** How far off the thigh's axis the grip sits with the shaft against the front of the thigh. */
const AGAINST_THIGH = 0.16;

const stand = POSTURE_HINTS.standing;

/** The middle of the bar, between the two grips. */
function barCentre(body: Body, frame: Frame, out = new Vector3()) {
  return anchorPoint(body, frame, "grip_L", out).add(anchorPoint(body, frame, "grip_R")).multiplyScalar(0.5);
}

/**
 * The gap between the shaft and the nearest leg's skin, in metres: from the bar's axis to the thigh and shin
 * capsules, less the shaft's radius, plus how far each capsule reaches past the skin. Zero is the bar brushing the leg.
 */
function barGap(body: Body, frame: Frame): number {
  const a = anchorPoint(body, frame, "grip_L");
  const b = anchorPoint(body, frame, "grip_R");
  const p = new Vector3();
  const q = new Vector3();
  let gap = Infinity;
  for (const side of SIDES) {
    for (const id of [`thigh_${side}`, `shank_${side}`]) {
      const c = body.colliders[body.colliderIndex[id]];
      worldPoint(frame, c.joint, c.a, p);
      worldPoint(frame, c.joint, c.b, q);
      const hit = closestSegments(a, b, p, q);
      gap = Math.min(gap, hit.distance - (c.ra + (c.rb - c.ra) * hit.t) + c.slack - BAR_RADIUS);
    }
  }
  return gap;
}

/** Hip's miss of the shoulder-to-midfoot line, and how far the shoulders sit behind the hips (cm). */
function stack(body: Body, frame: Frame): { hipCm: number; behindCm: number } {
  const shoulder = new Vector3()
    .add(frame.pos[body.index.shoulder_L])
    .add(frame.pos[body.index.shoulder_R])
    .multiplyScalar(0.5);
  const hip = new Vector3().add(frame.pos[body.index.hip_L]).add(frame.pos[body.index.hip_R]).multiplyScalar(0.5);
  let midZ = 0;
  let midY = 0;
  for (const name of ["heel_L", "heel_R", "secondToe_L", "secondToe_R"]) {
    const p = anchorPoint(body, frame, name);
    midZ += p.z;
    midY += p.y;
  }
  midZ /= 4;
  midY /= 4;
  const t = (hip.y - shoulder.y) / (midY - shoulder.y);
  const lineZ = shoulder.z + t * (midZ - shoulder.z);
  return { hipCm: Math.abs(hip.z - lineZ) * 100, behindCm: (hip.z - shoulder.z) * 100 };
}

/** Angle between each arm, shoulder to grip, and the bar, in degrees. */
function armToBar(body: Body, frame: Frame): number[] {
  const bar = anchorPoint(body, frame, "grip_L").sub(anchorPoint(body, frame, "grip_R")).normalize();
  return SIDES.map((side) => {
    const arm = anchorPoint(body, frame, `grip_${side}`).sub(frame.pos[body.index[`shoulder_${side}`]]).normalize();
    return deg(Math.acos(Math.abs(arm.dot(bar))));
  });
}

const checks: FormCheck[] = [
  {
    id: "elbows-straight",
    label: "Elbows stay straight",
    cue: "Continue keeping your elbows straight with the bar just in front of your legs.",
    evaluate: (context) =>
      everyFrame(
        context,
        (_, angles) => Math.max(deg(angles["elbow_L.flex"]), deg(angles["elbow_R.flex"])),
        12,
        "° of elbow bend",
      ),
  },
  {
    id: "close-to-legs",
    label: "Bar stays against the legs",
    cue: "Avoid letting the bar drift forward away from you, which may be more likely to occur if you think about “bending over” rather than “sitting back.”",
    evaluate: (context) => everyFrame(context, (frame) => barGap(context.body, frame) * 100, 6, " cm off the legs"),
  },
  {
    id: "shins-vertical",
    label: "Shins stay vertical",
    cue: "Most of the motion should come from your hips, and your shins should remain vertical throughout your set, but do not keep your knees fully straight.",
    evaluate: (context) =>
      everyFrame(context, (frame) => {
        let worst = 0;
        for (const side of SIDES) {
          const knee = frame.pos[context.body.index[`knee_${side}`]];
          const ankle = frame.pos[context.body.index[`ankle_${side}`]];
          worst = Math.max(worst, Math.abs(knee.z - ankle.z));
        }
        return worst * 100;
      }, 5, " cm of shin lean"),
  },
  {
    id: "soft-knees",
    label: "Knees stay softly bent",
    cue: "While allowing your knees to bend mildly, sit your buttocks backward to hinge at your hips in a controlled manner as you keep your lower back flat, chest up, and core braced.",
    evaluate: (context) => {
      let worst = 0;
      for (const angles of context.angles) {
        for (const side of SIDES) {
          const bend = deg(angles[`knee_${side}.flex`]);
          worst = Math.max(worst, Math.max(0, 8 - bend), Math.max(0, bend - 32));
        }
      }
      return {
        pass: worst <= 0,
        measured: worst <= 0 ? "both knees stay mildly bent" : `knee bend misses the mild range by ${worst.toFixed(1)}°`,
      };
    },
  },
  {
    id: "below-knees",
    label: "Bar passes below the knees",
    cue: "Lifters with normal flexibility can typically lower the bar at least below their knees",
    evaluate: ({ body, frames, bottom }) => {
      const frame = frames[bottom];
      const bar = barCentre(body, frame);
      const knee = Math.min(...SIDES.map((side) => frame.pos[body.index[`knee_${side}`]].y));
      return { pass: knee - bar.y >= 0, measured: `bar finishes ${((knee - bar.y) * 100).toFixed(1)} cm below the knees` };
    },
  },
  {
    id: "to-end-range",
    label: "Hinges to the hamstrings' end range",
    cue: "Continue hinging at your hips through the full range of motion in which you can comfortably move.",
    evaluate: ({ body, frames, angles, bottom }) => {
      const hip = Math.min(deg(angles[bottom]["hip_L.flex"]), deg(angles[bottom]["hip_R.flex"]));
      const lean = torsoAngle(body, frames[bottom]);
      return { pass: hip >= 85 && lean >= 65, measured: `hips flex ${hip.toFixed(0)}°, torso ${lean.toFixed(0)}° forward of vertical at the bottom` };
    },
  },
  {
    id: "bar-over-midfoot",
    label: "Bar travels over the middle of the feet",
    cue: "In a near hip-width stance, stand with the middle of your feet under the middle of the bar.",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) => Math.abs(barCentre(context.body, frame).z - midfoot(context.body, frame).z) * 100,
        5,
        " cm off the middle of the feet",
      ),
  },
  {
    id: "soles-planted",
    label: "Feet stay planted",
    cue: "Throughout the set, keep your feet fully planted on the ground and your neck near a neutral position, as when you are normally standing upright and looking straight ahead.",
    evaluate: (context) =>
      everyFrame(context, (frame) => {
        let worst = 0;
        for (const side of SIDES) {
          for (const part of ["heel", "ballIn", "ballOut", "toe"]) {
            worst = Math.max(worst, Math.abs(anchorPoint(context.body, frame, `${part}_${side}`).y));
          }
        }
        return worst * 1000;
      }, 12, " mm off the floor"),
  },
  {
    id: "stacked-top",
    label: "Stands stacked at the top",
    cue: "When you have finished lifting the bar, you should be able to draw a straight line from your shoulders through your hips to the middle of your feet when viewed from the side.",
    evaluate: ({ body, frames, top }) => {
      const { hipCm, behindCm } = stack(body, frames[top]);
      return {
        pass: hipCm <= 5 && behindCm <= 1,
        measured: `hip is ${hipCm.toFixed(1)} cm off the shoulder-to-midfoot line, shoulders ${behindCm.toFixed(1)} cm behind the hips`,
      };
    },
  },
  {
    id: "hip-hinge",
    label: "The hips do the moving",
    cue: "Most of the motion should come from your hips, and your shins should remain vertical throughout your set, but do not keep your knees fully straight.",
    evaluate: ({ angles }) => {
      const span = (key: string) => {
        let lo = Infinity;
        let hi = -Infinity;
        for (const a of angles) {
          const d = deg(a[key]);
          lo = Math.min(lo, d);
          hi = Math.max(hi, d);
        }
        return hi - lo;
      };
      const hip = Math.min(span("hip_L.flex"), span("hip_R.flex"));
      const knee = Math.max(span("knee_L.flex"), span("knee_R.flex"));
      return { pass: hip >= 45 && hip > knee * 2, measured: `hips move ${hip.toFixed(0)}°, knees move ${knee.toFixed(0)}°` };
    },
  },
  {
    id: "arms-square",
    label: "Arms hang square to the bar",
    cue: "Your arms should be directed straight down such that they form approximately 90-degree angles with the bar.",
    evaluate: ({ body, frames, top }) => {
      const angles = armToBar(body, frames[top]);
      const worst = Math.max(...angles.map((a) => Math.abs(90 - a)));
      return { pass: worst <= 10, measured: `arms meet the bar at ${angles.map((a) => a.toFixed(0)).join("° and ")}°` };
    },
  },
];

export const spec = composeExercise({
  id: "barbell-romanian-deadlift",
  catalogId: "1a35c6f170d880bebc64f4dce0d5f5f1",
  name: "Barbell Romanian Deadlift",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  setup(body, ctx) {
    const handle = propHandles("prop-barbell").grip;
    const loaded = loadedBarbell("bar", LOAD_KG);
    const grasps = [graspProp("L", "bar", handle), graspProp("R", "bar", handle)];
    const tall = {
      ...stand,
      "root.pitch": 3,
      "hip.flex": 9,
      "hip.abd": 6,
      "knee.flex": 12,
      "clavicle.prot": 6,
      "clavicle.elev": 0,
      "shoulder.elev": 16,
      "shoulder.plane": 75,
      "shoulder.twist": 10,
      "elbow.flex": 4,
      "forearm.pron": 80,
      "wrist.flex": 0,
      "wrist.dev": 0,
      "lumbar.flex": -2,
      "thoracic.flex": -2,
      "neck.flex": 0,
    };
    return {
      hints: {
        start: tall,
        end: {
          ...tall,
          "root.z": -0.2,
          "root.pitch": 76,
          "hip.flex": 98,
          "knee.flex": 16,
          "shoulder.elev": 20,
          "shoulder.plane": 85,
          "neck.flex": 4,
        },
      },
      goals: [
        ...plantBothFeet(body, STANCE_X, HEEL_Z, 0.1, 0, 140),
        mirrored(body, 40),
        ...SIDES.flatMap((side) => [
          ...holdGrasp(body, grasps[side === "L" ? 0 : 1], ctx.live, {
            at: side === "L" ? GRIP : -GRIP,
            style: "overhand",
            weight: 80,
            align: 6,
            wrist: 1,
          }),
          // Straight, not hung on the joint's stop, as on the Smith RDL.
          angleWithin(body, `elbow_${side}.flex`, 3, 8, 60),
          angleWithin(body, `knee_${side}.flex`, 9, 20, 60),
          within(({ frame }) => frame.pos[body.index[`knee_${side}`]].z - frame.pos[body.index[`ankle_${side}`]].z, -0.03, 0.03, 300),
        ]),
        within(({ frame }) => barGap(body, frame), 0.002, 0.03, 300),
        lockAngle(body, "lumbar.flex", -2, 22),
        lockAngle(body, "thoracic.flex", -2, 20),
        lockAngle(body, "neck.flex", 2, 8),
      ],
      effort: true,
      keyGoals: {
        start: [
          ...SIDES.map((side) => angleWithin(body, `hip_${side}.flex`, 0, 12, 60)),
          within(({ frame }) => stack(body, frame).hipCm, 0, 3, 3),
        ],
        // Into the upper shin, where the hamstrings reach the end of their passive range (docs/form/hinges.md).
        end: SIDES.map((side) =>
          within(({ frame }) => frame.pos[body.index[`knee_${side}`]].y - barCentre(body, frame).y, 0.12, 0.16, 300),
        ),
      },
      stiffness: { default: 0.3, root: 0.3 },
      tempo: hypertrophyTempo("toStart"),
      progress: (frame) => -barCentre(body, frame).y,
      ground: "heel_L",
      props: loaded.props,
      propState: (frame) => loaded.states(carryProp(body, frame, loaded.props[0], grasps)),
      grasps,
      loads: [{ anchor: "grip_L", with: "grip_R", share: 1, grip: "hang" }],
      // At the top the shaft rests against the front of the thighs, which is what holds it out there.
      support: {
        kind: "standing",
        bars: [["grip_L", "grip_R"]],
        leans: SIDES.map((side) => ({ anchor: `grip_${side}`, on: `hip_${side}`, within: AGAINST_THIGH })),
      },
      required: SIDES.flatMap((side) =>
        (["heel", "ballIn", "ballOut", "toe"] as const).map((part) => ({
          label: `${side === "L" ? "Left" : "Right"} ${part}`,
          anchor: `${part}_${side}`,
          surfaceY: 0,
        })),
      ),
      checks: [
        ...checks,
        checkControlledLowering("While you do not need to perform an extremely slow lowering phase, you should clearly be in control of the entire descent.", "toStart"),
        checkNeutralNeck(
          "Throughout the set, keep your feet fully planted on the ground and your neck near a neutral position, as when you are normally standing upright and looking straight ahead.",
        ),
        checkFlatBack(
          "While allowing your knees to bend mildly, sit your buttocks backward to hinge at your hips in a controlled manner as you keep your lower back flat, chest up, and core braced.",
          8,
        ),
      ],
      cameraHint: { view: "Angle", azimuthDeg: -55, elevationDeg: 10 },
    };
  },
});
