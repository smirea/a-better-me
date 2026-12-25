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
import { midfoot, hipsToEndRange, stack, elbowsStraight, shinsVertical, softKnees, hipHinge, stackedTop, soleContacts } from "./_smith";
import { angleWithin, lockAngle, mirrored, within } from "../solver";
import { soleLift } from "./_dumbbells";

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
export function barCentre(body: Body, frame: Frame, out = new Vector3()) {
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

/** Angle between each arm, shoulder to grip, and the bar, in degrees. */
function armToBar(body: Body, frame: Frame): number[] {
  const bar = anchorPoint(body, frame, "grip_L").sub(anchorPoint(body, frame, "grip_R")).normalize();
  return SIDES.map((side) => {
    const arm = anchorPoint(body, frame, `grip_${side}`).sub(frame.pos[body.index[`shoulder_${side}`]]).normalize();
    return deg(Math.acos(Math.abs(arm.dot(bar))));
  });
}

export const barBelowKnees: FormCheck = {
  id: "below-knees",
  label: "Bar passes below the knees",
  cue: "Lifters with normal flexibility can typically lower the bar at least below their knees",
  evaluate: ({ body, frames, bottom }) => {
    const frame = frames[bottom];
    const bar = barCentre(body, frame);
    const knee = Math.min(...SIDES.map((side) => frame.pos[body.index[`knee_${side}`]].y));
    return { pass: knee - bar.y >= 0, measured: `bar finishes ${((knee - bar.y) * 100).toFixed(1)} cm below the knees` };
  },
};

const checks: FormCheck[] = [
  elbowsStraight("Continue keeping your elbows straight with the bar just in front of your legs."),
  {
    id: "close-to-legs",
    label: "Bar stays against the legs",
    cue: "Avoid letting the bar drift forward away from you, which may be more likely to occur if you think about “bending over” rather than “sitting back.”",
    evaluate: (context) => everyFrame(context, (frame) => barGap(context.body, frame) * 100, 6, " cm off the legs"),
  },
  shinsVertical("Most of the motion should come from your hips, and your shins should remain vertical throughout your set, but do not keep your knees fully straight."),
  softKnees("While allowing your knees to bend mildly, sit your buttocks backward to hinge at your hips in a controlled manner as you keep your lower back flat, chest up, and core braced."),
  barBelowKnees,
  hipsToEndRange("Continue hinging at your hips through the full range of motion in which you can comfortably move."),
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
    evaluate: (context) => everyFrame(context, (frame) => soleLift(context.body, frame), 12, " mm off the floor"),
  },
  stackedTop("When you have finished lifting the bar, you should be able to draw a straight line from your shoulders through your hips to the middle of your feet when viewed from the side."),
  hipHinge("Most of the motion should come from your hips, and your shins should remain vertical throughout your set, but do not keep your knees fully straight."),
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
      required: soleContacts(),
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
