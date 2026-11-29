import { Vector3 } from "three";
import { anchorPoint, SIDES, sideSign, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { carryProp, graspProp, holdGrasp } from "../grasp";
import { deg } from "../math";
import { cableAttachment, cableCrossoverMachine, cableEyeAt, cableTether, propHandles } from "../machines";
import { checkFlatBack, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { checkControlledLowering } from "./_tempo";
import { pelvisTilt, torsoLean } from "./_standing-cable";
import { angleWithin, lockAngle, mirrored, plantFoot, within } from "../solver";

const LOAD_KG = 10;
/** Lower-chest height. */
const PULLEY_Y = 1.25;
/**
 * A crossover, the catalog's first choice: from a compact functional trainer's columns the cables at the finish run
 * back in the plane of the arms and through them. The lifter stands well in front of the pulley line, so the
 * spread hands are ahead of the pulleys and the cables pull the arms back as well as out, which is the stretch the
 * cue wants loaded.
 */
const MACHINE_Z = -0.65;
const REST_CABLE = 0.25;
/** Hip-width feet, the left a short step ahead of the right. */
const FEET_X = 0.11;
const FRONT_HEEL_Z = 0.12;
const BACK_HEEL_Z = -0.2;

const handles = { L: cableAttachment("handleL", "prop-d-handle"), R: cableAttachment("handleR", "prop-d-handle") };
const grip = propHandles("prop-d-handle").grip;
const props = [handles.L, handles.R];

const torsoUp = new Vector3();
/** How far the torso tips from upright, any way, in degrees. */
function torsoTilt(body: Body, frame: Frame) {
  torsoUp.set(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(Math.acos(Math.min(1, torsoUp.y)));
}

const arm = new Vector3();
/** How far an upper arm points behind (negative) or in front of the chest's side line, in degrees, seen from above. */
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

const handGap = (body: Body, frame: Frame) =>
  anchorPoint(body, frame, "grip_L").distanceTo(anchorPoint(body, frame, "grip_R"));

/** How far the hands sit above (positive) or below the shoulders, in metres. */
function handsOverShoulders(body: Body, frame: Frame) {
  return (
    (anchorPoint(body, frame, "grip_L").y +
      anchorPoint(body, frame, "grip_R").y -
      frame.pos[body.index.shoulder_L].y -
      frame.pos[body.index.shoulder_R].y) /
    2
  );
}

/** How far the hands reach in front of the shoulders, in the chest's frame, in metres. */
function handsAhead(body: Body, frame: Frame) {
  const turn = frame.rot[body.index.thoracic].clone().invert();
  let sum = 0;
  for (const side of SIDES) {
    arm.subVectors(anchorPoint(body, frame, `grip_${side}`), frame.pos[body.index[`shoulder_${side}`]]).applyQuaternion(turn);
    sum += arm.z;
  }
  return sum / 2;
}

const thumb = new Vector3();
/** How far a thumb points up, as the cosine of its angle from vertical. */
function thumbUp(body: Body, frame: Frame, side: Side) {
  return thumb.set(0, 0, 1).applyQuaternion(frame.rot[body.index[`wrist_${side}`]]).y;
}

const palmDir = new Vector3();
/** How far a palm faces forward, as the cosine of its angle from straight ahead. */
function palmForward(body: Body, frame: Frame, side: Side) {
  return palmDir.set(-sideSign(side), 0, 0).applyQuaternion(frame.rot[body.index[`wrist_${side}`]]).z;
}

const hand = new Vector3();
/** Where a hand sits from the middle of the chest, in the chest's frame. */
function handFromChest(body: Body, frame: Frame, side: Side) {
  return hand
    .subVectors(anchorPoint(body, frame, `grip_${side}`), frame.pos[body.index.thoracic])
    .applyQuaternion(frame.rot[body.index.thoracic].clone().invert());
}

const elbowAt = new Vector3();
/** How far an elbow sits out beyond its hand, across the chest, in metres: positive in a barrel hug. */
function elbowOutsideHand(body: Body, frame: Frame, side: Side) {
  const turn = frame.rot[body.index.thoracic].clone().invert();
  elbowAt.subVectors(frame.pos[body.index[`elbow_${side}`]], frame.pos[body.index.thoracic]).applyQuaternion(turn);
  return sideSign(side) * (elbowAt.x - handFromChest(body, frame, side).x);
}

const upper = new Vector3();
const lower = new Vector3();
/**
 * Which way the elbow bends the forearm, seen from above: positive when the forearm turns forward and in from the
 * line of the upper arm, as it does round a barrel; negative when it bends back.
 */
function bendsForward(body: Body, frame: Frame, side: Side) {
  upper.subVectors(frame.pos[body.index[`elbow_${side}`]], frame.pos[body.index[`shoulder_${side}`]]).normalize();
  lower.subVectors(frame.pos[body.index[`wrist_${side}`]], frame.pos[body.index[`elbow_${side}`]]).normalize();
  return -sideSign(side) * upper.cross(lower).y;
}

const checks: FormCheck[] = [
  checkControlledLowering(
    "Reverse the movement by allowing your hands to spread apart from each other in a controlled manner as they move backward and out away from your sides in line with the resistance from the cables",
    "toEnd",
  ),
  {
    id: "elbows-mild",
    label: "Elbows stay mildly bent",
    cue: "While keeping your elbows mildly bent, pull your hands in toward each and forward in an arcing motion until they are close to touching with your arms out in front of your torso.",
    evaluate: (context) =>
      everyFrame(
        context,
        (_, a) => Math.max(...SIDES.map((side) => {
          const bend = deg(a[`elbow_${side}.flex`]);
          return Math.max(0, 5 - bend, bend - 35);
        })),
        0,
        "° outside a mild elbow bend",
      ),
  },
  {
    id: "shoulders-move",
    label: "The shoulders do the moving, not the elbows",
    cue: "Continue keeping your elbows mildly bent as the movement comes from shoulder motion rather than elbow motion.",
    evaluate: ({ angles }) => {
      const span = (key: string) => {
        const values = angles.map((a) => deg(a[key]));
        return Math.max(...values) - Math.min(...values);
      };
      const elbow = Math.max(span("elbow_L.flex"), span("elbow_R.flex"));
      return { pass: elbow <= 12, measured: `the elbows change ${elbow.toFixed(0)}° through the rep` };
    },
  },
  {
    id: "hands-meet",
    label: "Hands finish close together at shoulder height",
    cue: "Pull your hands in toward each and forward in an arcing motion until they are close to touching with your arms out in front of your torso. At the end of the lifting phase, your hands should be close to shoulder height, and your arms should look like you are hugging a barrel.",
    evaluate: ({ body, frames, bottom }) => {
      const gap = handGap(body, frames[bottom]) * 100;
      const height = handsOverShoulders(body, frames[bottom]) * 100;
      const ahead = handsAhead(body, frames[bottom]) * 100;
      return {
        pass: gap <= 22 && Math.abs(height) <= 10 && ahead >= 35,
        measured: `hands finish ${gap.toFixed(0)} cm apart and ${ahead.toFixed(0)} cm in front of the shoulders, ${height.toFixed(0)} cm from shoulder height`,
      };
    },
  },
  {
    id: "barrel-hug",
    label: "Arms round as if hugging a barrel",
    cue: "At the end of the lifting phase, your hands should be close to shoulder height, and your arms should look like you are hugging a barrel.",
    evaluate: ({ body, frames, bottom }) => {
      const out = Math.min(...SIDES.map((side) => elbowOutsideHand(body, frames[bottom], side))) * 100;
      return { pass: out >= 10, measured: `elbows finish ${out.toFixed(0)} cm wider than the hands` };
    },
  },
  {
    id: "t-shape",
    label: "Arms spread in a T, elbows near shoulder height and a little behind the torso",
    cue: "In line with the resistance from the cables, your upper arms should look like they form a “T-shape” with your torso as your elbows are close to shoulder height.",
    evaluate: ({ body, frames, top }) => {
      const raise = Math.min(...SIDES.map((side) => armRaise(body, frames[top], side)));
      const forward = Math.max(...SIDES.map((side) => armForward(body, frames[top], side)));
      return {
        pass: raise >= 70 && raise <= 100 && forward <= 5 && forward >= -30,
        measured: `upper arms ${raise.toFixed(0)}° up from hanging and ${(-forward).toFixed(0)}° behind the chest at the start`,
      };
    },
  },
  {
    id: "chest-up",
    label: "Chest stays up",
    cue: "Keep your chest up throughout the set as you avoid hunching over with your shoulders slouched forward.",
    evaluate: (context) => everyFrame(context, (frame) => torsoTilt(context.body, frame), 10, "° of torso tilt"),
  },
  {
    id: "palms-forward",
    label: "Palms face forward at the start",
    cue: "With your palms facing forward and your elbows slightly bent, center yourself between the cables, and step forward while allowing the cables to spread your arms apart.",
    evaluate: ({ body, frames, top }) => {
      const worst = Math.min(...SIDES.map((side) => palmForward(body, frames[top], side)));
      const off = deg(Math.acos(Math.max(-1, Math.min(1, worst))));
      return { pass: off <= 35, measured: `palms ${off.toFixed(0)}° off facing forward at the start` };
    },
  },
  checkFlatBack("Keep your chest up throughout the set as you avoid hunching over with your shoulders slouched forward.", 8),
  {
    id: "staggered",
    label: "Staggered, hip-width stance with mildly bent knees",
    cue: "While mildly bending your knees, adopt a staggered stance with one foot in front of the other as your feet are approximately hip width apart from each other.",
    evaluate: (context) => {
      const frame = context.frames[context.top];
      const stagger = (anchorPoint(context.body, frame, "forefoot_L").z - anchorPoint(context.body, frame, "forefoot_R").z) * 100;
      const knees = Math.max(...context.angles.flatMap((a) => SIDES.map((side) => deg(a[`knee_${side}.flex`]))));
      const least = Math.min(...context.angles.flatMap((a) => SIDES.map((side) => deg(a[`knee_${side}.flex`]))));
      return {
        pass: stagger >= 15 && least >= 4 && knees <= 30,
        measured: `front foot ${stagger.toFixed(0)} cm ahead, knees bent ${least.toFixed(0)}° to ${knees.toFixed(0)}°`,
      };
    },
  },
  {
    id: "feet-planted",
    label: "Feet stay flat",
    cue: "In this position, you should feel stable and balanced.",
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
  id: "horizontal-cable-fly",
  catalogId: "1a05c6f170d880df946bdd6f42f0901c",
  name: "Horizontal Cable Fly",
  defaultLoadKg: LOAD_KG,
  loadUnit: "perSide",
  machines: () =>
    cableCrossoverMachine({
      pos: [0, 0, MACHINE_Z],
      pulleyY: PULLEY_Y,
      restCable: REST_CABLE,
      handles: (_frame, _extras, propStates) => ({
        L: cableEyeAt(handles.L, propStates[0]),
        R: cableEyeAt(handles.R, propStates[1]),
      }),
    }),
  setup(body, ctx) {
    const machine = ctx.machine!;
    const pulley = (side: Side): [number, number, number] => {
      const p = machine.pulleys![`pulley_${side}`].pos;
      return [p[0], p[1], p[2]];
    };
    const grasps = SIDES.map((side) => graspProp(side, `handle${side}`, grip));
    const cables = SIDES.map((side) =>
      cableTether(`cable${side}`, machine as unknown as Parameters<typeof cableTether>[1], `pulley_${side}`, handles[side], props),
    );
    const s = POSTURE_HINTS.standing;
    const spread = {
      ...s,
      "hip_L.flex": 12,
      "hip_R.flex": -8,
      "knee.flex": 10,
      "lumbar.flex": -4,
      "thoracic.flex": -4,
      "clavicle.prot": -12,
      "shoulder.elev": 85,
      "shoulder.plane": -10,
      "shoulder.twist": -40,
      "elbow.flex": 28,
      "forearm.pron": 0,
      "wrist.flex": 0,
    };
    return {
      hints: {
        start: spread,
        end: { ...spread, "clavicle.prot": 4, "shoulder.elev": 80, "shoulder.plane": 80, "shoulder.twist": 60, "elbow.flex": 30 },
      },
      goals: [
        ...plantFoot(body, "L", new Vector3(FEET_X, 0, FRONT_HEEL_Z), 0.1, 500),
        ...plantFoot(body, "R", new Vector3(-FEET_X, 0, BACK_HEEL_Z), 0.2, 500),
        mirrored(body, 120, { legs: false }),
        // A horizontal fly: the upper arms sweep round at about shoulder height the whole way.
        ...SIDES.map((side) => within(({ frame }) => armRaise(body, frame, side) / 57, 72 / 57, 86 / 57, 300)),
        // Each hand stays on its own side: the hands come close to touching, never cross.
        ...SIDES.map((side) =>
          within(({ frame }) => sideSign(side) * handFromChest(body, frame, side).x, 0.03, 2, 300),
        ),
        ...SIDES.flatMap((side) => [
          angleWithin(body, `elbow_${side}.flex`, 26, 34, 100),
          angleWithin(body, `knee_${side}.flex`, 5, 25, 100),
          // Shoulder blades set back and down for a proud chest, riding no higher than an arm at shoulder height lifts them.
          angleWithin(body, `clavicle_${side}.elev`, 5, 16, 100),
          // The forearm sweeps level with the upper arm and turns no more than a neutral grip asks.
          within(({ frame }) => frame.pos[body.index[`wrist_${side}`]].y - frame.pos[body.index[`elbow_${side}`]].y, -0.04, 0.04, 300),
          angleWithin(body, `forearm_${side}.pron`, -25, 25, 100),
          within(({ frame }) => bendsForward(body, frame, side), 0.3, 1, 300),
          // D-handles held thumbs up the whole way, which is what keeps the two handles apart as the hands meet.
          within(({ frame }) => thumbUp(body, frame, side), 0.92, 1, 300),
          angleWithin(body, `wrist_${side}.flex`, -22, 8, 60),
          angleWithin(body, `wrist_${side}.dev`, -10, 10, 60),
          ...holdGrasp(body, grasps[side === "L" ? 0 : 1], ctx.live, { style: "neutral", weight: 90, align: 16, wrist: 1 }),
        ]),
        within(({ frame }) => torsoTilt(body, frame) / 57, 0, 6 / 57, 300),
        lockAngle(body, "lumbar.flex", -4, 60),
        lockAngle(body, "thoracic.flex", -4, 60),
        lockAngle(body, "lumbar.twist", 0, 40),
        lockAngle(body, "thoracic.twist", 0, 40),
        lockAngle(body, "neck.flex", 0, 8),
      ],
      effort: true,
      steady: [
        ...SIDES.map((side) => (frame: Frame) => frame.pos[body.index[`elbow_${side}`]].y),
        (frame) => torsoLean(body, frame),
        (frame) => pelvisTilt(body, frame),
      ],
      keyGoals: {
        start: SIDES.flatMap((side) => [
          within(({ frame }) => armForward(body, frame, side) / 57, -20 / 57, -5 / 57, 300),
          within(({ frame }) => armRaise(body, frame, side) / 57, 76 / 57, 86 / 57, 300),
          within(({ frame }) => palmForward(body, frame, side), 0.88, 1, 200),
        ]),
        end: [
          within(({ frame }) => handGap(body, frame), 0.17, 0.2, 300),
          within(({ frame }) => handsOverShoulders(body, frame), -0.08, 0.02, 300),
          within(({ frame }) => handsAhead(body, frame), 0.4, 0.6, 300),
          ...SIDES.map((side) => within(({ frame }) => elbowOutsideHand(body, frame, side), 0.12, 0.15, 300)),
          // The wrist sets back a little at the finish, taking the forearm out of the D-handle's plane: with the hand
          // in line with the cable the handle's frame closes round the wrist.
          ...SIDES.map((side) => angleWithin(body, `wrist_${side}.flex`, -22, -12, 200)),
        ],
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => armForward(body, frame, "L") + armForward(body, frame, "R"),
      ground: "heel_L",
      props,
      propState: (frame) =>
        SIDES.map((side, i) => carryProp(body, frame, props[i], [grasps[i]], { toward: pulley(side) })),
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
      support: { kind: "standing", stance: "staggered" },
      required: SIDES.flatMap((side) =>
        (["heel", "ballIn", "ballOut", "toe"] as const).map((part) => ({
          label: `${side === "L" ? "Front" : "Back"} ${part}`,
          anchor: `${part}_${side}`,
          surfaceY: 0,
        })),
      ),
      // The rep starts spread, so "lower" is the squeeze and "raise" the controlled return under the cables' pull,
      // which is the slower half (ACSM 2009). It was the other way round.
      tempo: { lower: 1.8, bottom: 0.3, raise: 2.2, top: 0.35 },
      checks,
      // Raised over the front: the arms' sweep in the horizontal plane reads from above.
      cameraHint: { view: "Angle", azimuthDeg: -28, elevationDeg: 30, zoom: 1.3 },
    };
  },
});
