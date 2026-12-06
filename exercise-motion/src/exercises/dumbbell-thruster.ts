import { Vector3 } from "three";
import { anchorPoint, SIDES, sideSign, worldPoint, type Body, type Frame, type PoseHints, type Side } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { carryProp, graspProp } from "../grasp";
import { deg } from "../math";
import { dumbbellProp, propHandles } from "../machines";
import { checkFlatBack, plantBothFeet, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, kneeOffFootLine, lockAngle, mirrored, within, type Goal } from "../solver";
import { holdShouldersSet } from "./_arms";
import { feetFlatCheck, solesOnFloor } from "./_dumbbells";
import { hipShoulderLean } from "./_squat";

/** Hip joint above the knee joint, in metres: zero is a thigh parallel to the floor. */
function thighAboveParallel(body: Body, frame: Frame, side: Side): number {
  return frame.pos[body.index[`hip_${side}`]].y - frame.pos[body.index[`knee_${side}`]].y;
}

const STANCE_X = 0.2;
const HEEL_Z = -0.04;
const TOE_OUT = 0.48;

/** The hex head's centre from the handle's middle, and its corner radius: how far it reaches round the handle. */
const HEAD_CENTRE = 0.113;
const HEAD_CORNER = 0.0935;
const handle = new Vector3();
const head = new Vector3();
const segA = new Vector3();
const segB = new Vector3();
const toward = new Vector3();
const closest = new Vector3();
/**
 * Keeps both heads of each dumbbell off the body's skin. `dumbbellsOffTrunk` measures from the `grip` anchor, but a
 * press grasp seats the handle 2.6 cm nearer the wrist, at `press`, and the hex's corners reach past its apothem.
 */
function headsOffBody(body: Body, weight: number, parts: string[]): Goal {
  const capsules = body.colliders.filter((c) => parts.includes(c.id) || (c.contactAs !== undefined && parts.includes(c.contactAs)));
  if (!capsules.length) throw new Error(`headsOffBody: no colliders for ${parts.join(", ")}`);
  return ({ frame, push }) => {
    for (const side of SIDES) {
      const grip = anchorPoint(body, frame, `press_${side}`);
      handle.set(0, 0, 1).applyQuaternion(frame.rot[body.index[`wrist_${side}`]]);
      for (const sign of [1, -1]) {
        head.copy(grip).addScaledVector(handle, sign * HEAD_CENTRE);
        for (const c of capsules) {
          worldPoint(frame, c.joint, c.a, segA);
          worldPoint(frame, c.joint, c.b, segB);
          toward.subVectors(segB, segA);
          const t = Math.max(0, Math.min(1, closest.subVectors(head, segA).dot(toward) / toward.lengthSq()));
          closest.copy(segA).addScaledVector(toward, t);
          const radius = c.ra + (c.rb - c.ra) * t - c.slack;
          push(weight * Math.min(0, head.distanceTo(closest) - radius - HEAD_CORNER - 0.004));
        }
      }
    }
  };
}

/** The middle of the two feet, front to back: where the load overhead should sit. */
const midfootZ = (body: Body, frame: Frame) =>
  SIDES.reduce((sum, side) => sum + anchorPoint(body, frame, `heel_${side}`).z + anchorPoint(body, frame, `ballIn_${side}`).z, 0) / 4;
const overMidfoot = (body: Body, frame: Frame) => (anchorPoint(body, frame, "press_L").z + anchorPoint(body, frame, "press_R").z) / 2 - midfootZ(body, frame);

/** Where a grip sits from its shoulder joint, in metres: up, forward, and out from the midline. */
function gripFromShoulder(body: Body, frame: Frame, side: Side) {
  const grip = anchorPoint(body, frame, `press_${side}`);
  const shoulder = frame.pos[body.index[`shoulder_${side}`]];
  return { up: grip.y - shoulder.y, forward: grip.z - shoulder.z, out: sideSign(side) * (grip.x - shoulder.x) };
}

/**
 * The front rack: each dumbbell's handle in front of its shoulder and above it, the rear head over the front of the
 * shoulder, the elbows forward and down.
 */
function racked(body: Body): Goal[] {
  return [
    ...SIDES.flatMap((side) => [
      within(({ frame }) => gripFromShoulder(body, frame, side).up, 0.08, 0.14, 300),
      within(({ frame }) => gripFromShoulder(body, frame, side).forward, 0.06, 0.12, 300),
      within(({ frame }) => gripFromShoulder(body, frame, side).out, -0.03, 0.03, 300),
      angleWithin(body, `elbow_${side}.flex`, 115, 140, 60),
      // Elbows forward and a little out, so the upper arms clear the chest.
      angleWithin(body, `shoulder_${side}.plane`, 50, 70, 60),
    ]),
    ...holdShouldersSet(body, SIDES, { elev: [-6, 10], prot: [-12, 6] }),
  ];
}

/** The press runs straight up the face: the grips stay over or just in front of the shoulders the whole way. */
function pressPath(body: Body): Goal[] {
  return SIDES.flatMap((side) => [
    within(({ frame }) => gripFromShoulder(body, frame, side).forward, -0.02, 0.09, 300),
    within(({ frame }) => gripFromShoulder(body, frame, side).out, -0.03, 0.04, 300),
  ]).concat(within(({ frame }) => overMidfoot(body, frame), -0.03, 0.055, 600));
}

/** Locked out overhead: straight elbows, each dumbbell over its shoulder. */
function overhead(body: Body): Goal[] {
  return SIDES.flatMap((side) => [
    angleWithin(body, `elbow_${side}.flex`, 9, 13, 150),
    within(({ frame }) => gripFromShoulder(body, frame, side).forward, -0.02, 0.02, 400),
    within(({ frame }) => gripFromShoulder(body, frame, side).out, 0, 0.03, 400),
  ]).concat(within(({ frame }) => overMidfoot(body, frame), -0.04, 0.04, 300));
}

const gripHeight = (body: Body, frame: Frame) => (anchorPoint(body, frame, "press_L").y + anchorPoint(body, frame, "press_R").y) / 2;

const cues = {
  depth: "Squat until the crease of the hips is below the top of the knees.",
  lockout: "Drive up and press the dumbbells overhead, finishing with the elbows locked and the dumbbells over the middle of the foot.",
  sequence: "As the legs finish extending, drive the dumbbells overhead in one fluid movement.",
  rack: "Hold the dumbbells at the shoulders, elbows forward and down.",
};

const checks: FormCheck[] = [
  {
    id: "depth",
    label: "Hip crease below the knee",
    cue: cues.depth,
    evaluate: ({ body, frames, bottom }) => {
      const above = Math.max(...SIDES.map((side) => thighAboveParallel(body, frames[bottom], side)));
      return { pass: above <= -0.02, measured: `hip finishes ${(-above * 100).toFixed(1)} cm below the knee` };
    },
  },
  feetFlatCheck("Keep the heels down: heels lifting is a fault."),
  {
    id: "knees-over-feet",
    label: "Knees stay over the feet",
    cue: "Keep the knees over the feet: knees collapsing inward is a fault.",
    evaluate: (context) =>
      everyFrame(context, (frame) => Math.max(...SIDES.map((side) => Math.abs(kneeOffFootLine(context.body, frame, side)))) * 100, 4, " cm off the toe line"),
  },
  checkFlatBack("Hold the lumbar curve: losing it is a fault.", 8),
  {
    id: "lockout",
    label: "Locked out over the shoulders",
    cue: cues.lockout,
    evaluate: ({ body, frames, angles }) => {
      let top = 0;
      frames.forEach((frame, i) => {
        if (gripHeight(body, frame) > gripHeight(body, frames[top])) top = i;
      });
      const elbow = Math.max(...SIDES.map((side) => deg(angles[top][`elbow_${side}.flex`])));
      const off = Math.max(...SIDES.map((side) => {
        const g = gripFromShoulder(body, frames[top], side);
        return Math.hypot(g.forward, g.out) * 100;
      }));
      return { pass: elbow <= 14 && off <= 5, measured: `elbows ${elbow.toFixed(0)}°, grips ${off.toFixed(1)} cm off over the shoulders at the top` };
    },
  },
  {
    id: "legs-then-arms",
    label: "The legs finish before the arms press",
    cue: cues.sequence,
    evaluate: (context) =>
      everyFrame(
        context,
        (_, a) => {
          const elbow = Math.min(deg(a["elbow_L.flex"]), deg(a["elbow_R.flex"]));
          const knee = Math.max(deg(a["knee_L.flex"]), deg(a["knee_R.flex"]));
          return elbow < 100 ? knee : 0;
        },
        20,
        "° of knee bend while the elbows straighten",
      ),
  },
  {
    id: "rack",
    label: "Dumbbells racked at the shoulders",
    cue: cues.rack,
    evaluate: ({ body, frames, bottom }) => {
      const worst = Math.max(...SIDES.map((side) => {
        const g = gripFromShoulder(body, frames[bottom], side);
        return Math.max(0, 0.06 - g.up, g.up - 0.17, 0.06 - g.forward, g.forward - 0.17) * 100;
      }));
      return { pass: worst <= 0, measured: worst <= 0 ? "grips in front of and above the shoulders at the bottom" : `grips ${worst.toFixed(1)} cm off the rack at the bottom` };
    },
  },
];

export const spec = composeExercise({
  id: "dumbbell-thruster",
  catalogId: "30b5c6f170d8801a93adf256da88a6c1",
  name: "Dumbbell Thruster",
  defaultLoadKg: 12,
  loadUnit: "perSide",
  setup(body) {
    const handle = propHandles("prop-dumbbell").grip;
    const props = [dumbbellProp("dbL"), dumbbellProp("dbR")];
    const grasps = [graspProp("L", "dbL", handle, "press"), graspProp("R", "dbR", handle, "press")];
    const rackArms: PoseHints = { "clavicle.elev": 2, "shoulder.elev": 60, "shoulder.plane": 62, "shoulder.twist": 0, "elbow.flex": 135, "forearm.pron": 0, "wrist.flex": -10 };
    const standing: PoseHints = { ...POSTURE_HINTS.standing, "root.z": -0.01, "hip.abd": 8, "hip.rot": 14, "knee.flex": 4, ...rackArms };
    const bottom: PoseHints = {
      ...standing,
      "root.y": 0.45,
      "root.z": -0.05,
      "root.pitch": 16,
      "hip.flex": 116,
      "hip.abd": 28,
      "hip.rot": 20,
      "knee.flex": 124,
      "ankle.dorsi": 32,
      "shoulder.elev": 70,
    };
    const up: PoseHints = { ...standing, "clavicle.elev": 18, "shoulder.elev": 170, "shoulder.plane": 62, "shoulder.twist": 0, "elbow.flex": 12, "wrist.flex": -5 };
    const hips = (frame: Frame) => frame.pos[body.index.pelvis].y;
    const grips = (frame: Frame) => gripHeight(body, frame);
    const tall = SIDES.flatMap((side) => [angleWithin(body, `knee_${side}.flex`, 2, 8, 60), angleWithin(body, `hip_${side}.flex`, 0, 6, 60)]);
    // While the arms press and lower, the legs hold the stand they finished in.
    const legsStill = [hips, (frame: Frame) => frame.pos[body.index.pelvis].z, (frame: Frame) => frame.pos[body.index.knee_L].z];
    return {
      hints: { start: standing, end: bottom },
      waypoints: [
        { hints: standing, goals: [...tall, ...racked(body)], along: pressPath(body), still: legsStill, duration: 1.6, hold: 0, progress: (f) => -grips(f), label: "Lower to the rack" },
        {
          hints: bottom,
          goals: [
            ...SIDES.map((side) => within(({ frame }) => thighAboveParallel(body, frame, side), -0.06, -0.032, 400)),
            within(({ frame }) => hipShoulderLean(body, frame), 12, 26, 30),
            ...SIDES.flatMap((side) => [
              angleWithin(body, `hip_${side}.abd`, 28, 36, 60),
              angleWithin(body, `knee_${side}.flex`, 112, 128, 30),
              angleWithin(body, `ankle_${side}.dorsi`, 20, 32, 40),
            ]),
          ],
          along: racked(body),
          duration: 1.3,
          hold: 0.1,
          progress: (f) => -hips(f),
          label: "Squat",
        },
        { hints: standing, goals: tall, along: racked(body), duration: 1.2, hold: 0, progress: hips, label: "Drive" },
        { hints: up, goals: [...tall, ...overhead(body)], along: pressPath(body), still: legsStill, duration: 1.6, hold: 0.3, progress: grips, label: "Press" },
      ],
      goals: [
        ...plantBothFeet(body, STANCE_X, HEEL_Z, TOE_OUT, 0, 250),
        mirrored(body, 40),
        ...SIDES.flatMap((side) => [
          within(({ frame }) => kneeOffFootLine(body, frame, side), -0.025, 0.025, 300),
          angleWithin(body, `forearm_${side}.pron`, -15, 15, 40),
          angleWithin(body, `shoulder_${side}.twist`, -15, 15, 40),
          angleWithin(body, `wrist_${side}.flex`, -18, 5, 100),
          lockAngle(body, `wrist_${side}.flex`, -10, 20),
          angleWithin(body, `wrist_${side}.dev`, -10, 10, 100),
          angleWithin(body, `clavicle_${side}.prot`, -3, 3, 60),
        ]),
        // The dumbbells' inner heads stay apart overhead, a head's reach past each hand.
        within(({ frame }) => anchorPoint(body, frame, "press_L").x - anchorPoint(body, frame, "press_R").x, 0.38, 0.6, 300),
        headsOffBody(body, 1500, ["chest", "girdle", "neck", "head", "upperarm_L", "upperarm_R", "thigh_L", "thigh_R"]),
        ...["lumbar", "thoracic"].flatMap((segment) => [angleWithin(body, `${segment}.bend`, -1.5, 1.5, 150), angleWithin(body, `${segment}.twist`, -2, 2, 60)]),
        lockAngle(body, "lumbar.flex", 0, 60),
        lockAngle(body, "thoracic.flex", 0, 60),
        lockAngle(body, "neck.flex", 0, 8),
      ],
      effort: true,
      keyGoals: { start: [], end: [] },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => -hips(frame),
      ground: "heel_L",
      props,
      propState: (frame) => props.map((prop) => carryProp(body, frame, prop, grasps)),
      grasps,
      loads: SIDES.map((side) => ({ anchor: `press_${side}`, share: 1, grip: "press" as const })),
      support: { kind: "standing" },
      required: solesOnFloor(),
      checks,
      cameraHint: { view: "Angle", azimuthDeg: -35, elevationDeg: 12, zoom: 0.9 },
    };
  },
});
