import { Quaternion, Vector3 } from "three";
import { anchorPoint, SIDES, sideSign, type Body, type Frame, type PoseHints, type Side } from "../body";
import { everyFrame } from "../checks";
import { type Contact, type FormCheck, type RequiredContact, type WaypointSpec } from "../exercise";
import { carryProp, graspProp, gripCenter, gripShaft, keepGraspSpan, type Grasp } from "../grasp";
import { deg } from "../math";
import { abWheelProp, propHandles, stabilityBallProp } from "../machines";
import { composeExercise } from "../scene";
import { angleWithin, keepAbove, restOnBall, restOnPlane, within, type Goal, type GoalContext } from "../solver";
import type { PropState } from "../equipment";
import { mirroredAbout, unwound } from "./_g01-lying";
import { aheadOfShoulder, ARM_X, BALL_R, FOOT_X, hipOffLine, holdWithin, plank, plankHints, toesDown } from "./_g01-front-plank";

const UP = new Vector3(0, 1, 0);
const FLOOR = new Vector3();
/** "knees approximately hip-width apart". */
const KNEE_X = 0.1;
const WHEEL_R = 0.09;

/** Left and right `joint` mirrored across the midline: the same height, the same distance ahead, and, unless `shifts`, the same way out. */
const mirrored = (body: Body, joints: string[], shifts = false): Goal[] =>
  joints.flatMap((joint) => [
    ...(shifts ? [] : [within(({ frame }) => frame.pos[body.index[`${joint}_L`]].x + frame.pos[body.index[`${joint}_R`]].x, -0.01, 0.01, 200)]),
    within(({ frame }) => frame.pos[body.index[`${joint}_L`]].y - frame.pos[body.index[`${joint}_R`]].y, -0.01, 0.01, 200),
    within(({ frame }) => frame.pos[body.index[`${joint}_L`]].z - frame.pos[body.index[`${joint}_R`]].z, -0.01, 0.01, 200),
  ]);
/** The pelvis, and with `shoulders` the shoulders too, square to the front, level and centred. */
const pelvisSquare = (body: Body, shoulders = false): Goal[] =>
  (shoulders ? ["hip", "shoulder"] : ["hip"]).flatMap((joint) => [
    within(({ frame }) => frame.pos[body.index[`${joint}_L`]].z - frame.pos[body.index[`${joint}_R`]].z, -0.008, 0.008, 200),
    within(({ frame }) => frame.pos[body.index[`${joint}_L`]].y - frame.pos[body.index[`${joint}_R`]].y, -0.008, 0.008, 200),
    ...(shoulders ? [within(({ frame }) => frame.pos[body.index[`${joint}_L`]].x + frame.pos[body.index[`${joint}_R`]].x, -0.008, 0.008, 200)] : []),
  ]);
/** The collarbone rises with the arm, about a tenth as far, so it never turns back while the arm keeps rising. */
const clavicleWithArm: Goal[] =
  SIDES.map((side) =>
    within(({ angles }) => deg(angles[`clavicle_${side}.elev`]) - (2 + 0.1 * (deg(angles[`shoulder_${side}.elev`]) - 60)), -3, 3, 80),
  );
const rootStill = [(frame: Frame) => frame.pos[0].x, (frame: Frame) => frame.pos[0].y, (frame: Frame) => frame.pos[0].z];

const mid = (body: Body, frame: Frame, joint: string) => frame.pos[body.index[`${joint}_L`]].clone().add(frame.pos[body.index[`${joint}_R`]]).multiplyScalar(0.5);
const span = (values: number[]) => Math.max(...values) - Math.min(...values);

/** Kneeling: the kneecaps down hip-width apart at z = 0, the toes tucked under on the floor behind, the heels up. */
function kneel(body: Body, liftToes = false) {
  const toes = SIDES.map((side) => toesDown(body, side, sideSign(side) * KNEE_X, liftToes ? 80 : 60));
  const goals: Goal[] = [
    ...SIDES.flatMap((side) => [
      restOnPlane(body, `kneecap_${side}`, FLOOR, UP, 200, 0.003),
      holdWithin((frame) => anchorPoint(body, frame, `kneecap_${side}`).x, sideSign(side) * KNEE_X - 0.015, sideSign(side) * KNEE_X + 0.015, 200),
      ...(liftToes ? [keepAbove(body, `toeTip_${side}`, 0.004, 150), keepAbove(body, `toe_${side}`, 0.002, 150)] : []),
      keepAbove(body, `shin_${side}`, 0.006, 120),
      keepAbove(body, `shinFront_${side}`, 0.006, 120),
      angleWithin(body, `hip_${side}.abd`, -2, 6, 30),
      angleWithin(body, `hip_${side}.rot`, -6, 6, 30),
    ]),
    ...toes.flatMap((toe) => toe.goals),
    holdWithin((frame) => anchorPoint(body, frame, "kneecap_L").z + anchorPoint(body, frame, "kneecap_R").z, -0.01, 0.01, 300),
    holdWithin((frame) => frame.pos[body.index.ankle_L].x + frame.pos[body.index.ankle_R].x, -0.01, 0.01, 200),
    holdWithin((frame) => frame.pos[body.index.ankle_L].z - frame.pos[body.index.ankle_R].z, -0.01, 0.01, 200),
    holdWithin((frame) => frame.pos[body.index.ankle_L].y - frame.pos[body.index.ankle_R].y, -0.01, 0.01, 200),
  ];
  const contacts: Contact[] = [...SIDES.map((side): Contact => ({ kind: "rest", anchors: [`kneecap_${side}`] })), ...toes.map((toe) => toe.contact)];
  const required: RequiredContact[] = [
    ...SIDES.map((side) => ({ label: `${side === "L" ? "Left" : "Right"} knee`, anchor: `kneecap_${side}`, surfaceY: 0 })),
    ...toes.flatMap((toe) => toe.required),
  ];
  return { goals, contacts, required };
}

/** Both hands overhand on the ab wheel's handles, its wheel on the floor: the axle at the wheel's radius and level. */
function abWheel(body: Body) {
  const prop = abWheelProp("wheel");
  const handles = propHandles("prop-ab-wheel");
  const grasps: Grasp[] = [graspProp("L", "wheel", handles.grip_L), graspProp("R", "wheel", handles.grip_R)];
  const centre = (frame: Frame, side: Side) => gripCenter(body, frame, side, grasps[side === "L" ? 0 : 1].grip, handles[`grip_${side}`].radius);
  const axle = (frame: Frame) => centre(frame, "L").add(centre(frame, "R")).multiplyScalar(0.5);
  const goals: Goal[] = [
    keepGraspSpan(body, grasps[0], grasps[1], prop, 300),
    ...SIDES.map((side) => within(({ frame }) => centre(frame, side).y, WHEEL_R - 0.002, WHEEL_R + 0.004, 300)),
    within(({ frame }) => centre(frame, "L").z - centre(frame, "R").z, -0.005, 0.005, 300),
    within(({ frame }) => axle(frame).x, -0.01, 0.01, 200),
    // Overhand on the axle: the shaft runs through each closed hand along the axle, thumbs toward each other.
    ...SIDES.map((side) =>
      within(({ frame }) => gripShaft(grasps[side === "L" ? 0 : 1].grip).applyQuaternion(frame.rot[body.index[`wrist_${side}`]]).x * -sideSign(side), 0.97, 1, 200),
    ),
    ...mirrored(body, ["elbow", "wrist"]),
    // Held to a few degrees: given 7, a shoulder blade wandered forward and back again as the arms rose.
    ...SIDES.map((side) => angleWithin(body, `clavicle_${side}.prot`, 6, 10, 80)),
    ...clavicleWithArm,
    ...pelvisSquare(body, true),
    ...SIDES.flatMap((side) => [
      angleWithin(body, `elbow_${side}.flex`, 1, 4, 100),
      // "Keep your wrists straight throughout this exercise."
      angleWithin(body, `wrist_${side}.flex`, -10, 10, 40),
      angleWithin(body, `wrist_${side}.dev`, -10, 10, 40),
    ]),
  ];
  // The wheel rolls along Z, so the floor pushes its axle up and holds it across, never fore and aft.
  const contact: Contact = { kind: "rest", anchors: ["grip_L", "grip_R"], slip: [0, 0, 1] };
  return { prop, grasps, goals, contact, axle, state: (frame: Frame) => carryProp(body, frame, prop, grasps) };
}

/** The angle at the hips between the thighs and the trunk, hips to knees against hips to shoulders, in degrees: 180 is a straight line. */
const hipAngle = (body: Body, frame: Frame) => {
  const hip = mid(body, frame, "hip");
  return deg(mid(body, frame, "knee").sub(hip).angleTo(mid(body, frame, "shoulder").sub(hip)));
};
/** The upper arms' angle off plumb, shoulders to wrists, in degrees. */
const armsOffPlumb = (body: Body, frame: Frame) => deg(Math.acos(Math.min(1, mid(body, frame, "shoulder").sub(mid(body, frame, "wrist")).normalize().y)));
const shoulderElev = (angles: Record<string, number>) => Math.min(...SIDES.map((s) => deg(angles[`shoulder_${s}.elev`])));

const elbowsStraight = (cue: string): FormCheck => ({
  id: "elbows-straight",
  label: "Elbows stay straight",
  cue,
  evaluate: (context) => everyFrame(context, (_, a) => Math.max(...SIDES.map((s) => deg(a[`elbow_${s}.flex`]))), 10, "° of elbow bend"),
});
const backFlat = (cue: string): FormCheck => ({
  id: "back-flat",
  label: "Lower back flat, held",
  cue,
  evaluate: ({ angles }) => {
    const lumbar = angles.map((a) => deg(a["lumbar.flex"]));
    const low = Math.min(...lumbar);
    return { pass: low >= 0 && span(lumbar) <= 5, measured: `lumbar flexion ${low.toFixed(0)}° at its least, moving ${span(lumbar).toFixed(1)}°` };
  },
});
const neckNeutral = (cue: string): FormCheck => ({
  id: "neutral-neck",
  label: "Neck near neutral",
  cue,
  evaluate: (context) => everyFrame(context, (_, a) => Math.abs(deg(a["neck.flex"])), 15, "° of neck bend"),
});
const wristsStraight = (cue: string): FormCheck => ({
  id: "wrists-straight",
  label: "Wrists straight",
  cue,
  evaluate: (context) =>
    everyFrame(context, (_, a) => Math.max(...SIDES.flatMap((s) => [Math.abs(deg(a[`wrist_${s}.flex`])), Math.abs(deg(a[`wrist_${s}.dev`]))])), 15, "° of wrist bend"),
});
const hipsStill = (body: Body, cue: string): FormCheck => ({
  id: "hips-still",
  label: "Hips don't bend",
  cue,
  evaluate: ({ frames }) => {
    const at = frames.map((frame) => hipAngle(body, frame));
    return { pass: span(at) <= 5, measured: `hip angle moves ${span(at).toFixed(1)}°` };
  },
});

export type WheelStart = "kneeling" | "extendedHip" | "plank";

export interface AbWheelOptions {
  id: string;
  catalogId: string;
  name: string;
  start: WheelStart;
  cues: { wrists: string; elbows: string; back: string; neck: string; start: string; reach: string; hips?: string; unison?: string };
}

/**
 * The ab wheel rollout from the knees, from the knees with the hips already extended, and from a tall plank: the hands
 * on the handles push the wheel forward and pull it back. Key 0 is the start, key 1 the farthest the wheel goes.
 */
export function abWheelRollout(options: AbWheelOptions) {
  const { start, cues } = options;
  return composeExercise({
    id: options.id,
    catalogId: options.catalogId,
    name: options.name,
    defaultLoadKg: 0,
    loadUnit: "total",
    setup(body) {
      const wheel = abWheel(body);
      const knees = start === "plank" ? null : kneel(body, start === "kneeling");
      const feet = start === "plank" ? SIDES.map((side) => toesDown(body, side, sideSign(side) * FOOT_X)) : [];
      const arms: PoseHints = { "shoulder.plane": 90, "shoulder.twist": 0, "elbow.flex": 2, "forearm.pron": 85, "wrist.flex": 0, "clavicle.prot": 8 };
      const shoulderOverWheel = within(({ frame }) => wheel.axle(frame).z - mid(body, frame, "shoulder").z, -0.02, 0.02, 300);

      let startHints: PoseHints;
      let endHints: PoseHints;
      let startGoals: Goal[];
      let endGoals: Goal[];
      const own: Goal[] = [];
      const shoulderY = (frame: Frame) => mid(body, frame, "shoulder").y;
      // "Arms reach overhead" at the far end of the roll.
      const armsOverhead = within(({ angles }) => shoulderElev(angles), 142, 180, 100);
      if (start === "kneeling") {
        startHints = { "root.y": 0.49, "root.z": 0, "root.pitch": 45, "hip.flex": 45, "knee.flex": 90, "ankle.dorsi": 15, "toes.ext": 60, "lumbar.flex": 12, "thoracic.flex": 8, "neck.flex": -8, "shoulder.elev": 65, ...arms };
        endHints = {
          "root.y": 0.222,
          "root.z": 0.43,
          "root.pitch": 67,
          "hip.flex": 1,
          "knee.flex": 41,
          "ankle.dorsi": 18,
          "toes.ext": 70,
          "lumbar.flex": 10,
          "thoracic.flex": 0,
          "neck.flex": -4,
          ...arms,
          "shoulder.elev": 146,
          "shoulder.plane": 103,
          "shoulder.twist": 25,
          "clavicle.prot": 12,
          "clavicle.elev": 14,
          "forearm.pron": 75,
          "wrist.flex": 9,
          "wrist.dev": -8,
          "elbow.flex": 5,
        };
        // "With your hips stacked vertically above your knees, position the ab wheel directly under your shoulders"
        startGoals = [within(({ frame }) => mid(body, frame, "hip").z - mid(body, frame, "knee").z, -0.03, 0.03, 300), shoulderOverWheel];
        // "If you have the strength to do so with proper form, you can finish rolling out when your chest is almost
        // touching the ground": as far as this lifter's shoulders can hold the reach, the shoulders 33 to 39 cm up
        // (lower, they fall 8% short of the torque) and the body nearly straight from the knees.
        endGoals = [within(({ frame }) => shoulderY(frame), 0.33, 0.39, 300), within(({ frame }) => hipAngle(body, frame), 160, 172, 200), armsOverhead];
        // The hips open as the arms rise, from about 40° of flexion with the arms at 60° to a nearly straight body with
        // them overhead, so neither leads the other.
        own.push(
          within(({ angles }) => {
            const hip = SIDES.reduce((sum, side) => sum + deg(angles[`hip_${side}.flex`]), 0) / 2;
            return hip - (40 - (shoulderElev(angles) - 60) * 0.4);
          }, -8, 8, 100),
        );
      } else if (start === "extendedHip") {
        startHints = {
          "root.y": 0.415,
          "root.z": 0.26,
          "root.pitch": 35,
          "hip.flex": 3,
          "knee.flex": 76,
          "ankle.dorsi": 20,
          "toes.ext": 65,
          "lumbar.flex": 8,
          "thoracic.flex": 1,
          "neck.flex": -10,
          ...arms,
          "shoulder.elev": 46,
          "shoulder.plane": 98,
          "shoulder.twist": 2,
          "clavicle.prot": 10,
          "forearm.pron": 83,
          "wrist.flex": -8,
          "wrist.dev": 4,
        };
        endHints = {
          "root.y": 0.228,
          "root.z": 0.427,
          "root.pitch": 70,
          "hip.flex": 5,
          "knee.flex": 42,
          "ankle.dorsi": 11,
          "toes.ext": 63,
          "lumbar.flex": 10,
          "thoracic.flex": 1,
          "neck.flex": -6,
          ...arms,
          "shoulder.elev": 150,
          "shoulder.plane": 105,
          "shoulder.twist": 30,
          "clavicle.prot": 8,
          "clavicle.elev": 13,
          "forearm.pron": 79,
          "wrist.flex": -7,
          "wrist.dev": -7,
          "elbow.flex": 4,
        };
        startGoals = [shoulderOverWheel];
        // "you can finish rolling out when your chest is almost touching the ground", as far as the shoulders hold it:
        // the same 33 to 39 cm up as from the knees, where 30 cm fell 9% short of the torque.
        endGoals = [within(({ frame }) => shoulderY(frame), 0.33, 0.39, 300), armsOverhead];
        // "Lower your hips forward until you can draw a straight line from your thighs through your hips to your
        // lower back", and they stay there, the line kept by the hips and not by arching them past straight.
        own.push(
          within(({ frame }) => hipAngle(body, frame), 165, 169, 200),
          ...SIDES.map((side) => angleWithin(body, `hip_${side}.flex`, -4, 10, 100)),
          // With the hips held the upper back took up the change and rounded 7° and back on the way out.
          angleWithin(body, "thoracic.flex", 0, 4.5, 80),
        );
      } else {
        const plankStart = plankHints("tall");
        startHints = { ...plankStart, "root.y": 0.56, ...arms, "shoulder.elev": 70 };
        endHints = {
          ...plankStart,
          "root.y": 0.526,
          "root.z": -0.415,
          "root.pitch": 65,
          "ankle.dorsi": 17,
          "toes.ext": 40,
          "lumbar.flex": 8,
          "thoracic.flex": -2,
          "neck.flex": -9,
          ...arms,
          "shoulder.elev": 100,
          "shoulder.plane": 99,
          "shoulder.twist": 23,
          "clavicle.prot": 4,
          "clavicle.elev": 4,
          "forearm.pron": 81,
          "wrist.dev": -10,
          "elbow.flex": 1,
        };
        startGoals = [within(({ frame }) => wheel.axle(frame).z - mid(body, frame, "shoulder").z, -0.005, 0.015, 400)];
        // "If you have a high level of core strength, you can move farther forward through a range that provides your
        // desired intensity": 25 to 35 cm of wheel travel.
        endGoals = [within(({ frame }) => wheel.axle(frame).z - mid(body, frame, "shoulder").z, 0.25, 0.32, 300)];
        own.push(
          ...feet.flatMap((foot) => foot.goals),
          // The wheel only ever rolls out from under the shoulders: free of this, the path drew it back toward the feet first.
          within(({ frame }) => wheel.axle(frame).z - mid(body, frame, "shoulder").z, -0.005, 0.4, 600),
          within(({ frame }) => hipOffLine(body, frame), -0.02, 0.02, 300),
          ...SIDES.flatMap((side) => [
            angleWithin(body, `shoulder_${side}.elev`, 63, 115, 150),
            angleWithin(body, `hip_${side}.flex`, -4, 4, 60),
            angleWithin(body, `knee_${side}.flex`, 0, 6, 60),
            // Up on the toes as in a plank: the hands on the wheel's axle lift the shoulders 9 cm over a plank's, and the
            // foot left to itself lay flatter with the ankle at the calves' end range.
            angleWithin(body, `ankle_${side}.dorsi`, 8, 24, 60),
          ]),
          within(({ frame }) => hipAngle(body, frame), 173, 177, 200),
        );
      }

      const steady = [
        // On the toes the body pivots over them and the arms take the wheel out: free fore and aft, the path rocked the
        // whole body back first, drawing the wheel back with it.
        ...(start === "plank" ? [(frame: Frame) => frame.pos[0].z] : []),
        ...SIDES.flatMap((side) => [
        (frame: Frame) => anchorPoint(body, frame, `toe_${side}`).x,
        (frame: Frame) => anchorPoint(body, frame, `toe_${side}`).z,
        (frame: Frame) => anchorPoint(body, frame, `forefoot_${side}`).x,
        (frame: Frame) => anchorPoint(body, frame, `forefoot_${side}`).z,
        ...(start === "plank"
          ? []
          : [
              (frame: Frame) => anchorPoint(body, frame, `kneecap_${side}`).x,
              (frame: Frame) => anchorPoint(body, frame, `kneecap_${side}`).z,
              (frame: Frame) => frame.pos[body.index[`ankle_${side}`]].y,
              (frame: Frame) => frame.pos[body.index[`ankle_${side}`]].z,
            ]),
        ]),
      ];
      const checks: FormCheck[] = [
        elbowsStraight(cues.elbows),
        backFlat(cues.back),
        neckNeutral(cues.neck),
        wristsStraight(cues.wrists),
        {
          id: "start",
          label: start === "kneeling" ? "Hips over the knees, arms plumb under the shoulders" : "Arms plumb under the shoulders",
          cue: cues.start,
          evaluate: ({ frames, top }) => {
            const arm = armsOffPlumb(body, frames[top]);
            const hips = (mid(body, frames[top], "hip").z - mid(body, frames[top], "knee").z) * 100;
            return {
              pass: arm <= 10 && (start !== "kneeling" || Math.abs(hips) <= 6),
              measured: `arms ${arm.toFixed(0)}° off plumb${start === "kneeling" ? `, hips ${hips.toFixed(1)} cm ahead of the knees` : ""}`,
            };
          },
        },
        {
          id: "reach",
          label: start === "plank" ? "The wheel rolls out ahead of the shoulders" : "Arms reach overhead",
          cue: cues.reach,
          evaluate: ({ frames, angles, top, bottom }) => {
            if (start === "plank") {
              const travel = (wheel.axle(frames[bottom]).z - wheel.axle(frames[top]).z) * 100;
              return { pass: travel >= 15, measured: `wheel rolls ${travel.toFixed(0)} cm` };
            }
            const elev = shoulderElev(angles[bottom]);
            return { pass: elev >= 140, measured: `shoulders at ${elev.toFixed(0)}° of elevation` };
          },
        },
        ...(start === "kneeling"
          ? [
              {
                id: "unison",
                label: "Hips and arms move together",
                cue: cues.unison ?? cues.reach,
                evaluate: ({ frames, angles, top, bottom }) => {
                  const half = Math.round((top + bottom) / 2);
                  const share = (read: (f: number) => number) => (read(half) - read(top)) / (read(bottom) - read(top));
                  const hip = share((f) => hipAngle(body, frames[f]));
                  const arm = share((f) => shoulderElev(angles[f]));
                  return { pass: [hip, arm].every((v) => v >= 0.2 && v <= 0.8), measured: `halfway out, the hips have opened ${(hip * 100).toFixed(0)}% and the arms risen ${(arm * 100).toFixed(0)}% of their way` };
                },
              } satisfies FormCheck,
            ]
          : [hipsStill(body, cues.hips ?? cues.back)]),
      ];

      return {
        hints: { start: startHints, end: endHints },
        keyGoals: { start: startGoals, end: endGoals },
        goals: [
          ...unwound(body),
          ...wheel.goals,
          ...(knees?.goals ?? []),
          ...mirrored(body, ["knee", "ankle"]),
          ...mirroredAbout(body, "pelvis", ["knee", "ankle"]),
          ...mirroredAbout(body, "thoracic", ["elbow", "wrist"]),
          ...own,
          angleWithin(body, "lumbar.flex", 8, 12, 150),
          angleWithin(body, "thoracic.flex", -2, 8, 60),
          angleWithin(body, "neck.flex", -9, 6, 60),
          ...["lumbar", "thoracic"].flatMap((level) => [angleWithin(body, `${level}.twist`, -3, 3, 80), angleWithin(body, `${level}.bend`, -3, 3, 80)]),
          angleWithin(body, "neck.twist", -3, 3, 30),
          angleWithin(body, "neck.bend", -3, 3, 30),
        ],
        effort: true,
        steady,
        stiffness: { default: 0.3, root: 0.3 },
        progress: (frame: Frame) => wheel.axle(frame).z,
        ground: start === "plank" ? "toe_L" : "kneecap_L",
        props: [wheel.prop],
        propState: (frame: Frame) => [wheel.state(frame)],
        grasps: wheel.grasps,
        loads: [],
        support: {
          kind: "planted",
          contacts: [wheel.contact, ...(knees?.contacts ?? []), ...feet.map((foot) => foot.contact)],
          bars: [["grip_L", "grip_R"]],
        },
        required: [...(knees?.required ?? []), ...feet.flatMap((foot) => foot.required)],
        tempo: { lower: start === "plank" ? 2.0 : 2.5, bottom: 0.3, raise: 1.5, top: 0.5 },
        checks,
        cameraHint: { view: "Side", azimuthDeg: -70, elevationDeg: 15, zoom: 1.05 },
      };
    },
  });
}

/**
 * The stability ball, free to roll: its centre sits its radius up at x = `q[x]`, z = `q[z]` (extras the solver finds
 * with the pose), turned by how far it has rolled. `atRest` is where it starts.
 */
function rollingBallAt(body: Body, atRest: [number, number], dims: { x?: number; z: number }) {
  const prop = stabilityBallProp("ball");
  const centre = new Vector3();
  const read = (q: ArrayLike<number>, out: Vector3) =>
    out.set(dims.x === undefined ? atRest[0] : q[body.dofCount + dims.x], BALL_R, q[body.dofCount + dims.z]);
  /** A goal against the ball where it is in this pose. */
  const onBall = (goal: Goal): Goal => (context: GoalContext) => {
    read(context.q, centre);
    goal(context);
  };
  const turn = new Quaternion();
  const state = (extras: number[]): PropState => {
    const x = dims.x === undefined ? atRest[0] : extras[dims.x];
    const z = extras[dims.z];
    // Rolled `dz` along Z it turns about X by dz / r; `dx` along X, about Z by -dx / r.
    turn.setFromAxisAngle(new Vector3(1, 0, 0), (z - atRest[1]) / BALL_R).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), -(x - atRest[0]) / BALL_R));
    return { pos: [x, BALL_R, z], quat: [turn.x, turn.y, turn.z, turn.w] };
  };
  return { prop, centre, onBall, state, read };
}

/** A forearm resting on top of the ball where it is, the elbow over its own shoulder line, the hand clear of it. */
function forearmsOnBall(body: Body, ball: ReturnType<typeof rollingBallAt>) {
  return SIDES.flatMap((side): Goal[] => [
    ball.onBall(restOnBall(body, `forearmProx_${side}`, ball.centre, BALL_R, 200, 0.008)),
    ...[`forearmFront_${side}`, `forearmBack_${side}`, `palm_${side}`, `fistKnuckles_${side}`, `handBack_${side}`].map((a) =>
      ball.onBall(within(({ frame }) => anchorPoint(body, frame, a).distanceTo(ball.centre) - BALL_R, -0.004, 1, 120)),
    ),
  ]).concat(
    within(({ frame }) => anchorPoint(body, frame, "forearmProx_L").x - anchorPoint(body, frame, "forearmProx_R").x, 2 * ARM_X - 0.04, 2 * ARM_X + 0.04, 200),
    // The ball rolls with the forearms rather than the forearms sliding round it: they stay across its top.
    ball.onBall(within(({ frame }) => forearmsMid(body, frame).z - ball.centre.z, -0.05, 0.05, 200)),
    ball.onBall(within(({ frame }) => forearmsMid(body, frame).x - ball.centre.x, -0.02, 0.02, 200)),
  );
}
const forearmsMid = (body: Body, frame: Frame) => anchorPoint(body, frame, "forearmProx_L").add(anchorPoint(body, frame, "forearmProx_R")).multiplyScalar(0.5);
/** The ball rolls under the forearms, which it pushes straight up through its top: it rolls freely every way across the floor. */
const forearmBallContacts = (slip: Contact["slip"]): Contact[] => SIDES.map((side) => ({ kind: "rest", anchors: [`forearmProx_${side}`], slip }));

export interface BallPlankOptions {
  id: string;
  catalogId: string;
  name: string;
  cues: { line: string; sag: string; chest: string; neck: string; feet: string; move: string; still: string };
}

const plankBodyChecks = (body: Body, cues: BallPlankOptions["cues"]): FormCheck[] => [
  {
    id: "straight-line",
    label: "Straight line from the legs through the hips to the shoulders",
    cue: cues.line,
    evaluate: (context) => everyFrame(context, (frame) => Math.abs(hipOffLine(body, frame)) * 100, 4, " cm off the shoulder-ankle line"),
  },
  {
    id: "no-sag",
    label: "Lower back flat, not arched",
    cue: cues.sag,
    evaluate: (context) => everyFrame(context, (_, a) => -deg(a["lumbar.flex"]), 3, "° of lower-back arch"),
  },
  {
    id: "blades-apart",
    label: "Chest held up, shoulder blades not pinched",
    cue: cues.chest,
    evaluate: (context) => everyFrame(context, (_, a) => -Math.min(...SIDES.map((s) => deg(a[`clavicle_${s}.prot`]))), 0, "° of shoulder blade retraction"),
  },
  {
    id: "neutral-neck",
    label: "Neck near neutral",
    cue: cues.neck,
    evaluate: (context) => everyFrame(context, (_, a) => Math.abs(deg(a["neck.flex"])), 15, "° of neck bend"),
  },
];

/** The plank on the ball, toes on the floor, the ball where the extras put it. */
function ballPlank(body: Body, ballRest: [number, number], dims: { x?: number; z: number }, footX = FOOT_X) {
  const ball = rollingBallAt(body, ballRest, dims);
  const p = plank(body, "ball", { hands: false, footX });
  const goals: Goal[] = [
    ...p.goals,
    ...forearmsOnBall(body, ball),
    ...SIDES.flatMap((side) => [
      angleWithin(body, `wrist_${side}.flex`, -15, 15, 30),
      angleWithin(body, `wrist_${side}.dev`, -15, 15, 30),
      // Fists thumb side up, the forearms on their ulnar edges across the ball.
      angleWithin(body, `forearm_${side}.pron`, 0, 30, 60),
      angleWithin(body, `clavicle_${side}.prot`, 2, 14, 40),
      angleWithin(body, `clavicle_${side}.elev`, -2, 10, 40),
      // The upper arms swing straight forward and back, not out and in again.
      angleWithin(body, `shoulder_${side}.plane`, 87, 93, 60),
    ]),
    ...mirrored(body, ["elbow", "wrist"], dims.x !== undefined),
    within(({ angles }) => deg(angles["elbow_L.flex"] - angles["elbow_R.flex"]), -4, 4, 100),
    ...pelvisSquare(body),
    ...["lumbar", "thoracic"].flatMap((level) => [angleWithin(body, `${level}.twist`, -3, 3, 80), angleWithin(body, `${level}.bend`, -3, 3, 80)]),
    angleWithin(body, "neck.twist", -3, 3, 30),
    angleWithin(body, "neck.bend", -3, 3, 30),
  ];
  const feetStill = SIDES.flatMap((side) => [(frame: Frame) => anchorPoint(body, frame, `toe_${side}`).z, (frame: Frame) => anchorPoint(body, frame, `forefoot_${side}`).z]);
  return { ball, p, goals, feetStill };
}

/** Elbows on the ball, toes on the floor: the elbows drive the ball forward and pull it back, the body still. */
export function ballPlankRollout(options: BallPlankOptions) {
  const { cues } = options;
  return composeExercise({
    id: options.id,
    catalogId: options.catalogId,
    name: options.name,
    defaultLoadKg: 0,
    loadUnit: "total",
    setup(body) {
      const { ball, p, goals, feetStill } = ballPlank(body, [0, 0], { z: 0 });
      const elbowsAhead = (frame: Frame) => SIDES.reduce((sum, side) => sum + aheadOfShoulder(body, frame, side, "elbow"), 0) / 2;
      const end: PoseHints = { ...p.hints, "root.y": 0.58, "shoulder.elev": 118, "elbow.flex": 70 };
      return {
        hints: { start: p.hints, end },
        extras: 1,
        extraStart: [0],
        // "Lean forward enough that you can stack your shoulders directly above your elbows", then "Drive your elbows
        // forward to push the ball forward": 15 to 25 cm for a trained lifter.
        keyGoals: {
          start: [within(({ frame }) => elbowsAhead(frame), -0.02, 0.02, 300), within(({ q }) => q[body.dofCount], -0.005, 0.005, 300)],
          end: [within(({ frame }) => elbowsAhead(frame), 0.15, 0.22, 300)],
        },
        goals,
        effort: true,
        steady: [...feetStill, ...rootStill],
        stiffness: { default: 0.3, root: 0.3 },
        progress: (frame: Frame) => elbowsAhead(frame),
        ground: "toe_L",
        props: [ball.prop],
        propState: (_frame: Frame, extras: number[]) => [ball.state(extras)],
        contacts: { "ball.": { forearm_L: 0.02, forearm_R: 0.02, upperarm_L: 0.01, upperarm_R: 0.01 } },
        grips: "fist",
        loads: [],
        support: { kind: "planted", contacts: [...forearmBallContacts([0, 0, 1]), ...p.contacts] },
        required: p.required,
        tempo: { lower: 2.0, bottom: 0.3, raise: 1.5, top: 0.5 },
        checks: [
          ...plankBodyChecks(body, cues),
          {
            id: "elbows-forward",
            label: "Elbows drive the ball forward",
            cue: cues.move,
            evaluate: ({ frames, bottom }) => {
              const ahead = elbowsAhead(frames[bottom]) * 100;
              return { pass: ahead >= 10, measured: `elbows ${ahead.toFixed(0)} cm ahead of the shoulders` };
            },
          },
          hipsStill(body, cues.still),
        ],
        cameraHint: { view: "Side", azimuthDeg: -70, elevationDeg: 15, zoom: 1.05 },
      };
    },
  });
}

/** Elbows on the ball, toes on the floor: the elbows stir a small circle, the ball rolling under them, the body still. */
export function stirThePot(options: BallPlankOptions) {
  const { cues } = options;
  return composeExercise({
    id: options.id,
    catalogId: options.catalogId,
    name: options.name,
    defaultLoadKg: 0,
    loadUnit: "total",
    laterality: "asymmetrical",
    setup(body) {
      const { ball, p, goals, feetStill } = ballPlank(body, [0, 0], { x: 1, z: 0 }, 0.12);
      // "Moving in a very small circle is recommended if you are new to this exercise": 6 cm round.
      const R = 0.06;
      const elbows = (frame: Frame) => mid(body, frame, "elbow");
      const elbowsAt = (dx: number, dz: number): Goal[] => [
        within(({ frame }) => elbows(frame).x - dx, -0.01, 0.01, 300),
        within(({ frame }) => aheadOfShoulder(body, frame, "L", "elbow") / 2 + aheadOfShoulder(body, frame, "R", "elbow") / 2 - dz, -0.01, 0.01, 300),
      ];
      const at = (dx: number, dz: number, label: string): WaypointSpec => ({
        hints: { ...p.hints, "shoulder.elev": 85 + (dz / R) * 8, "shoulder_L.plane": 90 - (dx / R) * 6, "shoulder_R.plane": 90 + (dx / R) * 6 },
        goals: elbowsAt(dx, dz),
        extras: [dz, dx],
        duration: 0.6,
        hold: 0,
        ease: "linear",
        progress: (frame: Frame) => (dx !== 0 ? elbows(frame).x : aheadOfShoulder(body, frame, "L", "elbow")),
        label,
      });
      const angleRound = (frame: Frame) => {
        const e = elbows(frame);
        const ahead = (aheadOfShoulder(body, frame, "L", "elbow") + aheadOfShoulder(body, frame, "R", "elbow")) / 2;
        return { x: e.x, z: ahead };
      };
      const held: Goal[] = [
        ...SIDES.flatMap((side) => [
          angleWithin(body, `elbow_${side}.flex`, 72, 88, 60),
          angleWithin(body, `hip_${side}.flex`, -2, 2, 80),
          // The forearms keep their turn on the ball as the elbows circle; left free it wanders 45° round the circle
          // and doesn't come back to where the circle began.
          angleWithin(body, `shoulder_${side}.twist`, -62, -48, 80),
          angleWithin(body, `forearm_${side}.pron`, 10, 30, 60),
          // And the fists ride the wrists' stops, swinging 30° through each circle and snapping back across the seam.
          angleWithin(body, `wrist_${side}.flex`, -6, 6, 60),
          angleWithin(body, `wrist_${side}.dev`, -2, 10, 40),
        ]),
        angleWithin(body, "neck.flex", -2, 2, 100),
      ];
      return {
        hints: { start: p.hints, end: p.hints },
        // Key 1 is a quarter round: forward, then left, back and right, counterclockwise seen from above.
        waypoints: [at(0, -R, "To the back"), at(-R, 0, "To the right"), at(0, R, "To the front"), at(R, 0, "To the left")],
        loopMode: "cycle",
        extras: 2,
        extraStart: [0, 0],
        goals: [...goals, ...held],
        effort: true,
        steady: [...feetStill, ...rootStill],
        keyGoals: { start: [], end: [] },
        stiffness: { default: 0.3, root: 0.3 },
        progress: (frame: Frame) => elbows(frame).x,
        ground: "toe_L",
        props: [ball.prop],
        propState: (_frame: Frame, extras: number[]) => [ball.state(extras)],
        contacts: { "ball.": { forearm_L: 0.02, forearm_R: 0.02, upperarm_L: 0.01, upperarm_R: 0.01 } },
        grips: "fist",
        loads: [],
        support: { kind: "planted", contacts: [...forearmBallContacts("free"), ...p.contacts] },
        required: p.required,
        checks: [
          ...plankBodyChecks(body, cues),
          {
            id: "circle",
            label: "Elbows trace a small circle",
            cue: cues.move,
            evaluate: ({ frames }) => {
              const points = frames.map(angleRound);
              const width = span(points.map((v) => v.x)) * 50;
              const depth = span(points.map((v) => v.z)) * 50;
              return { pass: [width, depth].every((r) => r >= 4 && r <= 12), measured: `a loop ${width.toFixed(1)} cm across and ${depth.toFixed(1)} cm fore and aft in radius` };
            },
          },
          hipsStill(body, cues.still),
        ],
        cameraHint: { view: "Angle", azimuthDeg: -50, elevationDeg: 30, zoom: 1.1 },
      };
    },
  });
}

/** Forearm plank rocked forward at the ankles and back, the forearms and toes where they are. */
export function bodySaw(options: BallPlankOptions) {
  const { cues } = options;
  return composeExercise({
    id: options.id,
    catalogId: options.catalogId,
    name: options.name,
    defaultLoadKg: 0,
    loadUnit: "total",
    setup(body) {
      const p = plank(body, "forearm", { elbowsFree: true });
      const shouldersAhead = (frame: Frame) => -SIDES.reduce((sum, side) => sum + aheadOfShoulder(body, frame, side, "elbow"), 0) / 2;
      const end: PoseHints = { ...p.hints, "root.z": -0.35, "root.pitch": 80, "shoulder.elev": 62, "elbow.flex": 70, "ankle.dorsi": -15 };
      const feetStill = SIDES.flatMap((side) => [(frame: Frame) => anchorPoint(body, frame, `toe_${side}`).z, (frame: Frame) => anchorPoint(body, frame, `forefoot_${side}`).z]);
      return {
        hints: { start: p.hints, end },
        keyGoals: {
          start: [within(({ frame }) => shouldersAhead(frame), -0.02, 0.02, 300)],
          // "Press through your feet to rock your body back forward as you move at your ankles like you would during
          // the lifting phase of a calf raise. Doing so will prompt your elbows to bend further."
          end: [within(({ frame }) => shouldersAhead(frame), 0.08, 0.12, 300)],
        },
        goals: [
          ...p.goals,
          ...["lumbar", "thoracic"].flatMap((level) => [angleWithin(body, `${level}.twist`, -3, 3, 40), angleWithin(body, `${level}.bend`, -3, 3, 40)]),
          angleWithin(body, "neck.twist", -3, 3, 30),
          angleWithin(body, "neck.bend", -3, 3, 30),
        ],
        effort: true,
        steady: [
          ...feetStill,
          ...SIDES.flatMap((side) => [`palm_${side}`, `forearmProx_${side}`]).flatMap((a) => [
            (frame: Frame) => anchorPoint(body, frame, a).x,
            (frame: Frame) => anchorPoint(body, frame, a).z,
          ]),
        ],
        stiffness: { default: 0.3, root: 0.3 },
        progress: shouldersAhead,
        ground: "toe_L",
        loads: [],
        grips: "flat-floor",
        support: { kind: "planted", contacts: p.contacts },
        required: p.required,
        tempo: { lower: 1.5, bottom: 0.3, raise: 1.5, top: 0.3 },
        checks: [
          ...plankBodyChecks(body, cues),
          {
            id: "rocks-forward",
            label: "Shoulders rock forward past the elbows",
            cue: cues.move,
            evaluate: ({ frames, bottom }) => {
              const ahead = shouldersAhead(frames[bottom]) * 100;
              return { pass: ahead >= 6, measured: `shoulders ${ahead.toFixed(0)} cm ahead of the elbows` };
            },
          },
          hipsStill(body, cues.still),
        ],
        cameraHint: { view: "Side", azimuthDeg: -70, elevationDeg: 15, zoom: 1.05 },
      };
    },
  });
}

export interface BallRolloutOptions {
  id: string;
  catalogId: string;
  name: string;
  cues: { line: string; upright: string; elbows: string; reach: string; neck: string; back: string };
}

/**
 * Tall kneeling, palms on the ball in front: the body leans forward as one piece from the knees and the ball rolls
 * out under the hands, then back. The palms push the ball down through its top, which it carries while it rolls.
 */
export function ballRollout(options: BallRolloutOptions) {
  const { cues } = options;
  return composeExercise({
    id: options.id,
    catalogId: options.catalogId,
    name: options.name,
    defaultLoadKg: 0,
    loadUnit: "total",
    setup(body) {
      const knees = kneel(body);
      const ball = rollingBallAt(body, [0, 0.55], { z: 0 });
      const kneeToShoulder = (frame: Frame) => {
        const v = mid(body, frame, "shoulder").sub(mid(body, frame, "knee"));
        return deg(Math.atan2(v.y, v.z));
      };
      const hands: Goal[] = SIDES.flatMap((side) => [
        ...["palm", "palmHeel", "knuckles"].map((a) => ball.onBall(restOnBall(body, `${a}_${side}`, ball.centre, BALL_R, 120, 0.004))),
        ...["fingertips", "handBack"].map((a) => ball.onBall(within(({ frame }) => anchorPoint(body, frame, `${a}_${side}`).distanceTo(ball.centre) - BALL_R, -0.004, 1, 120))),
        within(({ frame }) => anchorPoint(body, frame, `knuckles_${side}`).z - anchorPoint(body, frame, `palmHeel_${side}`).z, 0.04, 1, 60),
        holdWithin((frame) => sideSign(side) * anchorPoint(body, frame, `palm_${side}`).x, 0.15, 0.21, 200),
        angleWithin(body, `elbow_${side}.flex`, 0, 6, 60),
        angleWithin(body, `clavicle_${side}.prot`, 0, 14, 40),
        angleWithin(body, `clavicle_${side}.elev`, 0, 16, 40),
        angleWithin(body, `hip_${side}.abd`, -2, 6, 80),
        angleWithin(body, `hip_${side}.rot`, -6, 6, 80),
        ...["forearmFront", "forearmBack", "forearmMid", "elbowCrook"].map((a) =>
          ball.onBall(within(({ frame }) => anchorPoint(body, frame, `${a}_${side}`).distanceTo(ball.centre) - BALL_R, 0.01, 2, 150)),
        ),
      ]).concat(mirrored(body, ["elbow", "wrist", "knee", "ankle"]), mirroredAbout(body, "pelvis", ["ankle"]), pelvisSquare(body, true), clavicleWithArm);
      // "You can finish rolling out when your head is almost contacting the ball": the face kept 3 cm off it.
      const headClear = ["brow", "nose", "headTop", "chest"].map((a) => ball.onBall(within(({ frame }) => anchorPoint(body, frame, a).distanceTo(ball.centre) - BALL_R, 0.03, 2, 200)));
      const start: PoseHints = { "root.y": 0.53, "root.z": 0, "root.pitch": 0, "hip.flex": 0, "knee.flex": 90, "ankle.dorsi": 15, "toes.ext": 60, "lumbar.flex": 2, "thoracic.flex": 2, "shoulder.elev": 52, "shoulder.plane": 85, "elbow.flex": 2, "forearm.pron": 80, "wrist.flex": -40 };
      const end: PoseHints = { ...start, "root.y": 0.332, "root.z": 0.357, "root.pitch": 49, "hip.flex": -0.7, "knee.flex": 58, "ankle.dorsi": 21, "toes.ext": 49, "shoulder.elev": 136, "shoulder.plane": 88, "shoulder.twist": -6, "forearm.pron": 64, "wrist.flex": -12, "wrist.dev": 2, "clavicle.elev": 8, "clavicle.prot": 2 };
      return {
        hints: { start, end },
        // Two keys, each seeding where the ball has rolled to: from the start's ball the solver can't reach out the
        // 85 cm to the end's.
        waypoints: [
          {
            hints: start,
            // "with your knees hip width apart, kneel with the ball in front of you as your torso and thighs are fully
            // upright", the ball "as far in front of you while keeping your torso fully upright".
            goals: [within(({ frame }) => kneeToShoulder(frame), 88, 92, 300)],
            extras: [0.55],
            duration: 1.5,
            hold: 0.5,
            label: "Roll back",
          },
          {
            hints: end,
            // A trained lifter rolls out until the body is 35 to 40° off the floor, the head almost at the ball.
            goals: [within(({ frame }) => kneeToShoulder(frame), 35, 40, 300)],
            extras: [1.4],
            duration: 2.5,
            hold: 0.3,
            label: "Roll out",
          },
        ],
        loopMode: "cycle",
        extras: 1,
        extraStart: [0.55],
        keyGoals: { start: [], end: [] },
        goals: [
          ...unwound(body),
          ...knees.goals,
          ...hands,
          ...headClear,
          within(({ frame }) => hipAngle(body, frame), 176, 180, 200),
          angleWithin(body, "lumbar.flex", 2, 6, 80),
          angleWithin(body, "thoracic.flex", -2, 6, 60),
          angleWithin(body, "neck.flex", -8, 6, 60),
          ...["lumbar", "thoracic"].flatMap((level) => [angleWithin(body, `${level}.twist`, -3, 3, 80), angleWithin(body, `${level}.bend`, -3, 3, 80)]),
          angleWithin(body, "neck.twist", -3, 3, 30),
          angleWithin(body, "neck.bend", -3, 3, 30),
        ],
        effort: true,
        steady: SIDES.flatMap((side) => [
          ...["kneecap", "toe", "forefoot"].flatMap((a) => [(frame: Frame) => anchorPoint(body, frame, `${a}_${side}`).x, (frame: Frame) => anchorPoint(body, frame, `${a}_${side}`).z]),
          (frame: Frame) => frame.pos[body.index[`ankle_${side}`]].y,
          (frame: Frame) => frame.pos[body.index[`ankle_${side}`]].z,
        ]),
        stiffness: { default: 0.3, root: 0.3 },
        progress: (frame: Frame) => -kneeToShoulder(frame),
        ground: "kneecap_L",
        props: [ball.prop],
        propState: (_frame: Frame, extras: number[]) => [ball.state(extras)],
        contacts: { "ball.": { hand_L: 0.01, hand_R: 0.01, forearm_L: 0.01, forearm_R: 0.01 } },
        grips: "flat-floor",
        loads: [],
        support: {
          kind: "planted",
          contacts: [...SIDES.map((side): Contact => ({ kind: "rest", anchors: ["palmHeel", "palm", "knuckles"].map((a) => `${a}_${side}`), slip: [0, 0, 1] })), ...knees.contacts],
        },
        required: knees.required,
        tempo: { lower: 2.5, bottom: 0.3, raise: 1.5, top: 0.5 },
        checks: [
          {
            id: "body-line",
            label: "Straight line from the knees through the hips to the shoulders",
            cue: cues.line,
            evaluate: (context) => everyFrame(context, (frame) => 180 - hipAngle(body, frame), 6, "° of bend at the hips"),
          },
          {
            id: "upright-start",
            label: "Starts upright",
            cue: cues.upright,
            evaluate: ({ frames, top }) => {
              const lean = 90 - kneeToShoulder(frames[top]);
              return { pass: Math.abs(lean) <= 5, measured: `body ${lean.toFixed(0)}° off upright` };
            },
          },
          elbowsStraight(cues.elbows),
          {
            id: "reach",
            label: "Arms reach overhead as the body leans out",
            cue: cues.reach,
            evaluate: ({ angles, frames, bottom }) => {
              const elev = shoulderElev(angles[bottom]);
              const line = kneeToShoulder(frames[bottom]);
              return { pass: elev >= 120 && line <= 50, measured: `shoulders at ${elev.toFixed(0)}° of elevation, body ${line.toFixed(0)}° off the floor` };
            },
          },
          neckNeutral(cues.neck),
          backFlat(cues.back),
        ],
        cameraHint: { view: "Side", azimuthDeg: -70, elevationDeg: 15, zoom: 1.05 },
      };
    },
  });
}
