import { Vector3 } from "three";
import { anchorPoint, SIDES, worldPoint, type Body, type Frame } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { carryProp, graspProp, holdGrasp } from "../grasp";
import { BAR_RADIUS } from "../equipment";
import { closestSegments, deg } from "../math";
import { deficitPlateMachine, loadedBarbell, machineSpec, propHandles } from "../machines";
import { checkFlatBack, checkNeutralNeck, plantBothFeet, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";
import { midfoot, stack, torsoAngle } from "./_smith";
import { angleWithin, lockAngle, mirrored, within } from "../solver";

const LOAD_KG = 60;
const STANCE_X = 0.13;
const HEEL_Z = -0.08;
const GRIP = 0.21;
const AGAINST_THIGH = 0.16;
/** The plate lies under the middle of the feet, as the catalog's "under the center of the bar". */
const PLATE_Z = 0.045;
const DEFICIT = machineSpec("deficit-plate").anchors.surfaces!.top.origin[1];

const stand = POSTURE_HINTS.standing;

function barCentre(body: Body, frame: Frame, out = new Vector3()) {
  return anchorPoint(body, frame, "grip_L", out).add(anchorPoint(body, frame, "grip_R")).multiplyScalar(0.5);
}

/** The gap between the shaft and the nearest leg's skin, as `barbell-romanian-deadlift.ts` measures it. */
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
      gap = Math.min(gap, hit.distance - (c.ra + (c.rb - c.ra) * hit.t) - BAR_RADIUS);
    }
  }
  return gap;
}

const soleParts = ["heel", "ballIn", "ballOut", "toe"] as const;

const checks: FormCheck[] = [
  {
    id: "on-the-plate",
    label: "Feet stay planted on the plate",
    cue: "With your feet fully planted on the sturdy elevated surface, stand close to the middle of the bar in approximately a hip-width stance.",
    evaluate: (context) =>
      everyFrame(context, (frame) => {
        let worst = 0;
        for (const side of SIDES) {
          for (const part of soleParts) worst = Math.max(worst, Math.abs(anchorPoint(context.body, frame, `${part}_${side}`).y - DEFICIT));
        }
        return worst * 1000;
      }, 12, " mm off the plate"),
  },
  {
    id: "elbows-straight",
    label: "Elbows stay straight",
    cue: "Continue keeping your elbows straight with the bar just in front of your legs.",
    evaluate: (context) =>
      everyFrame(context, (_, angles) => Math.max(deg(angles["elbow_L.flex"]), deg(angles["elbow_R.flex"])), 12, "° of elbow bend"),
  },
  {
    id: "below-knees",
    label: "Bar passes below the knees",
    cue: "Lifters with normal flexibility can typically lower the bar at least below their knees",
    evaluate: ({ body, frames, bottom }) => {
      const frame = frames[bottom];
      const knee = Math.min(...SIDES.map((side) => frame.pos[body.index[`knee_${side}`]].y));
      const below = knee - barCentre(body, frame).y;
      return { pass: below >= 0, measured: `bar finishes ${(below * 100).toFixed(1)} cm below the knees` };
    },
  },
  {
    id: "plates-clear",
    label: "Plates stay off the floor",
    cue: "Descend until you can tap the plates very lightly on the ground, but do not let the weight rest on the ground.",
    evaluate: (context) => {
      let low = Infinity;
      for (const states of context.sequence.propStates) low = Math.min(low, states[0].pos[1]);
      const clear = (low - 0.225) * 100;
      return { pass: clear >= 0, measured: `plates' rims ${clear.toFixed(1)} cm off the floor at their lowest` };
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
    cue: "Stand close to the middle of the bar in approximately a hip-width stance.",
    evaluate: (context) =>
      everyFrame(context, (frame) => Math.abs(barCentre(context.body, frame).z - midfoot(context.body, frame).z) * 100, 5, " cm off the middle of the feet"),
  },
  {
    id: "stacked-top",
    label: "Stands stacked at the top",
    cue: "When you have finished lifting the bar, you should be able to draw a straight line from your shoulders through your hips to the middle of your feet when viewed from the side.",
    evaluate: ({ body, frames, top }) => {
      const { hipCm, behindCm } = stack(body, frames[top]);
      return { pass: hipCm <= 5 && behindCm <= 1, measured: `hip is ${hipCm.toFixed(1)} cm off the shoulder-to-midfoot line, shoulders ${behindCm.toFixed(1)} cm behind the hips` };
    },
  },
];

/**
 * The barbell Romanian deadlift of `barbell-romanian-deadlift.ts`, stood on a 20 kg iron plate laid flat (3.8 cm, the
 * catalog's suggested deficit). The deficit lets the bar travel past where the floor would stop the plates.
 */
export const spec = composeExercise({
  id: "barbell-deficit-romanian-deadlift",
  catalogId: "1f05c6f170d88048bb62c2359b9bd65d",
  name: "Barbell Deficit Romanian Deadlift",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  machines: () => deficitPlateMachine({ pos: [0, 0, PLATE_Z] }),
  setup(body, ctx) {
    const handle = propHandles("prop-barbell").grip;
    const loaded = loadedBarbell("bar", LOAD_KG);
    const grasps = [graspProp("L", "bar", handle), graspProp("R", "bar", handle)];
    const tall = {
      ...stand,
      "root.y": stand["root.y"] + DEFICIT,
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
        end: { ...tall, "root.z": -0.2, "root.pitch": 80, "hip.flex": 102, "knee.flex": 16, "shoulder.elev": 20, "shoulder.plane": 85, "neck.flex": 4 },
      },
      goals: [
        ...plantBothFeet(body, STANCE_X, HEEL_Z, 0.1, DEFICIT, 140),
        mirrored(body, 40),
        ...SIDES.flatMap((side) => [
          ...holdGrasp(body, grasps[side === "L" ? 0 : 1], ctx.live, { at: side === "L" ? GRIP : -GRIP, style: "overhand", weight: 80, align: 6, wrist: 1 }),
          angleWithin(body, `elbow_${side}.flex`, 3, 8, 60),
          angleWithin(body, `knee_${side}.flex`, 9, 20, 60),
          within(({ frame }) => frame.pos[body.index[`knee_${side}`]].z - frame.pos[body.index[`ankle_${side}`]].z, -0.03, 0.03, 300),
        ]),
        // Off the leg capsules by what the drawn thigh adds over them: at 2 mm, as the stock RDL holds it, the drawn bar
        // sank 4.5 cm into the drawn thighs at the top.
        within(({ frame }) => barGap(body, frame), 0.035, 0.06, 300),
        lockAngle(body, "lumbar.flex", -2, 22),
        lockAngle(body, "thoracic.flex", -2, 20),
        lockAngle(body, "neck.flex", 2, 8),
      ],
      effort: true,
      keyGoals: {
        start: [
          ...SIDES.map((side) => angleWithin(body, `hip_${side}.flex`, 0, 12, 60)),
          within(({ frame }) => stack(body, frame).hipCm, 0, 3, 3),
          within(({ frame }) => stack(body, frame).behindCm, -3, 0.5, 30),
        ],
        end: SIDES.map((side) => within(({ frame }) => frame.pos[body.index[`knee_${side}`]].y - barCentre(body, frame).y, 0.13, 0.17, 300)),
      },
      stiffness: { default: 0.3, root: 0.3 },
      tempo: hypertrophyTempo("toStart"),
      progress: (frame) => -barCentre(body, frame).y,
      ground: "heel_L",
      props: loaded.props,
      propState: (frame) => loaded.states(carryProp(body, frame, loaded.props[0], grasps)),
      grasps,
      loads: [{ anchor: "grip_L", with: "grip_R", share: 1, grip: "hang" }],
      support: {
        kind: "standing",
        bars: [["grip_L", "grip_R"]],
        leans: SIDES.map((side) => ({ anchor: `grip_${side}`, on: `hip_${side}`, within: AGAINST_THIGH })),
      },
      required: SIDES.flatMap((side) =>
        soleParts.map((part) => ({ label: `${side === "L" ? "Left" : "Right"} ${part}`, anchor: `${part}_${side}`, part: "deficit-plate.plate" })),
      ),
      checks: [
        ...checks,
        checkControlledLowering("While you do not need to perform an extremely slow lowering phase, you should clearly be in control of the entire descent.", "toStart"),
        checkNeutralNeck("Throughout the set, keep your feet fully planted on the ground and your neck near a neutral position, as when you are normally standing upright and looking straight ahead."),
        checkFlatBack("While allowing your knees to bend mildly, sit your buttocks backward to hinge at your hips in a controlled manner as you keep your lower back flat, chest up, and core braced.", 8),
      ],
      cameraHint: { view: "Angle", azimuthDeg: -55, elevationDeg: 10 },
    };
  },
});
