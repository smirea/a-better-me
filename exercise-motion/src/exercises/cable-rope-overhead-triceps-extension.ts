import { Quaternion, Vector3 } from "three";
import { anchorPoint, SIDES, worldPoint, type Body, type Frame, type Side } from "../body";
import type { FormCheck } from "../exercise";
import { deg } from "../math";
import { cableEyeAt, cableRope, cableTether, singleCableTowerMachine } from "../machines";
import { POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, plantFoot, within } from "../solver";
import { checkControlledLowering, checkWristsNeutral, LIFT_FIRST } from "./_arms";
import { armsAlike, handSpan, kneeBend, pelvisTilt, shinLean, spanOf } from "./_standing-cable";
import { torsoLean } from "./_dumbbells";
import { soleContacts } from "./_smith";
import { elbowBend } from "./_arm-lever";

const LOAD_KG = 15;
/** The tower stands behind the lifter, turned to face his back; its outlet sits this far behind his heels' line. */
const TOWER_Z = -0.8;
/** "Near waist height". */
const PULLEY_Y = 1.0;
const REST_CABLE = 0.3;
const STANCE_X = 0.11;
const FRONT_HEEL_Z = 0.08;
const BACK_HEEL_Z = -0.1;
/** "Slightly lean your torso forward by hinging at your hips", in degrees. */
const LEAN: [number, number] = [5, 25];

const arm = new Vector3();
const toThorax = new Quaternion();

/** Where an upper arm points in the thorax's frame, as a unit vector. */
export function upperArm(body: Body, frame: Frame, side: Side) {
  arm.subVectors(frame.pos[body.index[`elbow_${side}`]], frame.pos[body.index[`shoulder_${side}`]]).normalize();
  return arm.applyQuaternion(toThorax.copy(frame.rot[body.index.thoracic]).invert());
}

/** How far the elbows sit above the shoulders, in metres: the lower of the two. */
function elbowsAbove(body: Body, frame: Frame) {
  return Math.min(
    ...SIDES.map((side) => frame.pos[body.index[`elbow_${side}`]].y - frame.pos[body.index[`shoulder_${side}`]].y),
  );
}

/**
 * How far the upper arm is raised from hanging along the trunk, in degrees: 180 lies beside the head. The long head of
 * the triceps is stretched by the arm overhead, which is what grows it more than a pushdown (Maeo et al. 2023).
 */
function armRaised(body: Body, frame: Frame, side: Side) {
  return deg(Math.acos(Math.max(-1, Math.min(1, -upperArm(body, frame, side).y))));
}

/** "Upper arms raised up high": past 140° of shoulder flexion, short of the end of a typical range near 165° (Soucie 2011). */
const OVERHEAD_DEG = 140;

const HEAD_CENTRE = new Vector3(0, 0.13, 0.02);
const head = new Vector3();
const lineStart = new Vector3();
const lineEnd = new Vector3();

/** How far the cable's line passes from the middle of the head, in metres. */
function headClearance(body: Body, frame: Frame, clamp: readonly number[], pulley: readonly number[]) {
  // The head's centre, where `body.ts` hangs its segment off the neck; its radius is 0.081 m.
  worldPoint(frame, body.index.neck, HEAD_CENTRE, head);
  lineStart.set(clamp[0], clamp[1], clamp[2]);
  lineEnd.set(pulley[0], pulley[1], pulley[2]).sub(lineStart);
  const t = Math.max(0, Math.min(1, head.clone().sub(lineStart).dot(lineEnd) / lineEnd.lengthSq()));
  return head.distanceTo(lineStart.addScaledVector(lineEnd, t));
}

export const spec = composeExercise({
  id: "cable-rope-overhead-triceps-extension",
  catalogId: "1a15c6f170d880e8ad58cebec203e231",
  name: "Cable Rope Overhead Triceps Extension",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  machines: (body) => {
    const rope = cableRope(body, "rope");
    return singleCableTowerMachine({
      pulleyY: PULLEY_Y,
      pos: [0, 0, TOWER_Z - 0.31],
      yawDeg: 180,
      restCable: REST_CABLE,
      handle: (_frame, _extras, propStates) => cableEyeAt(rope.knot, propStates[0]),
    });
  },
  setup(body, ctx) {
    const machine = ctx.machine!;
    const pulley = machine.pulleys!.pulley.pos;
    const rope = cableRope(body, "rope");
    const cable = cableTether("cable", machine as unknown as Parameters<typeof cableTether>[1], "pulley", rope.knot, rope.props);
    const start: Record<Side, Vector3> = { L: new Vector3(), R: new Vector3() };
    const checks: FormCheck[] = [
      checkControlledLowering("Reverse the motion by bending your elbows through your available range of motion to lower the rope in a controlled manner until you have returned to the starting position."),
      {
        id: "staggered-lean",
        label: "Staggered stance, slight forward lean, held",
        cue: "Take a step forward, and slightly lean your torso forward by hinging at your hips while standing in a staggered stance with one foot in front of the other. Maintain this position throughout your set.",
        evaluate: (context) => {
          const frame = context.frames[context.top];
          const gap = anchorPoint(context.body, frame, "heel_L").z - anchorPoint(context.body, frame, "heel_R").z;
          const { lo, hi, range } = spanOf(context, (f) => torsoLean(context.body, f));
          return {
            pass: gap >= 0.12 && lo >= LEAN[0] && hi <= LEAN[1] && range <= 5,
            measured: `front heel ${(gap * 100).toFixed(0)} cm ahead, torso leans ${lo.toFixed(0)}° to ${hi.toFixed(0)}°`,
          };
        },
      },
      {
        id: "elbows-high",
        label: "Elbows stay high",
        cue: "While keeping your elbows high, press the rope upward by extending your elbows until they are straightened.",
        evaluate: (context) => {
          for (const side of SIDES) start[side].copy(upperArm(context.body, context.frames[context.top], side));
          const turn = spanOf(context, (frame) =>
            Math.max(...SIDES.map((side) => deg(upperArm(context.body, frame, side).angleTo(start[side])))),
          ).hi;
          const low = spanOf(context, (frame) => elbowsAbove(context.body, frame)).lo;
          return {
            pass: low >= 0.1 && turn <= 12,
            measured: `elbows stay at least ${(low * 100).toFixed(0)} cm above the shoulders, upper arms turn ${turn.toFixed(0)}°`,
          };
        },
      },
      {
        id: "arms-overhead",
        label: "Upper arms raised beside the head",
        cue: "Your upper arms are raised up high with your elbows close to being fully bent. How high you can raise your upper arms is influenced by your mobility.",
        evaluate: (context) => {
          const { lo } = spanOf(context, (frame) => Math.min(...SIDES.map((side) => armRaised(context.body, frame, side))));
          return { pass: lo >= OVERHEAD_DEG, measured: `upper arms raised at least ${lo.toFixed(0)}° from the trunk's line` };
        },
      },
      checkWristsNeutral("Press the rope up with the wrists in line with the forearms, not bent back under the rope.", SIDES),
      {
        id: "elbows-straight",
        label: "Elbows straighten, rope above the head",
        cue: "At the end of this motion, the rope should be situated above your head.",
        evaluate: ({ body: b, frames, angles, bottom }) => {
          const frame = frames[bottom];
          const elbow = Math.max(deg(angles[bottom]["elbow_L.flex"]), deg(angles[bottom]["elbow_R.flex"]));
          const above = Math.min(...SIDES.map((side) => anchorPoint(b, frame, `grip_${side}`).y)) - anchorPoint(b, frame, "headTop").y;
          return {
            pass: elbow <= 12 && above >= 0,
            measured: `elbows finish ${elbow.toFixed(0)}° from straight, hands ${(above * 100).toFixed(0)} cm above the head`,
          };
        },
      },
      {
        id: "deep-stretch",
        label: "Elbows nearly fully bent at the start",
        cue: "Strive to have your elbows as close to fully bent as you can by the time you have finished this motion.",
        evaluate: ({ angles, top }) => {
          const elbow = Math.min(deg(angles[top]["elbow_L.flex"]), deg(angles[top]["elbow_R.flex"]));
          return { pass: elbow >= 120, measured: `elbows bend ${elbow.toFixed(0)}° with the rope behind the head` };
        },
      },
      {
        id: "palms-in",
        label: "Palms face each other",
        cue: "Grasp the ends of the rope with a neutral grip such that your palms are facing in toward each other.",
        evaluate: ({ angles, top }) => {
          const worst = Math.max(...SIDES.map((side) => Math.abs(deg(angles[top][`forearm_${side}.pron`]))));
          return { pass: worst <= 30, measured: `forearms turned ${worst.toFixed(0)}° from palms-in` };
        },
      },
    ];
    const overhead = {
      ...POSTURE_HINTS.standing,
      "root.pitch": 10,
      "hip.flex": 12,
      "knee.flex": 10,
      "neck.flex": 5,
      "clavicle.elev": 20,
      "shoulder.elev": 150,
      "shoulder.plane": 85,
      "shoulder.twist": 0,
      "elbow.flex": 130,
      "forearm.pron": 0,
      "wrist.flex": 0,
      "wrist.dev": 0,
    };
    return {
      hints: {
        start: overhead,
        end: { ...overhead, "elbow.flex": 5 },
      },
      goals: [
        ...plantFoot(body, "L", new Vector3(STANCE_X, 0, FRONT_HEEL_Z), 0.1, 140),
        ...plantFoot(body, "R", new Vector3(-STANCE_X, 0, BACK_HEEL_Z), 0.1, 140),
        armsAlike(60),
        within(({ frame }) => torsoLean(body, frame), LEAN[0] + 3, LEAN[1] - 3, 4),
        within(({ frame }) => elbowsAbove(body, frame), 0.12, 1, 300),
        ...SIDES.map((side) => within(({ frame }) => armRaised(body, frame, side), OVERHEAD_DEG + 3, 180, 6)),
        within(({ frame }) => handSpan(body, frame), 0.12, 0.28, 300),
        rope.spanWithin(),
        rope.alongStrands(pulley),
        ...SIDES.flatMap((side) => [
          angleWithin(body, `knee_${side}.flex`, 6, 20, 60),
          angleWithin(body, `forearm_${side}.pron`, -25, 25, 60),
          angleWithin(body, `wrist_${side}.flex`, -15, 15, 60),
          // Clear of the shoulder's gimbal straight overhead, where its swing has no plane to keep.
          angleWithin(body, `shoulder_${side}.elev`, 90, 162, 80),
          angleWithin(body, `shoulder_${side}.plane`, 85, 100, 80),
        ]),
        lockAngle(body, "lumbar.flex", 0, 60),
        lockAngle(body, "thoracic.flex", 0, 60),
        lockAngle(body, "lumbar.bend", 0, 60),
        lockAngle(body, "thoracic.bend", 0, 60),
        lockAngle(body, "thoracic.twist", 0, 40),
        lockAngle(body, "lumbar.twist", 0, 60),
        // The hips stay square over the staggered feet, so the spine has no turn to take back.
        within(({ frame }) => frame.pos[body.index.hip_L].z - frame.pos[body.index.hip_R].z, -0.02, 0.02, 300),
        lockAngle(body, "neck.twist", 0, 20),
        // The cable runs from the clamp past the back of the head to the pulley; it doesn't go through it.
        within(({ frame }) => headClearance(body, frame, rope.states(frame, pulley)[0].pos, pulley), 0.115, 10, 300),
        // "You can tuck your chin closer to your chest for clearance."
        angleWithin(body, "neck.flex", 0, 30, 20),
      ],
      effort: true,
      steady: [
        (frame) => torsoLean(body, frame),
        (frame) => pelvisTilt(body, frame),
        (frame) => kneeBend(body, frame),
        (frame) => shinLean(body, frame),
        (frame) => upperArm(body, frame, "L").y,
        (frame) => upperArm(body, frame, "L").z,
      ],
      keyGoals: {
        start: SIDES.map((side) => angleWithin(body, `elbow_${side}.flex`, 125, 145, 150)),
        end: [
          ...SIDES.map((side) => angleWithin(body, `elbow_${side}.flex`, 0, 6, 150)),
          // "At the end of this motion, the rope should be situated above your head."
          ...SIDES.map((side) =>
            within(({ frame }) => anchorPoint(body, frame, `grip_${side}`).y - anchorPoint(body, frame, "headTop").y, 0.03, 0.4, 300),
          ),
        ],
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => -elbowBend(body, frame, "L"),
      ground: "heel_L",
      props: rope.props,
      propState: (frame) => rope.states(frame, pulley),
      grasps: rope.grasps,
      tethers: [cable.def, ...rope.strands],
      tetherState: (frame, extras, propStates) => [cable.state(frame, extras, propStates), ...rope.strandStates(frame, propStates[0])],
      loads: [
        {
          anchor: "grip_L",
          with: "grip_R",
          share: 1,
          // The rope runs through the fists and the stoppers bear on the little fingers: a press, not a hang.
          grip: "press",
          pulley: [pulley[0], pulley[1], pulley[2]],
          eye: rope.eyeFromHands(0.18),
          rest: REST_CABLE,
        },
      ],
      support: { kind: "standing", stance: "staggered" },
      tempo: LIFT_FIRST,
      phaseLabels: ["Press", "Lockout", "Return", "Stretch"],
      required: soleContacts(),
      checks,
      cameraHint: { view: "Angle", azimuthDeg: -45, elevationDeg: 10, zoom: 1.15 },
    };
  },
});
