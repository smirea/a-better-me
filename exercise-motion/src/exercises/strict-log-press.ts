import { Quaternion, Vector3 } from "three";
import { anchorPoint, SIDES, type Body, type Frame } from "../body";
import { everyFrame } from "../checks";
import type { PropState } from "../equipment";
import type { FormCheck } from "../exercise";
import { carryProp, graspProp, holdGrasp } from "../grasp";
import { clamp, deg } from "../math";
import { loadedLog, machineSpec, propHandles } from "../machines";
import { checkFlatBack, plantBothFeet, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, within, type Goal } from "../solver";

const LOAD_KG = 63;
const STANCE_X = 0.16;
const HEEL_Z = -0.08;
const LOG_R = machineSpec("prop-log").params.radius as number;
/** Skin the log's shell must stay clear of on its way past the face. */
const FACE = ["mouth", "forehead", "headTop"];
/**
 * The anchors sit inside the drawn skin: the pecs stand about 5 cm proud of `chestFront`, and the nose and chin further
 * past `mouth` and `forehead`. The shell keeps that far off them to rest on the drawn chest and clear the drawn face.
 */
const CHEST_SKIN = 0.05;
const FACE_SKIN = 0.08;

const axis = new Vector3();
const centre = new Vector3();
const toPoint = new Vector3();

/** Distance from a body anchor to the log's axis, less the log's radius: zero is the shell touching it. */
function offLog(body: Body, frame: Frame, state: PropState, anchor: string): number {
  centre.set(...state.pos);
  axis.set(1, 0, 0).applyQuaternion(new Quaternion(...state.quat));
  toPoint.copy(anchorPoint(body, frame, anchor)).sub(centre);
  return toPoint.addScaledVector(axis, -toPoint.dot(axis)).length() - LOG_R;
}

function logOverShoulders(body: Body, frame: Frame, state: PropState): number {
  return state.pos[2] - (frame.pos[body.index.shoulder_L].z + frame.pos[body.index.shoulder_R].z) / 2;
}

/**
 * Pressed from the front rack, the log resting on the upper chest, to lockout overhead without the legs. The log's
 * 25 cm shell has to travel around the face, so the press keeps it clear of the mouth, forehead and crown: the head
 * moves back and the log forward as it passes, and the head comes back through at the top.
 */
export const spec = composeExercise({
  id: "strict-log-press",
  catalogId: "2ff5c6f170d880e39d3ffa1a195939df",
  name: "Strict Log Press",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  setup(body, ctx) {
    const handles = propHandles("prop-log");
    const loaded = loadedLog("log", LOAD_KG);
    const grasps = [graspProp("L", "log", handles.grip_L, "neutral"), graspProp("R", "log", handles.grip_R, "neutral")];
    const place = (frame: Frame) => carryProp(body, frame, loaded.props[0], grasps);
    const clearOfFace: Goal = ({ frame, push }) => {
      const state = place(frame);
      for (const anchor of FACE) push(600 * Math.max(0, FACE_SKIN - offLog(body, frame, state, anchor)));
    };
    // The face anchors alone let the path take the log back over the crown and down through the neck, where none of
    // them sees it: below the crown, the log stays in front of the forehead.
    const inFrontOfHead: Goal = ({ frame, push }) => {
      const state = place(frame);
      const below = clamp((anchorPoint(body, frame, "headTop").y + LOG_R - state.pos[1]) / 0.05, 0, 1);
      push(800 * below * Math.max(0, anchorPoint(body, frame, "forehead").z + LOG_R + FACE_SKIN - state.pos[2]));
    };
    const stand = {
      ...POSTURE_HINTS.standing,
      "root.pitch": 0,
      "hip.flex": 2,
      "hip.abd": 6,
      "knee.flex": 4,
      "lumbar.flex": -6,
      "thoracic.flex": -4,
      "neck.flex": 0,
      "forearm.pron": 0,
      "wrist.dev": 0,
    };
    const checks: FormCheck[] = [
      {
        id: "lockout",
        label: "Locked out over the shoulders",
        cue: "Press the log until your elbows are straight and it sits over your shoulders.",
        evaluate: ({ frames, angles, top }) => {
          const elbow = Math.max(deg(angles[top]["elbow_L.flex"]), deg(angles[top]["elbow_R.flex"]));
          const past = logOverShoulders(body, frames[top], place(frames[top])) * 100;
          return { pass: elbow <= 10 && Math.abs(past) <= 6, measured: `elbows ${elbow.toFixed(0)}°, log ${past.toFixed(1)} cm from over the shoulders` };
        },
      },
      {
        id: "racked",
        label: "Log racked on the chest",
        cue: "Start with the log resting on your upper chest.",
        evaluate: ({ frames, bottom }) => {
          const gap = (offLog(body, frames[bottom], place(frames[bottom]), "chestFront") - CHEST_SKIN) * 100;
          return { pass: gap >= -0.5 && gap <= 2, measured: `log ${gap.toFixed(1)} cm off the chest at the bottom` };
        },
      },
      {
        id: "face-clear",
        label: "Log clears the face",
        cue: "Move your head back as the log passes your face, then bring it through at the top.",
        evaluate: (context) =>
          everyFrame(context, (frame) => -Math.min(...FACE.map((a) => offLog(body, frame, place(frame), a))) * 100, 0, " cm into the face"),
      },
      {
        id: "no-leg-drive",
        label: "Knees stay straight",
        cue: "Press with the arms alone: no dip and drive from the legs.",
        evaluate: (context) =>
          everyFrame(context, (_, angles) => Math.max(deg(angles["knee_L.flex"]), deg(angles["knee_R.flex"])), 10, "° of knee bend"),
      },
      checkFlatBack("Keep your core braced and avoid leaning back excessively.", 12),
    ];
    const lockout = { ...stand, "clavicle.elev": 20, "shoulder.elev": 165, "shoulder.plane": 70, "shoulder.twist": 0, "elbow.flex": 6, "wrist.flex": -10 };
    const rack = { ...stand, "clavicle.elev": 6, "shoulder.elev": 35, "shoulder.plane": 85, "shoulder.twist": 10, "elbow.flex": 125, "wrist.flex": -30, "neck.flex": -10 };
    const lockoutGoals = [
      ...SIDES.map((side) => angleWithin(body, `elbow_${side}.flex`, 2, 8, 60)),
      within(({ frame }) => logOverShoulders(body, frame, place(frame)), -0.03, 0.03, 300),
      lockAngle(body, "neck.flex", 4, 20),
    ];
    const rackGoals = [
      within(({ frame }) => offLog(body, frame, place(frame), "chestFront"), CHEST_SKIN + 0.001, CHEST_SKIN + 0.012, 400),
      ...SIDES.map((side) => within(({ frame }) => offLog(body, frame, place(frame), `frontRack_${side}`), 0.03, 0.2, 200)),
    ];
    return {
      hints: { start: lockout, end: rack },
      goals: [
        ...plantBothFeet(body, STANCE_X, HEEL_Z, 0.2, 0, 140),
        mirrored(body, 40),
        clearOfFace,
        inFrontOfHead,
        ...SIDES.flatMap((side) => [
          ...holdGrasp(body, grasps[side === "L" ? 0 : 1], ctx.live, { style: "neutral", weight: 80, align: 10, wrist: 1 }),
          angleWithin(body, `knee_${side}.flex`, 2, 8, 60),
          angleWithin(body, `wrist_${side}.flex`, -40, 5, 40),
        ]),
        lockAngle(body, "lumbar.flex", -6, 24),
        lockAngle(body, "thoracic.flex", -4, 24),
      ],
      effort: true,
      keyGoals: { start: lockoutGoals, end: rackGoals },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => -place(frame).pos[1],
      ground: "heel_L",
      props: loaded.props,
      propState: (frame) => loaded.states(place(frame)),
      grasps,
      loads: [{ anchor: "press_L", with: "press_R", share: 1, grip: "press" }],
      support: { kind: "standing", bars: [["press_L", "press_R"]] },
      required: SIDES.flatMap((side) =>
        (["heel", "ballIn", "ballOut", "toe"] as const).map((part) => ({
          label: `${side === "L" ? "Left" : "Right"} ${part}`,
          anchor: `${part}_${side}`,
          surfaceY: 0,
        })),
      ),
      checks,
      cameraHint: { view: "Angle", azimuthDeg: -60, elevationDeg: 8 },
    };
  },
});
