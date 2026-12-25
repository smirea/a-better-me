import { Vector3 } from "three";
import { anchorPoint, SIDES, type Body, type Frame, type Side, sideSign } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { carryProp, graspProp } from "../grasp";
import { deg } from "../math";
import { dumbbellProp, propHandles } from "../machines";
import { checkFlatBack, checkNeutralNeck, plantBothFeet, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";
import { hipsToEndRange, stack, elbowsStraight, shinsVertical, softKnees, hipHinge, stackedTop } from "./_smith";
import { angleWithin, lockAngle, mirrored, within, type Goal } from "../solver";
import { soleLift, solesOnFloor } from "./_dumbbells";

const LOAD_KG = 12;
/** Heels this far either side of the midline: about hip width for this body. */
const STANCE_X = 0.13;
const HEEL_Z = -0.08;
/** The nearest the handle comes to the leg's face, in metres: the dumbbell's inner head just clear of it. */
const CLEAR_OF_LEG = 0.035;

/** How far off the thigh's axis the handle sits with the dumbbell's inner head against the thigh. */
const AGAINST_THIGH = 0.18;

const stand = POSTURE_HINTS.standing;

/** Keeps the handle outside the thigh's face, not on its centre: the inner heads meet if the hands sit any closer. */
function besideThigh(body: Body, side: Side, weight: number): Goal {
  const s = sideSign(side);
  const grip = new Vector3();
  const thigh = new Vector3();
  return ({ frame, push }) => {
    anchorPoint(body, frame, `grip_${side}`, grip);
    anchorPoint(body, frame, `thighFront_${side}`, thigh);
    push(weight * (grip.x - (thigh.x + s * 0.11)));
  };
}

/** How far the grip sits in front of the shin, in metres. Positive is drifting away from the leg. */
function leadOfLeg(body: Body, frame: Frame, side: Side): number {
  const grip = anchorPoint(body, frame, `grip_${side}`);
  const shin = anchorPoint(body, frame, `shinFront_${side}`);
  const thigh = anchorPoint(body, frame, `thighFront_${side}`);
  return grip.z - Math.max(shin.z, thigh.z);
}

const checks: FormCheck[] = [
  elbowsStraight("Continue keeping your elbows straight with the dumbbells just in front of your legs."),
  {
    id: "close-to-legs",
    label: "Dumbbells stay against the legs",
    cue: "Keep the dumbbells just in front of your legs. Avoid letting the dumbbells drift forward away from you.",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) => Math.max(...SIDES.map((side) => leadOfLeg(context.body, frame, side))) * 100,
        16,
        " cm in front of the leg",
      ),
  },
  shinsVertical("Your shins should remain in a vertical position throughout your set."),
  softKnees("While allowing your knees to bend mildly, you should not keep your knees fully straightened."),
  {
    id: "below-knees",
    label: "Dumbbells pass below the knees",
    cue: "Lifters with normal flexibility can typically lower the dumbbells at least below their knees.",
    evaluate: ({ body, frames, bottom }) => {
      const frame = frames[bottom];
      const gaps = SIDES.map((side) => {
        const grip = anchorPoint(body, frame, `grip_${side}`);
        const knee = frame.pos[body.index[`knee_${side}`]];
        return (knee.y - grip.y) * 100;
      });
      const worst = Math.min(...gaps);
      return {
        pass: worst >= 0,
        measured: `handles finish ${worst.toFixed(1)} cm below the knee`,
      };
    },
  },
  hipsToEndRange("Continue hinging at your hips through the full range of motion in which you can comfortably move."),
  {
    id: "soles-planted",
    label: "Soles stay planted",
    cue: "Keep the soles of your feet fully planted on the ground.",
    evaluate: (context) => everyFrame(context, (frame) => soleLift(context.body, frame), 12, " mm off the floor"),
  },
  stackedTop("Draw a straight line from your shoulders through your hips to the middle of your feet. Avoid leaning back at the top."),
  hipHinge("Most of the motion should come from your hips."),
  {
    id: "semi-overhand",
    label: "Palms stay semi-overhand",
    cue: "Situate your palms so they face at an angle between backward and in toward each other, and keep your palms facing this way throughout your set.",
    evaluate: (context) =>
      everyFrame(context, (_, angles) => {
        let worst = 0;
        for (const side of SIDES) {
          const pron = deg(angles[`forearm_${side}.pron`]);
          worst = Math.max(worst, Math.max(0, 20 - pron), Math.max(0, pron - 70));
        }
        return worst;
      }, 0, "° outside a semi-overhand grip"),
  },
];

export const spec = composeExercise({
  id: "dumbbell-romanian-deadlift",
  catalogId: "1a35c6f170d880489b7be1d31faff56b",
  name: "Dumbbell Romanian Deadlift",
  defaultLoadKg: LOAD_KG,
  loadUnit: "perSide",
  setup(body) {
    const handle = propHandles("prop-dumbbell").grip;
    const props = [dumbbellProp("dbL"), dumbbellProp("dbR")];
    const grasps = [graspProp("L", "dbL", handle), graspProp("R", "dbR", handle)];
    const tall = {
      ...stand,
      "root.pitch": 3,
      "hip.flex": 9,
      "hip.abd": 8,
      "knee.flex": 12,
      "clavicle.prot": 4,
      "clavicle.elev": 2,
      "elbow.flex": 6,
      "forearm.pron": 42,
      "shoulder.elev": 18,
      "shoulder.plane": 62,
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
          "shoulder.elev": 16,
          "shoulder.plane": 70,
          "neck.flex": 4,
        },
      },
      goals: [
        ...plantBothFeet(body, STANCE_X, HEEL_Z, 0.1, 0, 140),
        mirrored(body, 40),
        ...SIDES.flatMap((side) => [
          angleWithin(body, `elbow_${side}.flex`, 0, 8, 60),
          angleWithin(body, `knee_${side}.flex`, 9, 20, 60),
          within(({ frame }) => frame.pos[body.index[`knee_${side}`]].z - frame.pos[body.index[`ankle_${side}`]].z, -0.03, 0.03, 300),
          within(({ frame }) => leadOfLeg(body, frame, side), CLEAR_OF_LEG, 0.14, 300),
          besideThigh(body, side, 60),
          angleWithin(body, `forearm_${side}.pron`, 25, 65, 60),
        ]),
        lockAngle(body, "lumbar.flex", -2, 22),
        lockAngle(body, "thoracic.flex", -2, 20),
        lockAngle(body, "neck.flex", 2, 8),
      ],
      effort: true,
      keyGoals: {
        start: [
          ...SIDES.map((side) => angleWithin(body, `hip_${side}.flex`, 0, 12, 60)),
          // Stacked at the top: hips on the line from the shoulders to the middle of the feet.
          within(({ frame }) => stack(body, frame).hipCm, 0, 3, 3),
        ],
        // Into the upper shin, where the hamstrings reach the end of their passive range (docs/form/hinges.md).
        end: SIDES.map((side) =>
          within(({ frame }) => frame.pos[body.index[`knee_${side}`]].y - anchorPoint(body, frame, `grip_${side}`).y, 0.12, 0.16, 300),
        ),
      },
      stiffness: { default: 0.3, root: 0.3 },
      tempo: hypertrophyTempo("toStart"),
      progress: (frame) => -anchorPoint(body, frame, "grip_L").y,
      ground: "heel_L",
      props,
      propState: (frame) => props.map((prop) => carryProp(body, frame, prop, grasps)),
      grasps,
      loads: [
        { anchor: "grip_L", share: 1, grip: "hang" },
        { anchor: "grip_R", share: 1, grip: "hang" },
      ],
      // At the top the dumbbells rest against the front of the thighs, which is what holds them out there.
      support: {
        kind: "standing",
        leans: SIDES.map((side) => ({ anchor: `grip_${side}`, on: `hip_${side}`, within: AGAINST_THIGH })),
      },
      required: solesOnFloor(),
      checks: [
        ...checks,
        checkControlledLowering("While you do not need to perform an extremely slow lowering phase, you should be in clear control of the entire descent.", "toStart"),
        checkNeutralNeck(
          "Keep your neck near a neutral position, like when you are normally standing upright and looking straight ahead.",
        ),
        checkFlatBack(
          "Hinge at your hips as you keep your lower back flat, chest up, and core braced.",
          8,
        ),
      ],
      cameraHint: { view: "Side" },
    };
  },
});
