import { Vector3 } from "three";
import { anchorPoint, SIDES, type Body, type Frame } from "../../body";
import { everyFrame } from "../../checks";
import type { FormCheck } from "../../exercise";
import type { PropState } from "../../equipment";
import { graspProp, handles, keepGraspSpan, type Grasp } from "../../grasp";
import { deg } from "../../math";
import { medicineBallProp } from "../../machines";
import { carryRigid } from "../../machines/existing-equipment-props";
import { checkFlatBack, checkNeutralNeck, plantBothFeet, POSTURE_HINTS } from "../../postures";
import { composeExercise } from "../../scene";
import { angleWithin, lockAngle, mirrored, within } from "../../solver";
import { solesOnFloor } from "../_dumbbells";

const LOAD_KG = 6;
const RADIUS = 0.14;
/** Heels this far off the midline: "feet near shoulder width apart". */
const STANCE_X = 0.17;
/** Where the ball comes to a dead stop: on the floor in front of the toes, where a squat picks it up again. */
const REST: PropState = { pos: [0, RADIUS, 0.38], quat: [0, 0, 0, 1] };

const ball = medicineBallProp("ball");
const grasps: Grasp[] = [
  graspProp("L", "ball", handles.ball(RADIUS, [1, 0, 0], [0, 1, 0])),
  graspProp("R", "ball", handles.ball(RADIUS, [-1, 0, 0], [0, 1, 0])),
];
const ballAt = (body: Body, frame: Frame) => new Vector3(...carryRigid(body, frame, ball, grasps).pos);

const jointMid = (body: Body, frame: Frame, a: string) =>
  frame.pos[body.index[`${a}_L`]].clone().add(frame.pos[body.index[`${a}_R`]]).multiplyScalar(0.5);

/** How far the trunk leans from upright, hips to shoulders, in degrees. */
function trunkLean(body: Body, frame: Frame): number {
  const trunk = jointMid(body, frame, "shoulder").sub(jointMid(body, frame, "hip"));
  return deg(Math.atan2(Math.hypot(trunk.x, trunk.z), trunk.y));
}

const palmsHeight = (body: Body, frame: Frame) => (anchorPoint(body, frame, "palm_L").y + anchorPoint(body, frame, "palm_R").y) / 2;

/** The arms' angle above level, shoulders to palms, in degrees: 90 is straight overhead. */
function armsAboveLevel(body: Body, frame: Frame): number {
  const palms = anchorPoint(body, frame, "palm_L").add(anchorPoint(body, frame, "palm_R")).multiplyScalar(0.5);
  const arm = palms.sub(jointMid(body, frame, "shoulder"));
  return deg(Math.atan2(arm.y, Math.hypot(arm.x, arm.z)));
}

const checks: FormCheck[] = [
  {
    id: "overhead",
    label: "Lifts the ball directly overhead",
    cue: "Quickly lift the ball up until it is directly overhead with mildly bent elbows.",
    evaluate: ({ body, frames, angles }) => {
      let best = -Infinity;
      frames.forEach((frame, f) => {
        if (deg(angles[f]["shoulder_L.elev"]) > 120) best = Math.max(best, armsAboveLevel(body, frame));
      });
      return { pass: best >= 60, measured: `arms ${best.toFixed(0)}° above level at the top` };
    },
  },
  {
    id: "follow-through",
    label: "Follows through with straight arms",
    cue: "Finish the slam with your elbows fully straightened.",
    evaluate: ({ body, frames, angles }) => {
      let low = Infinity;
      let at = 0;
      // The sweep ends with the hands by the hips; the squat to the ball after it reaches lower with bent arms.
      frames.forEach((frame, f) => {
        const above = armsAboveLevel(body, frame);
        if (palmsHeight(body, frame) > 0.4 && above < low) [low, at] = [above, f];
      });
      const bend = Math.max(...SIDES.map((side) => deg(angles[at][`elbow_${side}.flex`])));
      return { pass: bend <= 20, measured: `elbows bent ${bend.toFixed(0)}° at the end of the sweep` };
    },
  },
  {
    id: "soles-planted",
    label: "Feet stay planted",
    cue: "While standing upright with your feet near shoulder width apart, firmly hold the ball in front of your thighs.",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) => Math.max(...solesOnFloor().map((c) => Math.abs(anchorPoint(context.body, frame, c.anchor).y))) * 1000,
        12,
        " mm off the floor",
      ),
  },
  checkFlatBack("As your torso transitions closer to a horizontal angle from sitting your buttocks back, avoid collapsing your chest or rounding your shoulders forward into a slumped posture.", 15),
  checkNeutralNeck("Your back and neck should be near a neutral position, like when you are normally standing upright and looking straight ahead."),
];

export const spec = composeExercise({
  id: "overhead-medicine-ball-slam",
  catalogId: "1a45c6f170d880f3b0ead000932b5489",
  name: "Overhead Medicine Ball Slam",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  setup(body) {
    const stand = POSTURE_HINTS.standing;
    const palms = { "clavicle.prot": 4, "shoulder.plane": 80, "shoulder.twist": 0, "forearm.pron": 10, "wrist.flex": 0, "wrist.dev": 0 };
    const held = { ...stand, ...palms, "hip.abd": 8, "knee.flex": 4, "shoulder.elev": 22, "elbow.flex": 30 };
    const overhead = { ...stand, ...palms, "hip.abd": 8, "knee.flex": 2, "shoulder.elev": 165, "elbow.flex": 20, "lumbar.flex": -4 };
    const letGo = { ...stand, ...palms, "hip.abd": 8, "hip.flex": 25, "knee.flex": 18, "root.pitch": 20, "shoulder.elev": 80, "elbow.flex": 8 };
    const swept = {
      ...stand,
      ...palms,
      "forearm.pron": 70,
      "hip.abd": 8,
      "hip.flex": 75,
      "knee.flex": 50,
      "ankle.dorsi": 18,
      "root.y": 0.84,
      "root.z": -0.1,
      "root.pitch": 48,
      "shoulder.elev": 15,
      "elbow.flex": 2,
      "neck.flex": -15,
    };
    const pickUp = {
      ...stand,
      ...palms,
      "hip.abd": 16,
      "hip.flex": 115,
      "knee.flex": 120,
      "ankle.dorsi": 28,
      "root.y": 0.52,
      "root.z": -0.12,
      "root.pitch": 45,
      "shoulder.elev": 70,
      "elbow.flex": 10,
      "neck.flex": -20,
    };
    const ballNear = (pos: PropState["pos"], tolerance: number, weight: number) =>
      [0, 1, 2].map((axis) =>
        within(({ frame }) => ballAt(body, frame).getComponent(axis) - pos[axis], -tolerance, tolerance, weight),
      );
    return {
      hints: { start: held, end: overhead },
      goals: [
        ...plantBothFeet(body, STANCE_X, -0.04, 0.25, 0, 300),
        mirrored(body, 40),
        keepGraspSpan(body, grasps[0], grasps[1], ball, 300),
        lockAngle(body, "neck.flex", 0, 4),
      ],
      waypoints: [
        {
          hints: held,
          goals: [
            ...ballNear([0, 0.82, 0.24], 0.04, 200),
            ...SIDES.map((side) => angleWithin(body, `hip_${side}.flex`, -2, 6, 60)),
          ],
          duration: 0.9,
          hold: 0.2,
          label: "Pick up",
        },
        {
          hints: overhead,
          goals: [
            within(({ frame }) => armsAboveLevel(body, frame), 70, 85, 20),
            ...SIDES.map((side) => angleWithin(body, `elbow_${side}.flex`, 10, 25, 40)),
            lockAngle(body, "lumbar.flex", 0, 20),
          ],
          duration: 0.6,
          hold: 0.1,
          label: "Lift overhead",
        },
        {
          hints: letGo,
          goals: [
            within(({ frame }) => armsAboveLevel(body, frame), -5, 10, 20),
            ...SIDES.map((side) => angleWithin(body, `elbow_${side}.flex`, 2, 12, 40)),
            lockAngle(body, "lumbar.flex", 0, 20),
            lockAngle(body, "thoracic.flex", 0, 20),
          ],
          duration: 0.2,
          hold: 0,
          ease: "in",
          label: "Slam",
        },
        {
          hints: swept,
          goals: [
            within(({ frame }) => armsAboveLevel(body, frame), -95, -75, 20),
            ...SIDES.flatMap((side) => [
              angleWithin(body, `elbow_${side}.flex`, 0, 8, 40),
              angleWithin(body, `hip_${side}.flex`, 65, 85, 60),
            ]),
            lockAngle(body, "lumbar.flex", 0, 20),
            lockAngle(body, "thoracic.flex", 0, 20),
          ],
          duration: 0.25,
          hold: 0.3,
          ease: "out",
          label: "Follow through",
        },
        {
          hints: pickUp,
          goals: [...ballNear(REST.pos, 0.01, 400), lockAngle(body, "lumbar.flex", 0, 20), within(({ frame }) => trunkLean(body, frame), 35, 55, 60)],
          duration: 0.9,
          hold: 0.15,
          label: "Squat to the ball",
        },
      ],
      releases: [{ prop: "ball", load: 0, from: 2, to: 4, rest: REST }],
      effort: true,
      keyGoals: { start: [], end: [] },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => -ballAt(body, frame).y,
      ground: "heel_L",
      props: [ball],
      propState: (frame) => [carryRigid(body, frame, ball, grasps)],
      grasps,
      loads: [{ anchor: "palm_L", with: "palm_R", share: 1, grip: "hang", momentum: true }],
      support: { kind: "standing" },
      required: solesOnFloor(),
      checks,
      cameraHint: { view: "Side", azimuthDeg: 70, elevationDeg: 8 },
    };
  },
});
