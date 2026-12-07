import { Vector3 } from "three";
import { anchorPoint, SIDES, sideSign, type Body, type Frame, type PoseHints, type Side } from "../body";
import { everyFrame } from "../checks";
import { footContact, type FormCheck } from "../exercise";
import { carryProp, graspProp } from "../grasp";
import { deg } from "../math";
import { dumbbellProp, propHandles } from "../machines";
import { wallPanelMachine } from "../machines/wall-panel";
import { plantBothFeet, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, kneeOffFootLine, lockAngle, mirrored, restOnPlane, within, type Goal } from "../solver";
import { DUMBBELL_REACH, dumbbellsOffTrunk, feetFlatCheck, solesOnFloor, upperArmOut } from "./_dumbbells";
import { holdShouldersSet } from "./_arms";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

/** Hip joint above the knee joint, in metres: zero is a thigh parallel to the floor. */
function thighAboveParallel(body: Body, frame: Frame, side: Side): number {
  return frame.pos[body.index[`hip_${side}`]].y - frame.pos[body.index[`knee_${side}`]].y;
}

/** The wall's face, 1 cm behind where the heels stood before stepping out "two foot lengths" (about 52 cm). */
const WALL_Z = -0.48;
const HEEL_Z = WALL_Z + 0.52;
/** "Near shoulder width apart". */
const STANCE_X = 0.17;
const BACK = ["sacrum", "upperBack"] as const;

const offWall = (body: Body, frame: Frame, anchor: string) => anchorPoint(body, frame, anchor).z - WALL_Z;

/** A hex head's corner radius: how far it reaches round its handle at most. */
const HEAD_CORNER = 0.0935;
const along = new Vector3();
const grip = new Vector3();
/**
 * Keeps each dumbbell's rear head off the wall: with the palms facing the thighs the handle runs front to back, and
 * its far face reaches 16 cm behind the hand while the shoulders sit about 11 cm off the wall.
 */
function headsOffWall(body: Body, weight: number): Goal {
  return ({ frame, push }) => {
    for (const side of SIDES) {
      anchorPoint(body, frame, `grip_${side}`, grip);
      along.set(0, 0, 1).applyQuaternion(frame.rot[body.index[`wrist_${side}`]]);
      const back = Math.min(1, Math.abs(along.z));
      push(weight * Math.min(0, grip.z - back * DUMBBELL_REACH - Math.sqrt(1 - back * back) * HEAD_CORNER - WALL_Z - 0.015));
    }
  };
}

export type WallKind = "squat" | "sit";

const CUES = {
  knees: "Keep your knees aligned with your feet rather than letting either knee cave inward relative to that side’s foot.",
  hold: "When using a pair of dumbbells or kettlebells, hold them at your sides with straight elbows as your palms face in toward your thighs and your arms are directed down toward the ground.",
  squat: {
    back: "Keep the soles of your feet fully in contact with the ground as you continue keeping your upper back and pelvis in contact with the wall.",
    depth: "Bend at your knees and hips to squat down as you slide your back down the wall in a controlled manner until your thighs are approximately parallel to the ground or somewhat below that point.",
  },
  sit: {
    back: "Keep the soles of your feet fully in contact with the ground as you continue keeping your back and pelvis in contact with the wall.",
    depth: "Bend at your knees and hips to squat down as you slide your back down the wall in a controlled manner until your thighs are approximately parallel to the ground.",
  },
};

export function weightedWall(kind: WallKind) {
  const squat = kind === "squat";
  const cues = CUES[kind];
  const checks: FormCheck[] = [
    {
      id: "back-on-wall",
      label: "Pelvis and upper back stay on the wall",
      cue: cues.back,
      evaluate: (context) => everyFrame(context, (frame) => Math.max(...BACK.map((anchor) => offWall(context.body, frame, anchor))) * 1000, 15, " mm off the wall"),
    },
    {
      id: "knees-over-feet",
      label: "Knees stay over the feet",
      cue: CUES.knees,
      evaluate: (context) =>
        everyFrame(context, (frame) => Math.max(...SIDES.map((side) => Math.abs(kneeOffFootLine(context.body, frame, side)))) * 100, 4, " cm off the toe line"),
    },
    feetFlatCheck(cues.back),
    {
      id: "arms-by-sides",
      label: "Dumbbells held at the sides on straight arms",
      cue: CUES.hold,
      evaluate: (context) =>
        everyFrame(
          context,
          (frame, a) =>
            Math.max(...SIDES.flatMap((side) => [Math.abs(upperArmOut(context.body, frame, side)) * (10 / 12), deg(a[`elbow_${side}.flex`])])),
          10,
          "° (elbow bend, or the arm off plumb scaled to a 12° limit)",
        ),
    },
    squat
      ? {
          id: "parallel",
          label: "Thighs reach parallel or a little below",
          cue: cues.depth,
          evaluate: ({ body, frames, bottom }) => {
            const above = Math.max(...SIDES.map((side) => thighAboveParallel(body, frames[bottom], side)));
            return { pass: above <= 0.04 && above >= -0.08, measured: `hip finishes ${(above * 100).toFixed(1)} cm above the knee` };
          },
        }
      : {
          id: "parallel",
          label: "Thighs held parallel",
          cue: cues.depth,
          evaluate: (context) =>
            everyFrame(context, (frame) => Math.max(...SIDES.map((side) => Math.abs(thighAboveParallel(context.body, frame, side)))) * 100, 4, " cm off level"),
        },
  ];
  if (squat) {
    checks.push(
      {
        id: "knees-straight-top",
        label: "Knees straight at the top",
        cue: "After finishing adjusting your foot position, your knees should be straight.",
        evaluate: ({ angles, top }) => {
          const knee = Math.max(...SIDES.map((side) => deg(angles[top][`knee_${side}.flex`])));
          return { pass: knee <= 8, measured: `knees ${knee.toFixed(0)}° bent at the top` };
        },
      },
      checkControlledLowering(cues.depth, "toStart"),
    );
  }

  return composeExercise({
    id: squat ? "weighted-wall-squat" : "weighted-wall-sit",
    catalogId: squat ? "2055c6f170d8805a9d5eecd8e9c9d85a" : "2055c6f170d880c7b7b7f7e7d69c809a",
    name: squat ? "Weighted Wall Squat" : "Weighted Wall Sit",
    defaultLoadKg: 12,
    loadUnit: "perSide",
    machines: wallPanelMachine({ pos: [0, 0, WALL_Z] }),
    setup(body, ctx) {
      const face = ctx.machine!.surfaces!.face;
      const origin = new Vector3(...face.origin);
      const normal = new Vector3(...face.normal);
      const handle = propHandles("prop-dumbbell").grip;
      const props = [dumbbellProp("dbL"), dumbbellProp("dbR")];
      const grasps = [graspProp("L", "dbL", handle), graspProp("R", "dbR", handle)];
      const arms: PoseHints = { "shoulder.elev": 10, "shoulder.plane": 40, "elbow.flex": 4, "forearm.pron": 0 };
      const tall = { ...POSTURE_HINTS.standing, "root.z": WALL_Z + 0.12, "root.pitch": -8, "hip.flex": -6, "knee.flex": 2, "ankle.dorsi": -6, ...arms };
      const sit = { ...tall, "root.y": 0.5, "root.pitch": -2, "hip.flex": 90, "hip.abd": 8, "knee.flex": 92, "ankle.dorsi": 4, "shoulder.elev": 14 };
      const level = SIDES.map((side) => within(({ frame }) => thighAboveParallel(body, frame, side), squat ? -0.05 : -0.02, squat ? 0.01 : 0.02, 300));
      return {
        hints: { start: squat ? tall : sit, end: sit },
        isometric: !squat,
        goals: [
          ...plantBothFeet(body, STANCE_X, HEEL_Z, 0.18, 0, 140),
          mirrored(body, 60),
          ...BACK.map((anchor) => restOnPlane(body, anchor, origin, normal, 300, 0.006)),
          ...SIDES.flatMap((side) => [
            within(({ frame }) => kneeOffFootLine(body, frame, side), -0.025, 0.025, 300),
            angleWithin(body, `elbow_${side}.flex`, 3, 10, 60),
            angleWithin(body, `forearm_${side}.pron`, -15, 15, 40),
            angleWithin(body, `shoulder_${side}.elev`, 4, 11, 60),
            angleWithin(body, `shoulder_${side}.twist`, -12, 12, 60),
            angleWithin(body, `wrist_${side}.flex`, -8, 8, 60),
            angleWithin(body, `wrist_${side}.dev`, -8, 8, 60),
            within(({ frame }) => sideSign(side) * (anchorPoint(body, frame, `grip_${side}`).x - frame.pos[body.index[`hip_${side}`]].x), 0.15, 0.3, 300),
          ]),
          ...holdShouldersSet(body, SIDES, { elev: [-6, 10], prot: [-8, 4] }),
          dumbbellsOffTrunk(body, 300),
          headsOffWall(body, 2000),
          lockAngle(body, "lumbar.flex", 0, 40),
          lockAngle(body, "thoracic.flex", 0, 40),
          lockAngle(body, "neck.flex", 0, 8),
          ...(squat ? [] : level),
        ],
        effort: true,
        keyGoals: squat
          ? { start: SIDES.map((side) => angleWithin(body, `knee_${side}.flex`, 0, 6, 60)), end: level }
          : { start: [], end: [] },
        stiffness: { default: 0.3, root: 0.3 },
        tempo: squat ? hypertrophyTempo("toStart") : undefined,
        progress: (frame) => -frame.pos[body.index.hip_L].y,
        ground: "heel_L",
        props,
        propState: (frame) => props.map((prop) => carryProp(body, frame, prop, grasps)),
        grasps,
        loads: SIDES.map((side) => ({ anchor: `grip_${side}`, share: 1, grip: "hang" as const })),
        support: {
          kind: "planted",
          contacts: [...SIDES.map((side) => footContact(side)), { kind: "rest", anchors: [...BACK], normal: [0, 0, 1] }],
        },
        required: [
          ...solesOnFloor(),
          ...BACK.map((anchor) => ({ label: anchor === "sacrum" ? "Pelvis on the wall" : "Upper back on the wall", anchor, part: "wall-panel.face", allowSlide: squat })),
        ],
        phaseLabels: squat ? undefined : ["Hold", "Hold", "Hold", "Hold"],
        checks,
        cameraHint: { view: "Side", azimuthDeg: -70, elevationDeg: 8 },
      };
    },
  });
}
