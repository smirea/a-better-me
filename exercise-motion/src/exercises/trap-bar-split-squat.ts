import { anchorPoint, SIDES, type Body, type Frame } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { graspProp, holdGrasp } from "../grasp";
import { Quaternion, Vector3 } from "three";
import { deg } from "../math";
import { carryPlumb, loadedOpenTrapBar, propHandles } from "../machines";
import { checkNeutralNeck } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, kneeOffFootLine, lockAngle, plantFoot, plantToe, within } from "../solver";
import { soleContacts, solesPlanted, thighAboveParallel, trunkLean } from "./_smith";
import { platesBottom, TRAP_TOP } from "./_trap-pull";

const LOAD_KG = 65;
const FOOT_X = 0.1;
/** The front foot sits inside the frame, its shin clear of the front crossbar at the bottom. */
const FRONT_HEEL_Z = 0.0;
/** The rear foot steps back through the bar's open end. */
const REAR_BALL_Z = -0.62;

/** The front crossbar's centreline in the bar's frame (`prop_open_trap_bar` in `specialty-bars.py`) and its tube radius. */
const CROSSBAR = new Vector3(0, 0, 0.32);
const CROSSBAR_R = 0.017;
const crossbar = new Vector3();
const turn = new Quaternion();

const pelvisTilt = (body: Body, frame: Frame) => frame.pos[body.index.hip_L].y - frame.pos[body.index.hip_R].y;

/**
 * An open trap bar, low handles up, loaded with 10 kg plates at most, as the catalog asks, so the rear knee reaches the
 * floor before the plates do. The rear leg steps back through the open end of the frame.
 */
export const spec = composeExercise({
  id: "trap-bar-split-squat",
  catalogId: "32e5c6f170d880a08e72ec6f243cae78",
  name: "Trap Bar Split Squat",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  laterality: "asymmetrical",
  setup(body, ctx) {
    const handles = propHandles("prop-open-trap-bar");
    const loaded = loadedOpenTrapBar("bar", LOAD_KG, { maxPlateKg: 10 });
    // Low handles up: each hand on the far side's handle turns the bar over, its high handles underneath (`_trap-pull.ts`).
    const grasps = [graspProp("L", "bar", handles.grip_R, "neutral"), graspProp("R", "bar", handles.grip_L, "neutral")];
    const place = (frame: Frame) => carryPlumb(body, frame, loaded, grasps);
    /** How far the front kneecap sits behind the crossbar's back face: a parallel thigh reaches about as far as the bar does. */
    const kneeBehindBar = (frame: Frame) => {
      const state = place(frame);
      crossbar.copy(CROSSBAR).applyQuaternion(turn.fromArray(state.quat)).add(new Vector3(...state.pos));
      return crossbar.z - CROSSBAR_R - anchorPoint(body, frame, "kneeFront_L").z;
    };
    const top = {
      ...TRAP_TOP,
      "root.y": 0.9,
      "root.z": -0.12,
      "root.pitch": 4,
      "hip_L.flex": 30,
      "hip_R.flex": -18,
      "hip.abd": 4,
      "knee_L.flex": 12,
      "knee_R.flex": 20,
      "ankle_L.dorsi": 8,
      "ankle_R.dorsi": -20,
      "toes_R.ext": 45,
    };
    const checks: FormCheck[] = [
      {
        id: "rear-knee-taps",
        label: "Rear knee taps the ground",
        cue: "Allow your knees to bend as you lower your body in a controlled manner until you are able to tap the ground gently with the kneecap of your rear leg.",
        evaluate: ({ frames, bottom }) => {
          const gap = anchorPoint(body, frames[bottom], "kneeFront_R").y * 100;
          return { pass: gap >= -0.5 && gap <= 2.5, measured: `rear kneecap ${gap.toFixed(1)} cm off the ground at the bottom` };
        },
      },
      {
        id: "plates-clear",
        label: "Plates stay off the floor",
        cue: "Load weight plates with diameters that will permit you to descend until one knee lightly contacts the ground without the weight plates reaching the ground during your reps.",
        evaluate: (context) => {
          const low = Math.min(...context.frames.map((frame) => platesBottom(loaded, place(frame))));
          return { pass: low >= 0.005, measured: `plates' rims ${(low * 100).toFixed(1)} cm off the floor at their lowest` };
        },
      },
      {
        id: "front-thigh-parallel",
        label: "Front thigh near parallel",
        cue: "Tap the ground gently with the kneecap of your rear leg.",
        evaluate: ({ frames, bottom }) => {
          const above = thighAboveParallel(body, frames[bottom], "L") * 100;
          return { pass: Math.abs(above) <= 8, measured: `front hip ${above.toFixed(1)} cm above the knee at the bottom` };
        },
      },
      {
        id: "hips-level",
        label: "Hip bones stay level",
        cue: "Keep the top of your hip bones level with each other to the best of your ability, rather than letting the hip bone on the side of your back leg drop down.",
        evaluate: (context) => everyFrame(context, (frame) => Math.abs(pelvisTilt(body, frame)) * 100, 2, " cm between the hip joints"),
      },
      {
        id: "elbows-straight",
        label: "Arms hang straight",
        cue: "Firmly grasp the center of the parallel handles with your palms facing in toward each other.",
        evaluate: (context) =>
          everyFrame(context, (_, angles) => Math.max(deg(angles["elbow_L.flex"]), deg(angles["elbow_R.flex"])), 12, "° of elbow bend"),
      },
      solesPlanted("Continue keeping the entirety (heel, inside of forefoot, and outside of forefoot) of your front foot in contact with the ground.", ["L"]),
      {
        id: "knees-over-feet",
        label: "Knees stay over the feet",
        cue: "Keep your knees aligned with your feet rather than letting either knee cave inward relative to that side’s foot (when viewed from the front or the back).",
        evaluate: (context) =>
          everyFrame(context, (frame) => Math.max(...SIDES.map((side) => Math.abs(kneeOffFootLine(body, frame, side)))) * 100, 4, " cm off the foot line"),
      },
      checkNeutralNeck("As you keep your back flat, let your torso lean slightly forward to a degree that feels natural and comfortable to you."),
    ];
    return {
      hints: {
        start: top,
        end: {
          ...top,
          "root.y": 0.52,
          "root.z": -0.14,
          "root.pitch": 2,
          "hip_L.flex": 88,
          "hip_R.flex": 2,
          "knee_L.flex": 96,
          "knee_R.flex": 95,
          "ankle_L.dorsi": 18,
          "ankle_R.dorsi": -25,
          "toes_R.ext": 60,
        },
      },
      goals: [
        ...plantFoot(body, "L", new Vector3(FOOT_X, 0, FRONT_HEEL_Z), 0.1, 140),
        ...plantToe(body, "R", new Vector3(-FOOT_X, 0, REAR_BALL_Z), 0.05, 140),
        ...SIDES.flatMap((side) => [
          ...holdGrasp(body, grasps[side === "L" ? 0 : 1], ctx.live, { style: "neutral", weight: 80, align: 6, wrist: 1 }),
          angleWithin(body, `elbow_${side}.flex`, 2, 8, 60),
          within(({ frame }) => kneeOffFootLine(body, frame, side), -0.025, 0.025, 300),
        ]),
        within(({ frame }) => trunkLean(body, frame), 0, 8, 20),
        within(({ frame }) => kneeBehindBar(frame), 0.03, 0.3, 400),
        within(({ frame }) => pelvisTilt(body, frame), -0.01, 0.01, 300),
        within(({ frame }) => frame.pos[body.index.hip_L].z - frame.pos[body.index.hip_R].z, -0.02, 0.02, 300),
        within(({ frame }) => frame.pos[body.index.shoulder_L].z - frame.pos[body.index.shoulder_R].z, -0.02, 0.02, 300),
        within(({ frame }) => frame.pos[body.index.shoulder_L].y - frame.pos[body.index.shoulder_R].y, -0.01, 0.01, 300),
        lockAngle(body, "lumbar.twist", 0, 16),
        lockAngle(body, "thoracic.twist", 0, 16),
        lockAngle(body, "neck.twist", 0, 16),
        lockAngle(body, "neck.bend", 0, 16),
        lockAngle(body, "lumbar.flex", -4, 16),
        lockAngle(body, "thoracic.flex", -4, 14),
        lockAngle(body, "neck.flex", 0, 8),
      ],
      effort: true,
      keyGoals: {
        start: [angleWithin(body, "knee_L.flex", 5, 15, 60)],
        end: [
          within(({ frame }) => anchorPoint(body, frame, "kneeFront_R").y, 0.002, 0.015, 300),
          // Past 90° the front thigh folds into the drawn belly; level is as deep as the catalog asks.
          angleWithin(body, "hip_L.flex", 70, 90, 60),
        ],
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => -frame.pos[body.index.hip_L].y,
      ground: "heel_L",
      props: loaded.props,
      propState: (frame) => loaded.states(place(frame)),
      grasps,
      loads: [{ anchor: "grip_L", with: "grip_R", share: 1, grip: "hang" }],
      support: { kind: "standing", bars: [["grip_L", "grip_R"]] },
      required: [
        ...soleContacts(["L"]),
        { label: "Right forefoot", anchor: "forefoot_R", surfaceY: 0 },
        { label: "Right toes", anchor: "toe_R", surfaceY: 0 },
      ],
      checks,
      cameraHint: { view: "Side", azimuthDeg: 70, elevationDeg: 10, zoom: 1.1 },
    };
  },
});
