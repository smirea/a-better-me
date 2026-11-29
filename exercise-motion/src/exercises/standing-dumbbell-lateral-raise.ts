import { anchorPoint, SIDES, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { carryProp, graspProp } from "../grasp";
import { deg } from "../math";
import { dumbbellProp, propHandles } from "../machines";
import { plantBothFeet, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, within } from "../solver";
import { checkControlledLowering } from "./_tempo";
import {
  bothWithin,
  dumbbellsClearOfBody,
  elbowHingeForward,
  handleOffAcross,
  solesOnFloor,
  torsoLean,
  worstOver,
} from "./_dumbbells";

const LOAD_KG = 8;
const STANCE_X = 0.17;
/** "Slightly lean forward": the torso's forward lean, in degrees, anywhere in this range. */
const LEAN = [5, 18] as const;
/** "Slightly bent elbows", in degrees. */
const ELBOW = [8, 20] as const;
/** "Close to parallel with the ground": how far the upper arm may finish from level, in degrees. */
const LEVEL = 6;
/** "Out and away from your sides": how far forward of straight out to the side the arm may rise, in degrees. */
const PLANE = [0, 30] as const;

/** How far the upper arm is raised from hanging, in degrees: 90 is level with the floor. */
function armRaised(body: Body, frame: Frame, side: Side): number {
  const shoulder = frame.pos[body.index[`shoulder_${side}`]];
  const elbow = frame.pos[body.index[`elbow_${side}`]];
  const dx = elbow.x - shoulder.x;
  const dz = elbow.z - shoulder.z;
  return deg(Math.atan2(Math.hypot(dx, dz), shoulder.y - elbow.y));
}

/** How far forward of straight out to the side the upper arm points, seen from above, in degrees. */
function armPlane(body: Body, frame: Frame, side: Side): number {
  const shoulder = frame.pos[body.index[`shoulder_${side}`]];
  const elbow = frame.pos[body.index[`elbow_${side}`]];
  const s = side === "L" ? 1 : -1;
  return deg(Math.atan2(elbow.z - shoulder.z, s * (elbow.x - shoulder.x)));
}

const checks: FormCheck[] = [
  {
    id: "neutral-start",
    label: "Starts at the sides, palms in",
    cue: "holding the dumbbells at your sides with slightly bent elbows as your palms are facing in toward your sides (i.e., in a neutral grip position).",
    evaluate: ({ body, frames, top }) => {
      const raised = Math.max(...SIDES.map((side) => armRaised(body, frames[top], side)));
      const turn = Math.min(...SIDES.map((side) => handleOffAcross(body, frames[top], side)));
      return {
        pass: raised <= 20 && turn >= 60,
        measured: `upper arms ${raised.toFixed(0)}° from hanging, handles ${turn.toFixed(0)}° off side-to-side at the start`,
      };
    },
  },
  {
    id: "elbows-slightly-bent",
    label: "Elbows slightly bent",
    cue: "holding the dumbbells at your sides with slightly bent elbows",
    evaluate: (context) =>
      everyFrame(
        context,
        (_, a) => {
          let worst = 0;
          for (const side of SIDES) {
            const flex = deg(a[`elbow_${side}.flex`]);
            worst = Math.max(worst, ELBOW[0] - 3 - flex, flex - ELBOW[1] - 5);
          }
          return Math.max(0, worst);
        },
        0,
        "° outside a slight bend",
      ),
  },
  {
    id: "lean-held",
    label: "Slight forward lean, held",
    cue: "Slightly lean forward by hinging at your hips. Maintain this position throughout your set.",
    evaluate: (context) => {
      let lo = Infinity;
      let hi = -Infinity;
      for (const frame of context.frames) {
        const lean = torsoLean(context.body, frame);
        lo = Math.min(lo, lean);
        hi = Math.max(hi, lean);
      }
      return {
        pass: lo >= LEAN[0] - 1 && hi <= LEAN[1] + 2 && hi - lo <= 4,
        measured: `torso leans ${lo.toFixed(0)}° to ${hi.toFixed(0)}° forward`,
      };
    },
  },
  {
    id: "arms-level",
    label: "Upper arms reach level",
    cue: "Raise the dumbbells out and away from your sides until your upper arms are close to parallel with the ground.",
    evaluate: ({ body, frames, bottom }) => {
      const raised = SIDES.map((side) => armRaised(body, frames[bottom], side));
      const plane = SIDES.map((side) => armPlane(body, frames[bottom], side));
      const off = Math.max(...raised.map((r) => Math.abs(90 - r)));
      const forward = Math.max(...plane);
      return {
        pass: off <= LEVEL + 3 && forward <= PLANE[1] + 5 && Math.min(...plane) >= PLANE[0] - 5,
        measured: `upper arms ${raised.map((r) => r.toFixed(0)).join("° and ")}° from hanging, ${forward.toFixed(0)}° forward of straight out`,
      };
    },
  },
  {
    // Coratella et al. 2020: turning the upper arm in moves the work to the rear delts, turning it out to the front
    // delts; the standard raise keeps it neutral, the slight elbow bend pointing the hands forward.
    id: "neutral-rotation",
    label: "Upper arms stay in neutral rotation",
    cue: "Raise the dumbbells out and away from your sides until your upper arms are close to parallel with the ground.",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) => Math.max(...SIDES.map((side) => Math.abs(elbowHingeForward(context.body, frame, side)))),
        15,
        "° of the elbow's hinge off pointing forward",
      ),
  },
  {
    id: "back-to-sides",
    label: "Lowers back to the sides",
    cue: "Reverse the motion by lowering the dumbbells in a controlled manner back to your sides.",
    evaluate: (context) => {
      const low = worstOver(context, (frame, side) => armRaised(context.body, frame, side), "min");
      return { pass: low <= 20, measured: `upper arms come down to ${low.toFixed(0)}° from hanging` };
    },
  },
];

export const spec = composeExercise({
  id: "standing-dumbbell-lateral-raise",
  catalogId: "1a05c6f170d880e28b6bfbd0e217fcbc",
  name: "Standing Dumbbell Lateral Raise",
  defaultLoadKg: LOAD_KG,
  loadUnit: "perSide",
  setup(body) {
    const handle = propHandles("prop-dumbbell").grip;
    const props = [dumbbellProp("dbL"), dumbbellProp("dbR")];
    const grasps = [graspProp("L", "dbL", handle), graspProp("R", "dbR", handle)];
    const hang = {
      ...POSTURE_HINTS.standing,
      "root.pitch": 10,
      "hip.flex": 10,
      "knee.flex": 6,
      "shoulder.elev": 14,
      "shoulder.plane": 10,
      "elbow.flex": 14,
      "forearm.pron": 0,
      "lumbar.flex": 0,
      "thoracic.flex": 0,
      "neck.flex": 0,
    };
    return {
      hints: {
        start: hang,
        end: { ...hang, "shoulder.elev": 88, "shoulder.plane": 15, "shoulder.twist": 0 },
      },
      goals: [
        ...plantBothFeet(body, STANCE_X, -0.04, 0.12, 0, 140),
        mirrored(body, 300),
        within(({ frame }) => torsoLean(body, frame), LEAN[0], LEAN[1], 3),
        ...SIDES.flatMap((side) => [
          angleWithin(body, `elbow_${side}.flex`, ELBOW[0], ELBOW[1], 60),
          angleWithin(body, `knee_${side}.flex`, 3, 12, 40),
          angleWithin(body, `ankle_${side}.inv`, -3, 3, 60),
          angleWithin(body, `wrist_${side}.flex`, -8, 8, 60),
          lockAngle(body, `wrist_${side}.flex`, 0, 10),
          angleWithin(body, `wrist_${side}.dev`, -12, 5, 60),
        ]),
        bothWithin((frame, side) => handleOffAcross(body, frame, side), 62, 90, 3),
        dumbbellsClearOfBody(body, 150),
        // The standard raise keeps the upper arm in neutral rotation, so the slight elbow bend points the hands
        // forward; turned in, the hands hang below the elbows and the rear delts take over (Coratella et al., 2020).
        bothWithin((frame, side) => elbowHingeForward(body, frame, side), -12, 12, 3),
        lockAngle(body, "lumbar.flex", 0, 20),
        lockAngle(body, "thoracic.flex", 0, 20),
        lockAngle(body, "neck.flex", 0, 8),
      ],
      effort: true,
      steady: [(frame) => torsoLean(body, frame)],
      keyGoals: {
        start: [bothWithin((frame, side) => armRaised(body, frame, side), 0, 14, 3)],
        end: [
          bothWithin((frame, side) => armRaised(body, frame, side), 90 - LEVEL + 2, 92, 3),
          // Raised in the line of the shoulder blade, a little forward of straight out, as in the catalog's frames.
          bothWithin((frame, side) => armPlane(body, frame, side), 12, PLANE[1], 3),
        ],
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => anchorPoint(body, frame, "grip_L").y,
      ground: "heel_L",
      props,
      propState: (frame) => props.map((prop) => carryProp(body, frame, prop, grasps)),
      grasps,
      loads: SIDES.map((side) => ({ anchor: `grip_${side}`, share: 1, grip: "hang" as const })),
      support: { kind: "standing" },
      tempo: { lower: 1.4, bottom: 0.3, raise: 1.8, top: 0.35 },
      phaseLabels: ["Raise", "Top", "Lower", "Bottom"],
      required: solesOnFloor(),
      checks: [...checks, checkControlledLowering("Reverse the motion by lowering the dumbbells in a controlled manner back to your sides.", "toEnd")],
      cameraHint: { view: "Front", azimuthDeg: -28, elevationDeg: 12, zoom: 1.15 },
    };
  },
});
