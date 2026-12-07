import { Vector3 } from "three";
import { SIDES, type Body, type Frame } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { carried, holdGrasp } from "../grasp";
import { handOnLever, leverLoad } from "../levers";
import { lungeMachine } from "../machines";
import { deg } from "../math";
import { checkFlatBack, checkJointRange, checkJointWithinAt, checkNeutralNeck, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, kneeOffFootLine, lockAngle, plantFootFlat, plantFootOnToeBreak, within } from "../solver";

const LOAD_KG = 40;
/** Feet about hip width apart side to side: the left on the fixed platform, the right's forefoot on the slider behind. */
const FOOT_X = 0.12;
const FRONT_HEEL_Z = 0.1;
const REAR_BALL_Z = -0.6;
/**
 * The slider's travel along its rail, solved with the pose as the one extra unknown: centred at the top, then free,
 * as the catalog lunges down "while letting your rear foot slide back".
 */
const SLIDER_START = 0;

const still = lungeMachine();
const pivot = still.pivots!.lever_L;
const bindHandle = still.handles!.handle_L.pos;

/** How far the left hip joint sits above the right one, in metres. */
const pelvisTilt = (body: Body, frame: Frame) => frame.pos[body.index.hip_L].y - frame.pos[body.index.hip_R].y;

const checks = (body: Body): FormCheck[] => [
  checkJointWithinAt(
    "front-knee-depth",
    "Front knee bends near 90°",
    "Lower your body by bending your knees until your front thigh is about parallel to the platform.",
    "knee_L.flex",
    "peak",
    75,
    110,
  ),
  checkJointWithinAt(
    "soft-front-knee",
    "Front knee soft at the top",
    "Drive through your front leg to stand upright as you extend (straighten) your knees and hips while keeping your chest up and back flat. Finish with a soft bend in your knees rather than fully straightening them.",
    "knee_L.flex",
    "start",
    3,
    20,
  ),
  checkJointRange("knee-range", "Front knee travels through the rep", "Lower your body by bending your knees.", "knee_L.flex", 60),
  {
    id: "elbows-straight",
    label: "Elbows straight on the handles",
    cue: "Firmly grasp the handles with straight elbows as your palms face in toward each other.",
    evaluate: (context) => everyFrame(context, (_, a) => Math.max(...SIDES.map((s) => deg(a[`elbow_${s}.flex`]))), 15, "° of elbow bend"),
  },
  {
    id: "hips-level",
    label: "Hips stay level",
    cue: "Keep your hips level rather than letting the side of your back leg drop.",
    evaluate: (context) => everyFrame(context, (frame) => Math.abs(pelvisTilt(body, frame)) * 100, 2.5, " cm between the hip joints"),
  },
  {
    id: "knees-over-feet",
    label: "Knees stay over the feet",
    cue: "Keep your knees aligned with your feet rather than letting either knee cave inward.",
    evaluate: (context) =>
      everyFrame(context, (frame) => Math.max(...SIDES.map((side) => Math.abs(kneeOffFootLine(body, frame, side)))) * 100, 4, " cm off the foot line"),
  },
  checkFlatBack("While keeping your lower back flat and chest up, sit your hips back and down while bending your knees."),
  checkNeutralNeck("Keep your chest up and your neck neutral."),
];

const stand = POSTURE_HINTS.standing;
const ARMS = { "shoulder.elev": 12, "shoulder.plane": 60, "shoulder.twist": 0, "elbow.flex": 4, "forearm.pron": 0, "clavicle.prot": 0, "clavicle.elev": 0 };

export const spec = composeExercise({
  id: "machine-lunge",
  catalogId: "3aa5c6f170d88078916ac251d8d975db",
  name: "Machine Lunge",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  laterality: "asymmetrical",
  // The levers are linked: the left hand's handle sets both, and the slider rides with the rear forefoot.
  machines: (body) => {
    const turn = handOnLever(body, still.grasp("L", "handle_L"), pivot, bindHandle);
    return lungeMachine({ drive: (frame, extras) => ({ liftDeg: -deg(turn(frame)), sliderTravel: extras[0] }) });
  },
  setup(body, ctx) {
    const machine = ctx.machine!;
    const front = machine.footplates!.front.surface;
    const slider = machine.footplates!.slider.surface;
    const grasps = SIDES.map((side) => machine.grasp(side, `handle_${side}`));
    const py = front.origin[1];
    const top = {
      ...stand,
      ...ARMS,
      "root.y": 0.9 + py,
      "root.z": -0.2,
      "root.pitch": 6,
      "hip_L.flex": 30,
      "hip_R.flex": -18,
      "hip.abd": 4,
      "knee_L.flex": 12,
      "knee_R.flex": 20,
      "ankle_L.dorsi": 8,
      "ankle_R.dorsi": -20,
      "toes_R.ext": 45,
    };
    return {
      hints: {
        start: top,
        end: {
          ...top,
          "root.y": 0.55 + py,
          "root.z": -0.24,
          "root.pitch": 14,
          "hip_L.flex": 95,
          "hip_R.flex": 2,
          "knee_L.flex": 92,
          "knee_R.flex": 95,
          "ankle_L.dorsi": 15,
          "ankle_R.dorsi": -25,
          "toes_R.ext": 60,
        },
      },
      extras: 1,
      extraStart: [SLIDER_START],
      goals: [
        ...plantFootFlat(body, "L", front, new Vector3(FOOT_X, py, FRONT_HEEL_Z), 0.05, 140),
        ...plantFootOnToeBreak(body, "R", slider, new Vector3(-FOOT_X, py, REAR_BALL_Z), 0, {
          weight: 140,
          carry: carried(machine.carrier("slider")!, ctx.live),
        }),
        ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { style: "neutral", weight: 120 })),
        ...SIDES.flatMap((side) => [
          angleWithin(body, `elbow_${side}.flex`, 5, 10, 60),
          lockAngle(body, `shoulder_${side}.elev`, 15, 30),
          lockAngle(body, `shoulder_${side}.plane`, 60, 10),
          lockAngle(body, `clavicle_${side}.prot`, 0, 30),
          within(({ frame }) => kneeOffFootLine(body, frame, side), -0.025, 0.025, 300),
        ]),
        // The slider only gives way backward: travelling forward it ran into the frame's middle cross-beam.
        within(({ q }) => q[body.dofCount], -0.3, SLIDER_START + 0.02, 400),
        within(({ frame }) => pelvisTilt(body, frame), -0.01, 0.01, 300),
        within(({ frame }) => frame.pos[body.index.hip_L].z - frame.pos[body.index.hip_R].z, -0.02, 0.02, 300),
        within(({ frame }) => frame.pos[body.index.shoulder_L].z - frame.pos[body.index.shoulder_R].z, -0.02, 0.02, 300),
        lockAngle(body, "lumbar.twist", 0, 16),
        lockAngle(body, "thoracic.twist", 0, 16),
        lockAngle(body, "lumbar.bend", 0, 20),
        lockAngle(body, "thoracic.bend", 0, 20),
        lockAngle(body, "lumbar.flex", -4, 24),
        lockAngle(body, "thoracic.flex", -4, 24),
        lockAngle(body, "neck.flex", 0, 8),
      ],
      effort: true,
      keyGoals: {
        start: [angleWithin(body, "knee_L.flex", 6, 14, 60), ({ q, push }) => push(40 * (q[body.dofCount] - SLIDER_START))],
        end: [lockAngle(body, "knee_L.flex", 92, 30)],
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => -frame.pos[body.index.hip_L].y,
      ground: "heel_L",
      grasps,
      // The linked levers fall back by turning positively about +X; each hand holds half the plates.
      loads: grasps.map((g) => leverLoad(g, 0.5, g.side === "L" ? pivot : still.pivots!.lever_R, 1, "hang")),
      support: { kind: "standing" },
      required: [
        { label: "Front heel", anchor: "heel_L", part: "lunge-machine.platform" },
        { label: "Front forefoot", anchor: "ballIn_L", part: "lunge-machine.platform" },
        { label: "Rear forefoot", anchor: "forefoot_R", part: "lunge-machine.slider" },
      ],
      checks: checks(body),
      cameraHint: { view: "Side", azimuthDeg: 82, elevationDeg: 6, zoom: 1.1 },
    };
  },
});
