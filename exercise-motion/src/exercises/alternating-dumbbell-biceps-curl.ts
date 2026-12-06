import { anchorPoint, SIDES, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { carryProp, graspProp } from "../grasp";
import { deg, rad } from "../math";
import { dumbbellProp, propHandles } from "../machines";
import { plantBothFeet, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, within, type Goal } from "../solver";
import {
  dumbbellsClearOfBody,
  elbowBend,
  elbowHingeYaw,
  handAcross,
  handleOffAcross,
  solesOnFloor,
  torsoLean,
  upperArmForward,
  upperArmOut,
} from "./_dumbbells";
import { checkShouldersSet, holdShouldersSet, type ShouldersSet } from "./_arms";

/** Elbow bend at the top of each curl, and the forearm turn there: underhand. */
const TOP_FLEX = 134;
const TOP_PRONATION = -75;
/** How far forward of hanging the upper arm may drift, and how far out from the side it may sit, in degrees. */
const ARM_FORWARD = 15;
const ARM_OUT = 20;

/**
 * The forearm the catalog asks for at elbow bend `flex` (radians): neutral while the arm hangs, turned fully
 * underhand by the top, in step with the curl.
 */
const pronationFor = (flex: number) => rad(TOP_PRONATION) * Math.min(1, Math.max(0, (flex - rad(6)) / rad(TOP_FLEX - 6)));

const one = (read: (frame: Frame) => number, lo: number, hi: number, weight: number): Goal =>
  within(({ frame }) => read(frame), lo, hi, weight);

const armDown = (body: Body, side: Side): Goal[] => [
  angleWithin(body, `elbow_${side}.flex`, 3, 7, 60),
  one((frame) => handleOffAcross(body, frame, side), 82, 90, 3),
  one((frame) => upperArmOut(body, frame, side), 6, 8, 3),
];
const armUp = (body: Body, side: Side): Goal[] => [
  angleWithin(body, `elbow_${side}.flex`, TOP_FLEX, 148, 60),
  one((frame) => handleOffAcross(body, frame, side), 0, 30, 3),
  one((frame) => upperArmOut(body, frame, side), 14, 16, 3),
];

/** The resting arm, held where it hangs while the other one works. */
const resting = (body: Body, side: Side) => [
  (frame: Frame) => upperArmForward(body, frame, side),
  (frame: Frame) => upperArmOut(body, frame, side),
  (frame: Frame) => elbowBend(body, frame, side),
  (frame: Frame) => handleOffAcross(body, frame, side),
];

/** The shoulders set, narrowed: a curling arm left the whole default range drew its collarbone forward 18°. */
const SET: ShouldersSet = { elev: [-6, 10], prot: [-8, 4] };

const checks: FormCheck[] = [
  {
    id: "one-arm-at-a-time",
    label: "One arm curls while the other rests",
    cue: "While keeping one dumbbell resting at your side with an extended elbow, curl the other dumbbell upward by bending at your elbow.",
    evaluate: ({ angles }) => {
      let worst = 0;
      for (const a of angles) worst = Math.max(worst, Math.min(deg(a["elbow_L.flex"]), deg(a["elbow_R.flex"])));
      return { pass: worst <= 25, measured: `the resting elbow bends ${worst.toFixed(0)}° at most while the other curls` };
    },
  },
  {
    id: "both-arms-work",
    label: "Each arm curls in turn",
    cue: "Repeat steps 1 and 2 with your other arm.",
    evaluate: ({ angles }) => {
      const top = Math.min(...SIDES.map((side) => Math.max(...angles.map((a) => deg(a[`elbow_${side}.flex`])))));
      return { pass: top >= TOP_FLEX - 4, measured: `each elbow bends to at least ${top.toFixed(0)}° (target ${TOP_FLEX - 4}°)` };
    },
  },
  {
    id: "supinates-as-it-curls",
    label: "Forearm turns from neutral to underhand",
    cue: "While curling the dumbbell upward, simultaneously rotate your forearm into an underhand grip position that results in your palm facing back toward you when your elbow is fully flexed.",
    evaluate: (context) =>
      everyFrame(
        context,
        (_, a) => Math.max(...SIDES.map((side) => Math.abs(deg(a[`forearm_${side}.pron`] - pronationFor(a[`elbow_${side}.flex`]))))),
        15,
        "° off the forearm turn the elbow's bend calls for",
      ),
  },
  {
    id: "upright-stance",
    label: "Stands upright",
    cue: "Stand upright with approximately a hip-width stance.",
    evaluate: (context) => everyFrame(context, (frame) => Math.abs(torsoLean(context.body, frame)), 8, "° of torso lean"),
  },
  {
    id: "upper-arms-fixed",
    label: "Upper arms stay by the sides",
    cue: "Keep your upper arm fixed at your side (rather than allowing your upper arm to swing forward).",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) =>
          Math.max(
            ...SIDES.flatMap((side) => [
              upperArmForward(context.body, frame, side) * (ARM_OUT / ARM_FORWARD),
              upperArmOut(context.body, frame, side),
            ]),
          ),
        ARM_OUT,
        "° of upper-arm drift (forward scaled to the side limit)",
      ),
  },
  checkShouldersSet(SIDES),
];

export const spec = composeExercise({
  id: "alternating-dumbbell-biceps-curl",
  catalogId: "1a15c6f170d880bc94aeee97f3ba0721",
  name: "Alternating Dumbbell Biceps Curl",
  defaultLoadKg: 12,
  loadUnit: "perSide",
  laterality: "alternating",
  setup(body: Body) {
    const handle = propHandles("prop-dumbbell").grip;
    const props = [dumbbellProp("dbL"), dumbbellProp("dbR")];
    const grasps = [graspProp("L", "dbL", handle), graspProp("R", "dbR", handle)];
    const hang = {
      ...POSTURE_HINTS.standing,
      "hip.abd": 5,
      "shoulder.elev": 10,
      "shoulder.plane": 20,
      "elbow.flex": 5,
      "forearm.pron": 0,
      "lumbar.flex": 0,
      "thoracic.flex": 0,
      "neck.flex": 0,
    };
    const curled = (side: Side) => ({
      ...hang,
      [`shoulder_${side}.elev`]: 10,
      [`shoulder_${side}.plane`]: 70,
      [`elbow_${side}.flex`]: TOP_FLEX + 4,
      [`forearm_${side}.pron`]: TOP_PRONATION,
    });
    const grip = (side: Side) => (frame: Frame) => anchorPoint(body, frame, `grip_${side}`).y;
    return {
      hints: { start: hang, end: curled("R") },
      // A cycle: the part into waypoint 0 is the left arm's lowering, so waypoint 0 carries its timing.
      waypoints: [
        { hints: hang, goals: armDown(body, "L"), along: armDown(body, "R"), still: resting(body, "R"), duration: 1.8, hold: 0.2, progress: grip("L"), side: "L", label: "Left lower" },
        { hints: curled("R"), goals: armUp(body, "R"), along: armDown(body, "L"), still: resting(body, "L"), duration: 1.5, hold: 0.3, progress: grip("R"), side: "R", label: "Right curl" },
        { hints: hang, goals: armDown(body, "R"), along: armDown(body, "L"), still: resting(body, "L"), duration: 1.8, hold: 0.2, progress: grip("R"), side: "R", label: "Right lower" },
        { hints: curled("L"), goals: armUp(body, "L"), along: armDown(body, "R"), still: resting(body, "R"), duration: 1.5, hold: 0.3, progress: grip("L"), side: "L", label: "Left curl" },
      ],
      goals: [
        ...plantBothFeet(body, 0.12, -0.04, 0.12, 0, 400),
        ...SIDES.flatMap((side) => [
          angleWithin(body, `forearm_${side}.pron`, TOP_PRONATION - 8, 6, 80),
          // The catalog turns the forearm with the curl, so its turn is tied to the elbow's bend at every frame.
          within(({ angles }) => angles[`forearm_${side}.pron`] - pronationFor(angles[`elbow_${side}.flex`]), rad(-5), rad(5), 40),
          angleWithin(body, `knee_${side}.flex`, 3, 10, 40),
          angleWithin(body, `ankle_${side}.inv`, -3, 3, 60),
          // The wrist stays set where the keys put it: a lock toward straight pulled it up through 9° and back mid-lower.
          angleWithin(body, `wrist_${side}.flex`, -10, -5, 60),
          angleWithin(body, `wrist_${side}.dev`, -12, 5, 60),
          one((frame) => upperArmForward(body, frame, side), 4, 7, 3),
          one((frame) => handAcross(body, frame, side), -4, 4, 7),
          one((frame) => upperArmOut(body, frame, side), 6, 16, 3),
        ]),
        ...holdShouldersSet(body, SIDES, SET),
        dumbbellsClearOfBody(body, 150),
        within(({ frame }) => torsoLean(body, frame), -4, 4, 2),
        lockAngle(body, "lumbar.flex", 0, 20),
        lockAngle(body, "thoracic.flex", 0, 20),
        lockAngle(body, "neck.flex", 0, 8),
        // Upright and square while one arm works: the spine neither leans nor turns toward the curling side.
        // The spine's side bend is held firmer than its turn: 2° of sway toward each dumbbell as it moved switched the
        // obliques on and off twice a part.
        ...["lumbar", "thoracic", "neck"].flatMap((part) => [lockAngle(body, `${part}.bend`, 0, 80), lockAngle(body, `${part}.twist`, 0, 20)]),
        within(({ frame }) => frame.pos[body.index.hip_L].z - frame.pos[body.index.hip_R].z, -0.01, 0.01, 300),
        within(({ frame }) => frame.pos[body.index.shoulder_L].z - frame.pos[body.index.shoulder_R].z, -0.01, 0.01, 300),
      ],
      // Upright through the rep: the hips stay over the middle of the stance and the trunk doesn't lean back or to
      // one side as a dumbbell comes up.
      steady: [
        // "Upper arms fixed": each arm keeps its turn about its own length, curling or resting.
        ...SIDES.map((side) => (frame: Frame) => elbowHingeYaw(body, frame, side)),
        (frame) => frame.pos[body.index.pelvis].x,
        (frame) => frame.pos[body.index.pelvis].z,
        (frame) => frame.pos[body.index.neck].x,
        (frame) => torsoLean(body, frame),
      ],
      keyGoals: { start: [], end: [] },
      effort: true,
      stiffness: { default: 0.3, root: 0.3 },
      progress: grip("R"),
      ground: "heel_L",
      props,
      propState: (frame) => props.map((prop) => carryProp(body, frame, prop, grasps)),
      grasps,
      loads: SIDES.map((side) => ({ anchor: `grip_${side}`, share: 1, grip: "hang" as const })),
      support: { kind: "standing" },
      required: solesOnFloor(),
      checks,
      cameraHint: { view: "Angle", azimuthDeg: -40, elevationDeg: 10, zoom: 1.15 },
    };
  },
});
