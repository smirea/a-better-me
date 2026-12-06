import { Vector3 } from "three";
import { anchorPoint, SIDES, sideSign, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { carryProp, graspProp, holdGrasp } from "../grasp";
import { deg } from "../math";
import { cableAttachment, cableEyeAt, cableTether, dualAdjustablePulleyMachine, propHandles } from "../machines";
import { checkFlatBack, plantBothFeet, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, within, type Goal } from "../solver";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

const LOAD_KG = 5;
/** A little above shoulder height. */
const PULLEY_Y = 1.5;
/**
 * The lifter faces the machine, its pulleys a little in front of him so the crossed cables run in front of the
 * chest. Turned to face him, the machine's left column stands on his right.
 */
const MACHINE_Z = 0.9;
const REST_CABLE = 0.4;
const STANCE_X = 0.12;

/** Each hand holds the ball on the far column's cable, which with the machine turned is the column named for that hand. */
const balls = { L: cableAttachment("ballL", "prop-cable-ball"), R: cableAttachment("ballR", "prop-cable-ball") };
const ball = propHandles("prop-cable-ball").grip;
const props = [balls.L, balls.R];

const torsoUp = new Vector3();
/** How far the torso tips from upright, any way, in degrees. */
function torsoTilt(body: Body, frame: Frame) {
  torsoUp.set(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(Math.acos(Math.min(1, torsoUp.y)));
}

const arm = new Vector3();
/** How far an upper arm points in front of (positive) or behind the chest's side line, in degrees, seen from above. */
function armForward(body: Body, frame: Frame, side: Side) {
  arm
    .subVectors(frame.pos[body.index[`elbow_${side}`]], frame.pos[body.index[`shoulder_${side}`]])
    .applyQuaternion(frame.rot[body.index.thoracic].clone().invert());
  return deg(Math.atan2(arm.z, sideSign(side) * arm.x));
}

/** How far an upper arm is raised from hanging, in degrees. */
function armRaise(body: Body, frame: Frame, side: Side) {
  arm.subVectors(frame.pos[body.index[`elbow_${side}`]], frame.pos[body.index[`shoulder_${side}`]]).normalize();
  return deg(Math.acos(Math.max(-1, Math.min(1, -arm.y))));
}

const hand = new Vector3();
/** Where a hand sits from the middle of the chest, in the chest's frame. */
function handFromChest(body: Body, frame: Frame, side: Side) {
  return hand
    .subVectors(anchorPoint(body, frame, `grip_${side}`), frame.pos[body.index.thoracic])
    .applyQuaternion(frame.rot[body.index.thoracic].clone().invert());
}

/** How far each hand has crossed past the midline to the other side, in metres: positive once the arms form an X. */
function crossed(body: Body, frame: Frame, side: Side) {
  return -sideSign(side) * handFromChest(body, frame, side).x;
}

const palm = new Vector3();
/** How far a palm faces down, as the cosine of its angle from straight down. */
function palmDown(body: Body, frame: Frame, side: Side) {
  return -palm.set(-sideSign(side), 0, 0).applyQuaternion(frame.rot[body.index[`wrist_${side}`]]).y;
}

const gripL = new Vector3();
const gripR = new Vector3();
/** While the hands pass each other, the left one rides over the right, as the crossed arms of the X do. */
function leftOverRight(body: Body, weight: number): Goal {
  return ({ frame, push }) => {
    anchorPoint(body, frame, "grip_L", gripL);
    anchorPoint(body, frame, "grip_R", gripR);
    const near = Math.max(0, 1 - Math.abs(gripL.x - gripR.x) / 0.3);
    push(weight * near * Math.max(0, 0.1 - (gripL.y - gripR.y)));
  };
}

const checks: FormCheck[] = [
  {
    id: "elbows-slight",
    label: "Elbows stay slightly bent",
    cue: "Maintain slightly bent elbows throughout your set.",
    evaluate: (context) =>
      everyFrame(
        context,
        (_, a) =>
          Math.max(
            ...SIDES.map((side) => {
              const bend = deg(a[`elbow_${side}.flex`]);
              return Math.max(0, 4 - bend, bend - 30);
            }),
          ),
        0,
        "° outside a slight elbow bend",
      ),
  },
  {
    id: "x-shape",
    label: "Arms start crossed in an X in front of the torso",
    cue: "Return to being centered between the cables with your arms crossed in front of your torso, with slightly bent elbows, as the cable stacks are situated a little in front of you. In this position, your arms should resemble an “X-shape” with each other.",
    evaluate: ({ body, frames, top }) => {
      const cross = Math.min(...SIDES.map((side) => crossed(body, frames[top], side))) * 100;
      const ahead = Math.min(...SIDES.map((side) => handFromChest(body, frames[top], side).z)) * 100;
      return {
        pass: cross >= 3 && ahead >= 30,
        measured: `hands cross ${cross.toFixed(0)} cm past the midline, ${ahead.toFixed(0)} cm in front of the chest`,
      };
    },
  },
  {
    id: "t-shape",
    label: "Arms finish in a T",
    cue: "Pull your arms out and away from each other as you move your arms backward until they form a “T-shape” with your torso.",
    evaluate: ({ body, frames, bottom }) => {
      const raise = SIDES.map((side) => armRaise(body, frames[bottom], side));
      const forward = SIDES.map((side) => armForward(body, frames[bottom], side));
      const pass = raise.every((r) => r >= 75 && r <= 100) && forward.every((f) => Math.abs(f) <= 15);
      return {
        pass,
        measured: `upper arms ${Math.min(...raise).toFixed(0)}° up from hanging and ${Math.max(...forward.map(Math.abs)).toFixed(0)}° off the chest's side line`,
      };
    },
  },
  {
    id: "arms-level",
    label: "Arms stay about parallel to the ground",
    cue: "Take a step backward, raise your arms in front of you until they are approximately parallel with the ground, and side step toward one cable.",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) => Math.max(...SIDES.map((side) => Math.abs(armRaise(context.body, frame, side) - 88))),
        18,
        "° off level",
      ),
  },
  {
    id: "overhand",
    label: "Overhand grip, palms down",
    cue: "Reach across your body with your arm that is opposite to the cable to grasp the ball at the end of the cable with an overhand grip as your palm is facing down.",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) =>
          Math.max(
            ...SIDES.map((side) => deg(Math.acos(Math.max(-1, Math.min(1, palmDown(context.body, frame, side)))))),
          ),
        40,
        "° off palm down",
      ),
  },
  {
    id: "upright",
    label: "Stands upright",
    cue: "After standing centered between the cables with your sides facing the cable stacks, take a step backward.",
    evaluate: (context) => everyFrame(context, (frame) => torsoTilt(context.body, frame), 8, "° of torso tilt"),
  },
  checkFlatBack("After standing centered between the cables with your sides facing the cable stacks, take a step backward.", 8),
  {
    id: "feet-flat",
    label: "Feet stay flat",
    cue: "After standing centered between the cables with your sides facing the cable stacks, take a step backward.",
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
  id: "overhand-grip-cable-rear-delt-fly",
  catalogId: "1af5c6f170d88005b6e9e40539c4bb11",
  name: "Overhand Grip Cable Rear Delt Fly",
  defaultLoadKg: LOAD_KG,
  loadUnit: "perSide",
  machines: () =>
    dualAdjustablePulleyMachine({
      pos: [0, 0, MACHINE_Z],
      yawDeg: 180,
      pulleyY: PULLEY_Y,
      restCable: REST_CABLE,
      handles: (_frame, _extras, propStates) => ({
        L: cableEyeAt(balls.L, propStates[0]),
        R: cableEyeAt(balls.R, propStates[1]),
      }),
    }),
  setup(body, ctx) {
    const machine = ctx.machine!;
    const pulley = (side: Side): [number, number, number] => {
      const p = machine.pulleys![`pulley_${side}`].pos;
      return [p[0], p[1], p[2]];
    };
    const grasps = SIDES.map((side) => graspProp(side, `ball${side}`, ball));
    const cables = SIDES.map((side) =>
      cableTether(`cable${side}`, machine as unknown as Parameters<typeof cableTether>[1], `pulley_${side}`, balls[side], props),
    );
    const s = POSTURE_HINTS.standing;
    const crossedArms = {
      ...s,
      "hip.flex": 4,
      "knee.flex": 6,
      "lumbar.flex": -2,
      "thoracic.flex": -2,
      "clavicle.prot": 10,
      "clavicle.elev": 10,
      "shoulder.elev": 88,
      "shoulder.plane": 110,
      "shoulder.twist": 0,
      "elbow.flex": 15,
      "forearm.pron": 80,
      "wrist.flex": 0,
    };
    return {
      hints: {
        start: crossedArms,
        end: { ...crossedArms, "clavicle.prot": -12, "shoulder.plane": 0 },
      },
      goals: [
        ...plantBothFeet(body, STANCE_X, -0.05, 0.15, 0, 300),
        // Mirrored only loosely: an X has one arm crossing over the other.
        mirrored(body, 30),
        ...SIDES.flatMap((side) => [
          angleWithin(body, `elbow_${side}.flex`, 8, 22, 100),
          angleWithin(body, `knee_${side}.flex`, 3, 12, 60),
          angleWithin(body, `wrist_${side}.flex`, -12, 12, 60),
          angleWithin(body, `wrist_${side}.dev`, -12, 12, 60),
          within(({ frame }) => armRaise(body, frame, side) / 57, 78 / 57, 96 / 57, 300),
          within(({ frame }) => palmDown(body, frame, side), 0.85, 1, 200),
          ...holdGrasp(body, grasps[side === "L" ? 0 : 1], ctx.live, { weight: 90, align: 0, wrist: 1 }),
        ]),
        within(({ frame }) => torsoTilt(body, frame) / 57, 0, 5 / 57, 300),
        leftOverRight(body, 300),
        lockAngle(body, "lumbar.flex", -2, 60),
        lockAngle(body, "thoracic.flex", -2, 60),
        lockAngle(body, "neck.flex", 0, 8),
      ],
      effort: true,
      steady: SIDES.map((side) => (frame: Frame) => frame.pos[body.index[`elbow_${side}`]].y),
      keyGoals: {
        start: [
          ...SIDES.flatMap((side) => [
            within(({ frame }) => crossed(body, frame, side), 0.05, 0.12, 300),
            within(({ frame }) => handFromChest(body, frame, side).z, 0.4, 0.6, 300),
          ]),
          // The left forearm crosses over the right.
          within(({ frame }) => anchorPoint(body, frame, "grip_L").y - anchorPoint(body, frame, "grip_R").y, 0.1, 0.13, 300),
        ],
        end: SIDES.map((side) => within(({ frame }) => armForward(body, frame, side) / 57, -8 / 57, 8 / 57, 300)),
      },
      tempo: hypertrophyTempo("toEnd"),
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => -(armForward(body, frame, "L") + armForward(body, frame, "R")),
      ground: "heel_L",
      props,
      propState: (frame) => SIDES.map((side, i) => carryProp(body, frame, props[i], [grasps[i]], { toward: pulley(side) })),
      grasps,
      tethers: cables.map((cable) => cable.def),
      tetherState: (frame, extras, propStates) => cables.map((cable) => cable.state(frame, extras, propStates)),
      // A 2:1 pulley: the hand feels the pinned weight times the cable's travel ratio.
      loads: SIDES.map((side) => ({
        anchor: `grip_${side}`,
        share: machine.pulleys![`pulley_${side}`].travelRatio ?? 1,
        grip: "hang" as const,
        pulley: pulley(side),
        rest: REST_CABLE,
      })),
      support: { kind: "standing" },
      waivers: [
        {
          rule: "asymmetric-path",
          reason:
            "The arms start crossed, one over the other: \"Return to being centered between the cables with your arms crossed in front of your torso\".",
        },
      ],
      required: SIDES.flatMap((side) =>
        (["heel", "ballIn", "ballOut", "toe"] as const).map((part) => ({
          label: `${side === "L" ? "Left" : "Right"} ${part}`,
          anchor: `${part}_${side}`,
          surfaceY: 0,
        })),
      ),
      checks: [...checks, checkControlledLowering("Reverse the motion by bringing your arms inward and toward each other in a controlled manner until your arms have crossed and returned to their starting position.", "toEnd")],
      // From behind, between the turned machine's columns: the angled view looks through a column and its stack.
      cameraHint: { view: "Back", azimuthDeg: -150, elevationDeg: 12 },
    };
  },
});
