import { Quaternion, Vector3 } from "three";
import { anchorPoint, SIDES, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { carryProp, graspProp } from "../grasp";
import { deg } from "../math";
import { cableAttachment, cableEyeAt, cableTether, dualAdjustablePulleyMachine, propHandles } from "../machines";
import { POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, plantFoot, within, type Goal } from "../solver";
import { checkControlledLowering, LIFT_FIRST } from "./_arms";
import { armsAlike, elbowBend, kneeBend, pelvisTilt, shinLean, soleContacts, spanOf, torsoLean } from "./_standing-cable";

const LOAD_KG = 8;
/** The machine sits this far behind the lifter: he steps forward until the cables run 30 to 45° back from his sides. */
const MACHINE_Z = -0.5;
const REST_CABLE = 0.5;
/** "Approximately hip width apart", one foot in front of the other. */
const STANCE_X = 0.11;
const FRONT_HEEL_Z = 0.05;
const BACK_HEEL_Z = -0.12;
/** "Mostly straight" wrists, in degrees either way. */
const WRIST_STRAIGHT = 20;

const handle = propHandles("prop-d-handle").grip;
const handles = { L: cableAttachment("handleL", "prop-d-handle"), R: cableAttachment("handleR", "prop-d-handle") };
const grasps = SIDES.map((side) => graspProp(side, `handle${side}`, handle));

const arm = new Vector3();
const toThorax = new Quaternion();

/** Where an upper arm points in the thorax's frame, as a unit vector: what "keep your upper arms stationary" holds. */
function upperArm(body: Body, frame: Frame, side: Side) {
  arm.subVectors(frame.pos[body.index[`elbow_${side}`]], frame.pos[body.index[`shoulder_${side}`]]).normalize();
  return arm.applyQuaternion(toThorax.copy(frame.rot[body.index.thoracic]).invert());
}

/** How far the straight arm points off its cable's line, in degrees. */
function armOffCable(body: Body, frame: Frame, side: Side, pulley: readonly number[]) {
  const hand = anchorPoint(body, frame, `grip_${side}`);
  const limb = hand.clone().sub(frame.pos[body.index[`shoulder_${side}`]]);
  return deg(limb.angleTo(new Vector3(pulley[0], pulley[1], pulley[2]).sub(hand)));
}

/** How far back of straight out to the side a cable runs from the hand, in degrees, seen from above. */
function cableAngle(body: Body, frame: Frame, side: Side, pulley: readonly number[]) {
  const hand = anchorPoint(body, frame, `grip_${side}`);
  const out = Math.abs(pulley[0] - hand.x);
  const back = hand.z - pulley[2];
  return deg(Math.atan2(back, out));
}

const thumb = new Vector3();
const pull = new Vector3();

function handleAcrossCable(body: Body, side: Side, pulley: readonly number[], weight: number): Goal {
  return ({ frame, push }) => {
    thumb.set(0, 0, 1).applyQuaternion(frame.rot[body.index[`wrist_${side}`]]);
    pull.set(pulley[0], pulley[1], pulley[2]).sub(anchorPoint(body, frame, `grip_${side}`)).normalize();
    push(weight * thumb.dot(pull));
  };
}

export const spec = composeExercise({
  id: "low-pulley-dual-cable-biceps-curl",
  catalogId: "1a15c6f170d8801d8700fbf97435a960",
  name: "Low Pulley Dual Cable Biceps Curl",
  defaultLoadKg: LOAD_KG,
  loadUnit: "perSide",
  machines: () =>
    dualAdjustablePulleyMachine({
      pulleyY: 0,
      pos: [0, 0, MACHINE_Z],
      restCable: REST_CABLE,
      handles: (_frame, _extras, propStates) => ({
        L: cableEyeAt(handles.L, propStates[0]),
        R: cableEyeAt(handles.R, propStates[1]),
      }),
    }),
  setup(body, ctx) {
    const machine = ctx.machine!;
    const pulleys = { L: machine.pulleys!.pulley_L.pos, R: machine.pulleys!.pulley_R.pos };
    const props = [handles.L, handles.R];
    const cables = SIDES.map((side) =>
      cableTether(`cable_${side}`, machine as unknown as Parameters<typeof cableTether>[1], `pulley_${side}`, handles[side], props),
    );
    const start: Record<Side, Vector3> = { L: new Vector3(), R: new Vector3() };
    const checks: FormCheck[] = [
      checkControlledLowering("While you do not have to perform an extremely slow lowering phase, avoid letting the cables abruptly yank the handles back in an uncontrolled manner."),
      {
        id: "cable-angle",
        label: "Cables run 30 to 45° back from the sides",
        cue: "Step forward while allowing your arms and palms to rotate in line with the resistance from the cables. Stop moving once the cables are angled diagonally by about 30-45 degrees.",
        evaluate: ({ body: b, frames, top }) => {
          const angles = SIDES.map((side) => cableAngle(b, frames[top], side, pulleys[side]));
          return {
            pass: angles.every((a) => a >= 25 && a <= 50),
            measured: `cables run ${angles.map((a) => a.toFixed(0)).join("° and ")}° back from straight out`,
          };
        },
      },
      {
        id: "staggered",
        label: "Staggered stance, hip width",
        cue: "While mildly bending your knees, adopt a staggered stance with one foot in front of the other as your feet are approximately hip width apart.",
        evaluate: ({ body: b, frames, angles, top }) => {
          const frame = frames[top];
          const gap = anchorPoint(b, frame, "heel_L").z - anchorPoint(b, frame, "heel_R").z;
          const width = anchorPoint(b, frame, "heel_L").x - anchorPoint(b, frame, "heel_R").x;
          const knees = SIDES.map((side) => deg(angles[top][`knee_${side}.flex`]));
          return {
            pass: gap >= 0.12 && width >= 0.15 && width <= 0.32 && knees.every((k) => k >= 4 && k <= 25),
            measured: `front heel ${(gap * 100).toFixed(0)} cm ahead, heels ${(width * 100).toFixed(0)} cm apart, knees ${knees.map((k) => k.toFixed(0)).join("/")}°`,
          };
        },
      },
      {
        id: "proud-chest",
        label: "Upright, shoulder blades back",
        cue: "As you are standing with an upright torso, pull your shoulder blades back together with a “proud chest” posture that lifts your chest slightly up toward the ceiling.",
        evaluate: (context) =>
          everyFrame(
            context,
            (frame, angles) =>
              Math.max(
                Math.abs(torsoLean(context.body, frame)) - 8,
                ...SIDES.map((side) => deg(angles[`clavicle_${side}.prot`]) + 3),
                0,
              ),
            0,
            "° outside an upright torso with the shoulder blades back",
          ),
      },
      {
        id: "shoulders-down",
        label: "Shoulders stay down",
        cue: "Pull your shoulder blades back together with a “proud chest” posture: back and down, not shrugged up toward the ears.",
        evaluate: (context) =>
          everyFrame(context, (_frame, angles) => Math.max(...SIDES.map((side) => deg(angles[`clavicle_${side}.elev`]))), 10, "° of shrug"),
      },
      {
        id: "arms-still",
        label: "Upper arms stay put",
        cue: "Bend your elbows to curl the handles upward, forward, and in toward each other. Keep your upper arms stationary as you avoid swinging them forward.",
        evaluate: (context) => {
          for (const side of SIDES) start[side].copy(upperArm(context.body, context.frames[context.top], side));
          const { hi } = spanOf(context, (frame) =>
            Math.max(...SIDES.map((side) => deg(upperArm(context.body, frame, side).angleTo(start[side])))),
          );
          return { pass: hi <= 10, measured: `upper arms turn up to ${hi.toFixed(0)}° from where they start` };
        },
      },
      {
        id: "full-curl",
        label: "Elbows fully bent",
        cue: "You should finish with your elbows fully bent as your forearms contact your biceps.",
        evaluate: ({ angles, bottom }) => {
          const elbow = Math.min(deg(angles[bottom]["elbow_L.flex"]), deg(angles[bottom]["elbow_R.flex"]));
          return { pass: elbow >= 130, measured: `elbows bend to ${elbow.toFixed(0)}°` };
        },
      },
      {
        id: "full-extension",
        label: "Elbows fully straighten",
        cue: "Finish the lowering phase with your elbows fully straightened.",
        evaluate: ({ angles, top }) => {
          const elbow = Math.max(deg(angles[top]["elbow_L.flex"]), deg(angles[top]["elbow_R.flex"]));
          return { pass: elbow <= 10, measured: `elbows ${elbow.toFixed(0)}° from straight at the bottom` };
        },
      },
      {
        id: "wrists-straight",
        label: "Wrists mostly straight",
        cue: "Your wrists should be mostly straight throughout the exercise.",
        evaluate: (context) =>
          everyFrame(
            context,
            (_frame, angles) =>
              Math.max(...SIDES.flatMap((side) => [Math.abs(deg(angles[`wrist_${side}.flex`])), Math.abs(deg(angles[`wrist_${side}.dev`]))])),
            WRIST_STRAIGHT,
            "° of wrist bend",
          ),
      },
    ];
    const hang = {
      ...POSTURE_HINTS.standing,
      "knee.flex": 10,
      "clavicle.prot": -8,
      "shoulder.elev": 30,
      "shoulder.plane": -20,
      "shoulder.twist": -10,
      "elbow.flex": 5,
      "forearm.pron": -75,
      "wrist.flex": 0,
      "wrist.dev": 0,
    };
    return {
      hints: {
        start: hang,
        end: { ...hang, "elbow.flex": 135 },
      },
      goals: [
        ...plantFoot(body, "L", new Vector3(STANCE_X, 0, FRONT_HEEL_Z), 0.1, 400),
        ...plantFoot(body, "R", new Vector3(-STANCE_X, 0, BACK_HEEL_Z), 0.1, 400),
        armsAlike(60),
        within(({ frame }) => torsoLean(body, frame), -5, 5, 4),
        ...SIDES.flatMap((side) => [
          angleWithin(body, `knee_${side}.flex`, 6, 20, 60),
          // A straight elbow rests on bone; the cable doesn't bend it backward.
          angleWithin(body, `elbow_${side}.flex`, 2, 150, 150),
          angleWithin(body, `forearm_${side}.pron`, -85, -55, 80),
          angleWithin(body, `wrist_${side}.flex`, -WRIST_STRAIGHT + 5, WRIST_STRAIGHT - 5, 80),
          angleWithin(body, `wrist_${side}.dev`, -WRIST_STRAIGHT + 5, WRIST_STRAIGHT - 5, 80),
          // The handle swings until its bar lies across the cable, and the hand turns with it: "allowing your arms
          // and palms to rotate in line with the resistance".
          handleAcrossCable(body, side, pulleys[side], 60),
          // Upper arms near the sides, a little out and back so the elbows point toward the stations, and held there.
          angleWithin(body, `shoulder_${side}.elev`, 20, 42, 150),
          angleWithin(body, `shoulder_${side}.plane`, -50, -10, 150),
          angleWithin(body, `shoulder_${side}.twist`, -40, 40, 40),
          // The handles pass outside the thighs.
          within(({ frame }) => {
            const s = side === "L" ? 1 : -1;
            return s * (anchorPoint(body, frame, `grip_${side}`).x - anchorPoint(body, frame, `thighOuter_${side}`).x);
          }, 0.06, 1, 300),
          // "Pull your shoulder blades back together", and down: the proud chest isn't a shrug.
          angleWithin(body, `clavicle_${side}.prot`, -20, -6, 60),
          angleWithin(body, `clavicle_${side}.elev`, -4, 8, 60),
        ]),
        lockAngle(body, "lumbar.flex", -3, 60),
        lockAngle(body, "thoracic.flex", -4, 60),
        lockAngle(body, "lumbar.bend", 0, 60),
        lockAngle(body, "thoracic.bend", 0, 60),
        // The staggered stance turns the pelvis a little; the spine shares the turn back to square.
        angleWithin(body, "lumbar.twist", -6, 6, 40),
        lockAngle(body, "neck.flex", 0, 8),
        lockAngle(body, "neck.twist", 0, 20),
      ],
      effort: true,
      steady: [
        (frame) => torsoLean(body, frame),
        (frame) => pelvisTilt(body, frame),
        (frame) => kneeBend(body, frame),
        (frame) => shinLean(body, frame),
        (frame) => upperArm(body, frame, "L").x,
        (frame) => upperArm(body, frame, "L").z,
        (frame) => upperArm(body, frame, "R").x,
        (frame) => upperArm(body, frame, "R").z,
      ],
      keyGoals: {
        start: [
          ...SIDES.map((side) => angleWithin(body, `elbow_${side}.flex`, 3, 8, 150)),
          ...SIDES.map((side) => within(({ frame }) => cableAngle(body, frame, side, pulleys[side]), 33, 42, 4)),
          // "Allowing your arms and palms to rotate in line with the resistance from the cables."
          ...SIDES.map((side) => within(({ frame }) => armOffCable(body, frame, side, pulleys[side]), 0, 4, 4)),
        ],
        end: SIDES.map((side) => angleWithin(body, `elbow_${side}.flex`, 132, 145, 150)),
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => elbowBend(body, frame, "L"),
      ground: "heel_L",
      props,
      propState: (frame) => SIDES.map((side, i) => carryProp(body, frame, props[i], [grasps[i]], { toward: pulleys[side] })),
      grasps,
      tethers: cables.map((cable) => cable.def),
      tetherState: (frame, extras, propStates) => cables.map((cable) => cable.state(frame, extras, propStates)),
      loads: SIDES.map((side) => ({
        anchor: `grip_${side}`,
        share: 1,
        grip: "hang" as const,
        pulley: [pulleys[side][0], pulleys[side][1], pulleys[side][2]] as [number, number, number],
        rest: REST_CABLE,
      })),
      support: { kind: "standing", stance: "staggered" },
      tempo: LIFT_FIRST,
      phaseLabels: ["Curl", "Top", "Lower", "Bottom"],
      required: soleContacts(),
      checks,
      cameraHint: { view: "Front", azimuthDeg: -20, elevationDeg: 8, zoom: 1.1 },
    };
  },
});
