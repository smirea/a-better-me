import { Vector3 } from "three";
import { anchorPoint, SIDES, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { carryProp, graspProp, holdGrasp } from "../grasp";
import { deg } from "../math";
import { cableAttachment, cableEye, cableEyeAt, cableTether, propHandles, singleCableTowerMachine } from "../machines";
import { checkFlatBack, plantBothFeet, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, within } from "../solver";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

const LOAD_KG = 15;
/** Shoulder-width heels, this far either side of the midline. */
const STANCE_X = 0.17;
const HEEL_Z = -0.06;
/** The tower stands behind the lifter, its lowest pulley centred between the heels and a step behind them. */
const TOWER_Z = -0.52;
const PULLEY_Y = 0.2;
/** How far the bar's eye rides from the line between the hands. */
const EYE = new Vector3(...cableEye("prop-straight-bar")).length();
/** Half the grip width: a near shoulder-width overhand grip on the bar's knurl. */
const GRIP = 0.17;
/** Cable paid out with the stack on its pin: the arms hang with the stack already lifted, as the setup asks. */
const REST_CABLE = 0.4;

// The catalog allows a rope or a straight bar: the bar holds the cable's line back between the legs with the wrists
// straight.
const bar = cableAttachment("bar", "prop-straight-bar");
const handles = propHandles("prop-straight-bar");

const torsoUp = new Vector3();
/** How far the torso leans forward from upright, in degrees. */
function torsoLean(body: Body, frame: Frame) {
  torsoUp.set(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(Math.atan2(torsoUp.z, torsoUp.y));
}

/** The arm's angle above straight down, seen from the side, in degrees: 90 points straight ahead. */
function armRaise(body: Body, frame: Frame, side: Side) {
  const shoulder = frame.pos[body.index[`shoulder_${side}`]];
  const grip = anchorPoint(body, frame, `grip_${side}`);
  return deg(Math.atan2(grip.z - shoulder.z, shoulder.y - grip.y));
}

/** How far the grip sits in front of the thigh's front, in metres. */
function aheadOfThigh(body: Body, frame: Frame, side: Side) {
  return anchorPoint(body, frame, `grip_${side}`).z - anchorPoint(body, frame, `thighFront_${side}`).z;
}

const checks: FormCheck[] = [
  {
    id: "elbows-straight",
    label: "Elbows stay straight",
    cue: "While keeping your elbows straight, sweep your arms forward and upward in an arcing manner until your arms are approximately parallel to the ground, outstretched in front of you.",
    evaluate: (context) =>
      everyFrame(context, (_, a) => Math.max(deg(a["elbow_L.flex"]), deg(a["elbow_R.flex"])), 15, "° of elbow bend"),
  },
  {
    id: "arms-level",
    label: "Arms reach parallel to the ground",
    cue: "Sweep your arms forward and upward in an arcing manner until your arms are approximately parallel to the ground, outstretched in front of you.",
    evaluate: ({ body, frames, bottom }) => {
      const raise = SIDES.map((side) => armRaise(body, frames[bottom], side));
      const worst = Math.max(...raise.map((r) => Math.abs(r - 90)));
      return {
        pass: worst <= 12,
        measured: `arms finish ${raise.map((r) => r.toFixed(0)).join("° and ")}° above straight down`,
      };
    },
  },
  {
    id: "arms-down",
    label: "Arms finish pointing down, hands in front of the legs",
    cue: "You should finish with your arms pointing down toward the ground with your hands just in front of your legs.",
    evaluate: ({ body, frames, top }) => {
      const raise = Math.max(...SIDES.map((side) => armRaise(body, frames[top], side)));
      const ahead = SIDES.map((side) => aheadOfThigh(body, frames[top], side) * 100);
      return {
        pass: raise <= 25 && Math.min(...ahead) >= 0 && Math.max(...ahead) <= 12,
        measured: `arms ${raise.toFixed(0)}° off straight down, hands ${ahead.map((a) => a.toFixed(1)).join(" and ")} cm in front of the thighs`,
      };
    },
  },
  {
    id: "torso-still",
    label: "Torso stays still",
    cue: "While your arm moves from motion at your shoulders, your legs and torso should remain stationary throughout your set.",
    evaluate: (context) => {
      const start = torsoLean(context.body, context.frames[context.top]);
      return everyFrame(context, (frame) => Math.abs(torsoLean(context.body, frame) - start), 4, "° of torso sway");
    },
  },
  {
    id: "legs-still",
    label: "Legs stay still",
    cue: "While your arm moves from motion at your shoulders, your legs and torso should remain stationary throughout your set.",
    evaluate: (context) => {
      const start = context.angles[context.top];
      return everyFrame(
        context,
        (_, a) =>
          Math.max(
            ...SIDES.flatMap((side) => [`knee_${side}.flex`, `hip_${side}.flex`].map((key) => Math.abs(deg(a[key] - start[key])))),
          ),
        4,
        "° of knee or hip movement",
      );
    },
  },
  {
    id: "mild-lean",
    label: "Very mild forward lean, knees barely bent",
    cue: "For additional stability, sit your buttocks slightly backward to adopt a very mild forward torso lean. While performing a very small hip hinge motion that results in your knees barely bending, keep your chest up and lower back near a neutral position.",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame, a) => {
          const lean = torsoLean(context.body, frame);
          const knee = Math.max(deg(a["knee_L.flex"]), deg(a["knee_R.flex"]));
          return Math.max(0, 2 - lean, lean - 15, 2 - knee, knee - 15);
        },
        0,
        "° outside a very mild lean with barely bent knees",
      ),
  },
  {
    id: "wrists-straight",
    label: "Wrists stay mostly straight",
    cue: "Squat down and firmly grasp the attachment with both hands as your wrists are mostly straight.",
    evaluate: (context) =>
      everyFrame(
        context,
        (_, a) => Math.max(...SIDES.flatMap((side) => [`wrist_${side}.flex`, `wrist_${side}.dev`].map((key) => Math.abs(deg(a[key]))))),
        15,
        "° of wrist bend",
      ),
  },
  checkFlatBack(
    "While performing a very small hip hinge motion that results in your knees barely bending, keep your chest up and lower back near a neutral position, like when you are normally standing upright.",
    6,
  ),
  {
    id: "feet-flat",
    label: "Feet stay flat",
    cue: "In a shoulder width stance, stand with the cable station directly behind your back as the attachment is just in front of your feet, and the pulley is centered between your feet.",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) =>
          Math.max(
            ...SIDES.flatMap((side) =>
              ["heel", "ballIn", "ballOut", "toe"].map((part) => Math.abs(anchorPoint(context.body, frame, `${part}_${side}`).y)),
            ),
          ) * 1000,
        12,
        " mm off the floor",
      ),
  },
];

export const spec = composeExercise({
  id: "cable-front-raise",
  catalogId: "2965c6f170d880fcbe4ef2971006df0a",
  name: "Cable Front Raise",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  machines: () =>
    singleCableTowerMachine({
      pos: [0, 0, TOWER_Z],
      yawDeg: 180,
      pulleyY: PULLEY_Y,
      restCable: REST_CABLE,
      handle: (_frame, _extras, propStates) => cableEyeAt(bar, propStates[0]),
    }),
  setup(body, ctx) {
    const machine = ctx.machine!;
    const p = machine.pulleys!.pulley.pos;
    const pulley: [number, number, number] = [p[0], p[1], p[2]];
    const gL = graspProp("L", "bar", handles.grip);
    const gR = graspProp("R", "bar", handles.grip);
    const grasps = [gL, gR];
    const cable = cableTether("cable", machine as unknown as Parameters<typeof cableTether>[1], "pulley", bar, [bar]);
    const s = POSTURE_HINTS.standing;
    const down = {
      ...s,
      "root.pitch": 6,
      "hip.flex": 10,
      "knee.flex": 7,
      "ankle.dorsi": 3,
      "lumbar.flex": -2,
      "thoracic.flex": -2,
      "shoulder.elev": 12,
      "shoulder.plane": 80,
      "shoulder.twist": 0,
      "elbow.flex": 4,
      "forearm.pron": 80,
      "wrist.flex": 0,
    };
    return {
      hints: {
        start: down,
        end: { ...down, "shoulder.elev": 92, "shoulder.plane": 86, "clavicle.elev": 10 },
      },
      goals: [
        ...plantBothFeet(body, STANCE_X, HEEL_Z, 0.15, 0, 140),
        mirrored(body, 40),
        ...SIDES.flatMap((side) => [
          angleWithin(body, `elbow_${side}.flex`, 3, 10, 60),
          angleWithin(body, `knee_${side}.flex`, 4, 12, 60),
          angleWithin(body, `wrist_${side}.flex`, -12, 12, 60),
          angleWithin(body, `wrist_${side}.dev`, -12, 12, 60),
        ]),
        within(({ frame }) => torsoLean(body, frame), 3, 12, 6),
        ...holdGrasp(body, gL, ctx.live, { style: "overhand", weight: 90, align: 16, wrist: 1, at: GRIP }),
        ...holdGrasp(body, gR, ctx.live, { style: "overhand", weight: 90, align: 16, wrist: 1, at: -GRIP }),
        lockAngle(body, "lumbar.flex", -2, 22),
        lockAngle(body, "thoracic.flex", -2, 20),
        lockAngle(body, "neck.flex", 0, 8),
      ],
      effort: true,
      steady: [
        (frame) => torsoLean(body, frame) / 57,
        (frame) => frame.pos[body.index.knee_L].z,
      ],
      keyGoals: {
        start: SIDES.flatMap((side) => [
          within(({ frame }) => aheadOfThigh(body, frame, side), 0.03, 0.1, 300),
          within(({ frame }) => armRaise(body, frame, side) / 57, 0, 0.3, 200),
        ]),
        end: SIDES.map((side) => within(({ frame }) => armRaise(body, frame, side) / 57, 85 / 57, 95 / 57, 300)),
      },
      tempo: hypertrophyTempo("toEnd"),
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => anchorPoint(body, frame, "grip_L").y,
      ground: "heel_L",
      props: [bar],
      propState: (frame) => [carryProp(body, frame, bar, grasps, { toward: pulley })],
      grasps,
      tethers: [cable.def],
      tetherState: (frame, extras, propStates) => [cable.state(frame, extras, propStates)],
      // A 2:1 pulley: the hand feels the pinned weight times the cable's travel ratio.
      loads: [{ anchor: "grip_L", with: "grip_R", share: machine.pulleys!.pulley.travelRatio ?? 1, grip: "hang", pulley, eye: EYE, rest: REST_CABLE }],
      support: { kind: "standing" },
      required: SIDES.flatMap((side) =>
        (["heel", "ballIn", "ballOut", "toe"] as const).map((part) => ({
          label: `${side === "L" ? "Left" : "Right"} ${part}`,
          anchor: `${part}_${side}`,
          surfaceY: 0,
        })),
      ),
      checks: [...checks, checkControlledLowering("While you do not need to perform an extremely slow lowering phase, avoid letting the cable’s resistance abruptly yank your arms downward.", "toEnd")],
      cameraHint: { view: "Angle", azimuthDeg: -62, elevationDeg: 10 },
    };
  },
});
