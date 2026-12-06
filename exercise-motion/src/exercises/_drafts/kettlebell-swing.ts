/**
 * Not in the library yet: the proof for `momentum` loads. The pose is balanced with the bell's weight alone, and QA
 * with its weight and its swing, so at the float the bell's pull tips the centre of pressure 16 cm off the feet; it
 * also shrugs and cocks the wrists. What it needs: the swing's own pull in the solve's balance (dynamic balance, as
 * the carry), then a pass on the shoulders and wrists.
 */
import { Vector3 } from "three";
import { anchorPoint, SIDES, type Body, type Frame } from "../../body";
import { everyFrame } from "../../checks";
import type { FormCheck } from "../../exercise";
import { graspProp, keepGraspSpan, type Grasp } from "../../grasp";
import { deg } from "../../math";
import { kettlebellProp, propHandles } from "../../machines";
import { carryRigid, propPointAt } from "../../machines/existing-equipment-props";
import { checkFlatBack, checkNeutralNeck, plantBothFeet, POSTURE_HINTS } from "../../postures";
import { composeExercise } from "../../scene";
import { angleWithin, lockAngle, mirrored, within } from "../../solver";
import { solesOnFloor } from "../_dumbbells";

const LOAD_KG = 16;
/** Heels this far off the midline: "near shoulder width apart". */
const STANCE_X = 0.17;
/** Each hand this far off the middle of the handle, the two close together across its top. */
const HAND_X = 0.028;

const kb = kettlebellProp("kb");
const handle = propHandles("prop-kettlebell").grip;
const half = (x: number) => ({ ...handle, pos: [x, 0, 0] as [number, number, number], length: 0.045 });
const grasps: Grasp[] = [graspProp("L", "kb", half(HAND_X)), graspProp("R", "kb", half(-HAND_X))];
const bellAt = (body: Body, frame: Frame) => new Vector3(...propPointAt(kb, carryRigid(body, frame, kb, grasps), "bell"));

const mid = (body: Body, frame: Frame, a: string) =>
  anchorPoint(body, frame, `${a}_L`).add(anchorPoint(body, frame, `${a}_R`)).multiplyScalar(0.5);
const jointMid = (body: Body, frame: Frame, a: string) =>
  frame.pos[body.index[`${a}_L`]].clone().add(frame.pos[body.index[`${a}_R`]]).multiplyScalar(0.5);

/** The arms' angle above level, shoulders to hands, in degrees. */
function armsAboveLevel(body: Body, frame: Frame): number {
  const arm = mid(body, frame, "grip").sub(jointMid(body, frame, "shoulder"));
  return deg(Math.atan2(arm.y, Math.hypot(arm.x, arm.z)));
}

/** How far the hip sits off the line from the shoulders to the middle of the feet, seen from the side, in cm. */
function hipOffLine(body: Body, frame: Frame): number {
  const shoulder = jointMid(body, frame, "shoulder");
  const hip = jointMid(body, frame, "hip");
  const foot = mid(body, frame, "heel").add(mid(body, frame, "secondToe")).multiplyScalar(0.5);
  const t = (hip.y - shoulder.y) / (foot.y - shoulder.y);
  return Math.abs(hip.z - (shoulder.z + t * (foot.z - shoulder.z))) * 100;
}

const span = (angles: Record<string, number>[], key: string) => {
  const values = angles.map((a) => deg(a[key]));
  return Math.max(...values) - Math.min(...values);
};

const checks: FormCheck[] = [
  {
    id: "between-legs",
    label: "Swings back between the legs",
    cue: "Sweep the kettlebell back between your legs while keeping your torso inclined, lower back flat, and chest up.",
    // `top` is the rep's start key, the backswing; `bottom` its end key, the float.
    evaluate: ({ body, frames, top }) => {
      const frame = frames[top];
      const bell = bellAt(body, frame);
      const knees = jointMid(body, frame, "knee");
      const behind = (knees.z - bell.z) * 100;
      return { pass: behind >= 0 && Math.abs(bell.x) <= 0.05, measured: `bell ${behind.toFixed(0)} cm behind the knees, ${(Math.abs(bell.x) * 100).toFixed(0)} cm off centre` };
    },
  },
  {
    id: "arms-level-top",
    label: "Arms reach about level",
    cue: "With an appropriate load, the power from your hips should be able to drive the kettlebell up until your arms are reasonably close to being parallel to the ground.",
    evaluate: ({ body, frames, bottom }) => {
      const above = armsAboveLevel(body, frames[bottom]);
      return { pass: Math.abs(above) <= 15, measured: `arms ${above.toFixed(0)}° above level at the top` };
    },
  },
  {
    id: "straight-line-top",
    label: "Stands in a straight line at the top",
    cue: "At the top of your swing, you should essentially be able to draw a straight line (when viewed from the side) from your shoulders to your feet that moves through your hips and knees.",
    evaluate: ({ body, frames, bottom }) => {
      const off = hipOffLine(body, frames[bottom]);
      return { pass: off <= 5, measured: `hip ${off.toFixed(1)} cm off the shoulder-to-foot line at the top` };
    },
  },
  {
    id: "elbows-straight",
    label: "Arms stay straight",
    cue: "Your arms and hands should respectively function as ropes and hooks that are attached to the kettlebell.",
    evaluate: (context) =>
      everyFrame(context, (_, a) => Math.max(...SIDES.map((side) => deg(a[`elbow_${side}.flex`]))), 15, "° of elbow bend"),
  },
  {
    id: "hips-drive",
    label: "The hips do the moving",
    cue: "Allow your knees naturally to bend from sitting your hips back while keeping your knees unlocked, but keep your shins close to vertical. You should be sitting back rather than squatting down.",
    evaluate: ({ angles }) => {
      const hip = Math.min(span(angles, "hip_L.flex"), span(angles, "hip_R.flex"));
      const knee = Math.max(span(angles, "knee_L.flex"), span(angles, "knee_R.flex"));
      return { pass: hip >= 50 && hip >= 2 * knee, measured: `hips move ${hip.toFixed(0)}°, knees ${knee.toFixed(0)}°` };
    },
  },
  {
    id: "shins-vertical",
    label: "Shins stay near vertical",
    cue: "Keep your shins close to vertical.",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) =>
          Math.max(
            ...SIDES.map((side) => {
              const shin = frame.pos[context.body.index[`knee_${side}`]].clone().sub(frame.pos[context.body.index[`ankle_${side}`]]);
              return deg(Math.atan2(Math.abs(shin.z), shin.y));
            }),
          ),
        15,
        "° of shin lean",
      ),
  },
  {
    id: "soles-planted",
    label: "Feet stay planted",
    cue: "Throughout your set, keep your neck and back locked in the same position in which you started while keeping the soles of your feet fully in contact with the ground.",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) => Math.max(...solesOnFloor().map((c) => Math.abs(anchorPoint(context.body, frame, c.anchor).y))) * 1000,
        12,
        " mm off the floor",
      ),
  },
  checkFlatBack("Throughout your set, keep your neck and back locked in the same position in which you started while keeping the soles of your feet fully in contact with the ground.", 10),
  checkNeutralNeck("Similarly, keep your neck near a neutral position, like when you are normally looking straight ahead while standing upright."),
];

export const spec = composeExercise({
  id: "kettlebell-swing",
  catalogId: "1a35c6f170d8803da7d8d3df40fda893",
  name: "Kettlebell Swing",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  setup(body) {
    const stand = POSTURE_HINTS.standing;
    const arms = {
      "clavicle.prot": 4,
      "shoulder.plane": 85,
      "shoulder.twist": 0,
      "elbow.flex": 4,
      "forearm.pron": 80,
      "wrist.flex": 0,
      "wrist.dev": 0,
      "lumbar.flex": 0,
      "thoracic.flex": 0,
      "neck.flex": 0,
    };
    // The backswing: hinged, the forearms against the inner thighs and the bell behind the knees.
    const hiked = {
      ...stand,
      ...arms,
      "root.y": 0.78,
      "root.z": -0.12,
      "root.pitch": 62,
      "hip.flex": 90,
      "hip.abd": 8,
      "knee.flex": 24,
      "ankle.dorsi": 4,
      "shoulder.elev": 22,
      "neck.flex": -10,
    };
    // The top: standing tall, the arms straight out in front, about level.
    const floated = {
      ...stand,
      ...arms,
      "hip.abd": 8,
      "knee.flex": 4,
      "shoulder.elev": 88,
    };
    return {
      hints: { start: hiked, end: floated },
      goals: [
        ...plantBothFeet(body, STANCE_X, -0.04, 0.25, 0, 300),
        mirrored(body, 40),
        keepGraspSpan(body, grasps[0], grasps[1], kb, 300),
        ...SIDES.flatMap((side) => [
          angleWithin(body, `elbow_${side}.flex`, 2, 8, 60),
          angleWithin(body, `wrist_${side}.flex`, -10, 10, 40),
          within(({ frame }) => frame.pos[body.index[`knee_${side}`]].z - frame.pos[body.index[`ankle_${side}`]].z, -0.02, 0.07, 300),
        ]),
        lockAngle(body, "lumbar.flex", 0, 30),
        lockAngle(body, "thoracic.flex", 0, 30),
        lockAngle(body, "neck.flex", 0, 6),
      ],
      effort: true,
      keyGoals: {
        start: [
          ...SIDES.map((side) => angleWithin(body, `hip_${side}.flex`, 85, 100, 60)),
          within(({ frame }) => jointMid(body, frame, "knee").z - bellAt(body, frame).z, 0.02, 0.08, 300),
        ],
        end: [
          ...SIDES.map((side) => angleWithin(body, `hip_${side}.flex`, -2, 4, 60)),
          within(({ frame }) => armsAboveLevel(body, frame), -8, 4, 3),
          within(({ frame }) => hipOffLine(body, frame), 0, 2, 3),
        ],
      },
      stiffness: { default: 0.3, root: 0.3 },
      // A pendulum: the bell turns round at each end of its arc, so each half of the swing starts and stops at rest.
      tempo: { lower: 0.55, bottom: 0.04, raise: 0.55, top: 0.04 },
      phaseLabels: ["Hike", "Back", "Drive", "Float"],
      progress: (frame) => -mid(body, frame, "grip").y,
      ground: "heel_L",
      props: [kb],
      propState: (frame) => [carryRigid(body, frame, kb, grasps)],
      grasps,
      loads: [{ anchor: "grip_L", with: "grip_R", share: 1, grip: "hang", momentum: true }],
      support: { kind: "standing", bars: [["grip_L", "grip_R"]] },
      required: solesOnFloor(),
      checks,
      cameraHint: { view: "Side", azimuthDeg: 70, elevationDeg: 8 },
    };
  },
});
