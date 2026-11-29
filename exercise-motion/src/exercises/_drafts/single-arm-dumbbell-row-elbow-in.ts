/**
 * Not in the library yet: every check passes, but the side delts and the lower back switch on and off as the upper
 * arm passes along the spine at the top of the pull, where the shoulder model's swing axes turn over (see "Rows that
 * pull the elbow along the ribs" in docs/decisions/exercise-motion.md). Move it up to `src/exercises/` once the
 * shoulder's muscles follow the arm.
 */
import { Vector3 } from "three";
import { anchorPoint, type Body, type Frame } from "../../body";
import { everyFrame } from "../../checks";
import { footContact, palmContact, type CheckContext, type FormCheck } from "../../exercise";
import { carryProp, graspProp } from "../../grasp";
import { deg } from "../../math";
import { adjustableBenchMachine, dumbbellProp, HANDS, propHandles, SHINS, THIGHS } from "../../machines";
import { checkFlatBack, POSTURE_HINTS } from "../../postures";
import { composeExercise } from "../../scene";
import {
  angleWithin,
  braceHandOnSurface,
  keepApart,
  lockAngle,
  pin,
  plantFootFlat,
  within,
} from "../../solver";

const LOAD_KG = 24;
/** The bench runs along the lifter's facing, its middle this far to his left: the left knee and hand go on it. */
const BENCH_X = 0.17;
/**
 * The left knee on the backrest and the left hand on the seat end, a torso's length apart: with the thigh and the
 * supporting arm both plumb, that leaves the torso near level.
 */
const KNEE_Z = -0.3;
const HAND_Z = 0.17;
/**
 * The right foot on the floor under the hip and a little out and back, behind the dumbbell: the hip kneels at a
 * bench's height plus a thigh, within a few centimetres of the leg's full length off the floor.
 */
const FOOT_X = -0.3;
const FOOT_Z = -0.45;
/** The right hand hangs this far right of the midline at least, so the dumbbell clears the bench's edge. */
const CLEAR_OF_BENCH = -0.09;

const fwd = new Vector3();
const spine = new Vector3();
const arm = new Vector3();

function thoraxAxes(body: Body, frame: Frame) {
  const rot = frame.rot[body.index.thoracic];
  fwd.set(0, 0, 1).applyQuaternion(rot);
  spine.set(0, 1, 0).applyQuaternion(rot);
}

/** How far the working elbow sits behind its shoulder toward the back, in metres: positive is past the torso. */
function elbowBehind(body: Body, frame: Frame) {
  thoraxAxes(body, frame);
  arm.subVectors(frame.pos[body.index.elbow_R], frame.pos[body.index.shoulder_R]);
  return -arm.dot(fwd);
}

/** How far the working elbow sits out from the shoulder, away from the body, in metres. */
function elbowOut(frame: Frame, body: Body) {
  return frame.pos[body.index.shoulder_R].x - frame.pos[body.index.elbow_R].x;
}

/** How far the working forearm leans off vertical, in degrees. */
function forearmTilt(body: Body, frame: Frame) {
  arm.subVectors(frame.pos[body.index.elbow_R], frame.pos[body.index.wrist_R]).normalize();
  return deg(Math.acos(Math.min(1, Math.abs(arm.y))));
}

/** How far the working arm, shoulder to wrist, hangs off plumb, in degrees. */
function armOffPlumb(body: Body, frame: Frame) {
  arm.subVectors(frame.pos[body.index.shoulder_R], frame.pos[body.index.wrist_R]).normalize();
  return deg(Math.acos(Math.min(1, arm.y)));
}

/** How far the torso is pitched off horizontal, in degrees. */
function torsoOffLevel(body: Body, frame: Frame) {
  thoraxAxes(body, frame);
  return deg(Math.asin(Math.min(1, Math.abs(spine.y))));
}

/** The chest's facing, as a heading and roll, so the check can see the torso turn. */
function chestFacing(body: Body, frame: Frame) {
  thoraxAxes(body, frame);
  return deg(Math.atan2(fwd.x, -fwd.y));
}

const palm = new Vector3();
const pelvisUp = new Vector3();

/** How far the working palm turns from facing the other side of the body, in degrees. */
function palmOffIn(body: Body, frame: Frame) {
  palm.set(1, 0, 0).applyQuaternion(frame.rot[body.index.wrist_R]);
  return deg(Math.acos(Math.max(-1, Math.min(1, palm.x))));
}

/** Which way the point of the working elbow faces, seen from above, in degrees off straight back. */
function olecranonOffBack(body: Body, frame: Frame) {
  arm.subVectors(anchorPoint(body, frame, "elbowTip_R"), frame.pos[body.index.elbow_R]);
  return deg(Math.abs(Math.atan2(arm.x, -arm.z)));
}

function span(context: CheckContext, read: (frame: Frame) => number) {
  const values = context.frames.map(read);
  return Math.max(...values) - Math.min(...values);
}

const checks: FormCheck[] = [
  {
    id: "torso-level",
    label: "Torso near parallel to the floor",
    cue: "In this position, your torso should now be reasonably close to being parallel to the ground, and your lower back should be flat rather than being meaningfully rounded.",
    evaluate: (context) => everyFrame(context, (frame) => torsoOffLevel(context.body, frame), 25, "° off level"),
  },
  {
    id: "support-arm-straight",
    label: "Supporting arm straight",
    cue: "Sit your buttocks back to hinge at your hips, reach out with your free arm to place its hand on the bench with a straight elbow, and place your knee (on the side not holding the dumbbell) onto the bench.",
    evaluate: (context) => everyFrame(context, (_, a) => deg(a["elbow_L.flex"]), 15, "° of bend in the supporting elbow"),
  },
  {
    id: "foot-planted",
    label: "Working-side foot stays planted",
    cue: "Your foot on the side of the dumbbell should remain firmly in contact with the floor and be sufficiently far behind the dumbbell that your leg does not restrict your row.",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) =>
          Math.max(...["heel_R", "ballIn_R", "ballOut_R", "toe_R"].map((name) => Math.abs(anchorPoint(context.body, frame, name).y))) *
          1000,
        12,
        " mm off the floor",
      ),
  },
  {
    id: "neutral-grip",
    label: "Palm faces in",
    cue: "Direct your palm so that it is facing in toward the opposite side of your body, and maintain this neutral grip position throughout your set.",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) => palmOffIn(context.body, frame),
        30,
        "° of palm off facing in",
      ),
  },
  {
    id: "elbow-points-back",
    label: "Elbow points back",
    cue: "The bony bump on the back of your elbow should be directed backward, which is the direction you will row.",
    evaluate: ({ body, frames, top }) => {
      const off = olecranonOffBack(body, frames[top]);
      return { pass: off <= 30, measured: `elbow points ${off.toFixed(0)}° off straight back at the bottom` };
    },
  },
  {
    id: "arm-straight-bottom",
    label: "Arm hangs straight at the bottom",
    cue: "Reverse the movement by lowering the dumbbell in a controlled arcing motion until your arm is directed down toward the ground with your elbow straightened.",
    evaluate: ({ angles, top }) => {
      const elbow = deg(angles[top]["elbow_R.flex"]);
      return { pass: elbow <= 15, measured: `elbow bent ${elbow.toFixed(0)}° at the bottom` };
    },
  },
  {
    id: "elbow-tucked",
    label: "Elbow tucked by the side",
    cue: "Simultaneously pull your shoulder blade backward, and keep your elbow tucked by your side rather than flaring it outward.",
    evaluate: (context) => everyFrame(context, (frame) => elbowOut(frame, context.body) * 100, 8, " cm of elbow out from the shoulder"),
  },
  {
    id: "forearm-vertical",
    label: "Forearm stays near vertical",
    cue: "When allowing your elbow to bend naturally, your forearm should remain fairly close to being perpendicular to the ground throughout the row.",
    evaluate: (context) => everyFrame(context, (frame) => forearmTilt(context.body, frame), 20, "° off vertical"),
  },
  {
    id: "elbow-level",
    label: "Elbow reaches the torso",
    cue: "At the top of the row, your elbow should be aligned with your torso or slightly behind your torso.",
    evaluate: ({ body, frames, bottom }) => {
      const behind = elbowBehind(body, frames[bottom]) * 100;
      return { pass: behind >= -2, measured: `elbow finishes ${behind.toFixed(1)} cm behind the shoulder` };
    },
  },
  {
    id: "torso-still",
    label: "Torso stays put",
    cue: "Keep your torso in a mostly fixed position with your chest facing a similar direction throughout this movement. A mild degree of torso rotation is not problematic, but avoid letting it become excessive and turning the exercise into a cheat row.",
    evaluate: (context) => {
      const turned = span(context, (frame) => chestFacing(context.body, frame));
      return { pass: turned <= 15, measured: `chest turns ${turned.toFixed(0)}° through the rep` };
    },
  },
  {
    id: "arc-to-hip",
    label: "Dumbbell arcs toward the hip",
    cue: "While performing this arcing motion, the dumbbell should not move straight upward in a vertical path.",
    evaluate: ({ body, frames, top, bottom }) => {
      const travel = (anchorPoint(body, frames[top], "grip_R").z - anchorPoint(body, frames[bottom], "grip_R").z) * 100;
      return { pass: travel >= 5, measured: `dumbbell travels ${travel.toFixed(1)} cm back toward the hip as it rises` };
    },
  },
  {
    id: "shoulder-drops",
    label: "Working shoulder drops at the bottom",
    cue: "Allow the weight to pull your shoulder blade forward, which will stretch your upper back muscles and result in your working side’s shoulder being mildly closer to the ground than your other side’s shoulder at the bottom of the row.",
    evaluate: ({ body, frames, top }) => {
      const drop = (frames[top].pos[body.index.shoulder_L].y - frames[top].pos[body.index.shoulder_R].y) * 100;
      return { pass: drop >= 1 && drop <= 10, measured: `working shoulder ${drop.toFixed(1)} cm lower at the bottom` };
    },
  },
  {
    id: "blade-back",
    label: "Shoulder blade pulls back",
    cue: "Drive your elbow backward and upward in an arcing motion to pull the dumbbell toward your hip. Simultaneously pull your shoulder blade backward, and keep your elbow tucked by your side rather than flaring it outward.",
    evaluate: ({ angles, top, bottom }) => {
      const drawn = deg(angles[top]["clavicle_R.prot"]) - deg(angles[bottom]["clavicle_R.prot"]);
      return { pass: drawn >= 12, measured: `shoulder blade draws back ${drawn.toFixed(0)}°` };
    },
  },
  checkFlatBack(
    "In this position, your torso should now be reasonably close to being parallel to the ground, and your lower back should be flat rather than being meaningfully rounded.",
    8,
  ),
];

const machine = adjustableBenchMachine({ backAngleDeg: 0, seatTiltDeg: 0, pos: [BENCH_X, 0, 0] });

export const spec = composeExercise({
  id: "single-arm-dumbbell-row-elbow-in",
  catalogId: "1a55c6f170d88031b658c6e278a82a88",
  name: "Single Arm Dumbbell Row (Elbow-In)",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  laterality: "unilateral",
  machines: () => machine,
  setup(body) {
    const top = machine.surfaces!.back.origin[1];
    const handle = propHandles("prop-dumbbell").grip;
    const db = dumbbellProp("db");
    const grasp = graspProp("R", "db", handle);
    const knee = new Vector3(BENCH_X - 0.03, top - 0.01, KNEE_Z);
    const hinge = {
      ...POSTURE_HINTS.kneeling,
      "root.x": 0.02,
      "root.y": 0.9,
      "root.z": KNEE_Z + 0.02,
      "root.pitch": 75,
      "hip_L.flex": 75,
      "knee_L.flex": 90,
      "ankle_L.dorsi": -40,
      "hip_R.flex": 70,
      "hip_R.abd": 10,
      "knee_R.flex": 12,
      "ankle_R.dorsi": 5,
      "lumbar.flex": 0,
      "thoracic.flex": 0,
      "neck.flex": -10,
      "shoulder_L.elev": 80,
      "shoulder_L.plane": 90,
      "elbow_L.flex": 3,
      "wrist_L.flex": -70,
      "clavicle_R.prot": 15,
      "shoulder_R.elev": 80,
      "shoulder_R.plane": 90,
      "shoulder_R.twist": 0,
      "elbow_R.flex": 5,
      "forearm_R.pron": 0,
    };
    return {
      hints: {
        start: hinge,
        end: {
          ...hinge,
          "clavicle_R.prot": -15,
          "shoulder_R.elev": 40,
          "shoulder_R.plane": -60,
          "elbow_R.flex": 95,
        },
      },
      goals: [
        pin(body, "kneeFront_L", () => knee, 80),
        within(({ frame }) => anchorPoint(body, frame, "shinFront_L").y - top, -0.012, 0.005, 200),
        ...braceHandOnSurface(body, "L", top, new Vector3(BENCH_X + 0.03, top, HAND_Z), new Vector3(0, 0, 1), 80),
        ...plantFootFlat(body, "R", 0, new Vector3(FOOT_X, 0, FOOT_Z), 0.25, 80),
        angleWithin(body, "elbow_L.flex", 0, 10, 60),
        within(({ frame }) => torsoOffLevel(body, frame), 0, 20, 3),
        lockAngle(body, "lumbar.flex", 0, 25),
        lockAngle(body, "thoracic.flex", 0, 25),
        lockAngle(body, "neck.flex", -10, 8),
        lockAngle(body, "neck.twist", 0, 8),
        lockAngle(body, "neck.bend", 0, 8),
        // "Maintain this neutral grip position throughout your set."
        within(({ frame }) => palmOffIn(body, frame), 0, 20, 2),
        angleWithin(body, "forearm_R.pron", -20, 20, 60),
        // The shoulder's swing is read on the chest's axes, and the share of it the rotators take turns over where the
        // upper arm lies along the spine: pulled to the hip, an elbow passing straight back along the ribs crosses
        // there and the shoulder's muscles flicker. "Tucked fairly close" leaves room to pass a few centimetres out.
        within(({ frame }) => elbowOut(frame, body), 0.035, 0.075, 300),
        keepApart(body, [
          ["upperarm_R", "chest"],
          ["forearm_R", "chest"],
          ["forearm_R", "abdomen"],
        ]),
        within(({ frame }) => anchorPoint(body, frame, "grip_R").x, -1, CLEAR_OF_BENCH, 300),
        angleWithin(body, "knee_R.flex", 5, 35, 60),
        lockAngle(body, "lumbar.twist", 0, 10),
        lockAngle(body, "thoracic.twist", 0, 6),
        within(({ frame }) => forearmTilt(body, frame), 0, 12, 2),
        within(({ frame }) => anchorPoint(body, frame, "grip_R").y - 0.1, 0.02, 10, 300),
      ],
      effort: true,
      // "Keep your torso in a mostly fixed position": the trunk and hips hold where the set starts.
      steady: [
        (frame) => chestFacing(body, frame) / 57.3,
        (frame) => torsoOffLevel(body, frame) / 57.3,
        (frame) => frame.pos[0].y,
        (frame) => frame.pos[0].z,
        (frame) => pelvisUp.set(0, 1, 0).applyQuaternion(frame.rot[0]).y,
        (frame) => pelvisUp.set(0, 1, 0).applyQuaternion(frame.rot[0]).z,
      ],
      keyGoals: {
        start: [
          angleWithin(body, "elbow_R.flex", 0, 8, 60),
          angleWithin(body, "clavicle_R.prot", 8, 25, 60),
          within(({ frame }) => olecranonOffBack(body, frame), 0, 20, 2),
          // "Until your arm is directed down toward the ground".
          within(({ frame }) => armOffPlumb(body, frame), 0, 8, 2),
          within(({ frame }) => frame.pos[body.index.shoulder_L].y - frame.pos[body.index.shoulder_R].y, 0.015, 0.08, 300),
        ],
        end: [
          within(({ frame }) => elbowBehind(body, frame), 0, 0.06, 300),
          angleWithin(body, "clavicle_R.prot", -25, -8, 60),
        ],
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => anchorPoint(body, frame, "grip_R").y,
      ground: "kneeFront_L",
      props: [db],
      propState: (frame) => [carryProp(body, frame, db, [grasp])],
      grasps: [grasp],
      grips: { L: "flat-floor", R: handle.grip },
      contacts: { "adjustable-bench.back_pad": { ...SHINS, ...THIGHS }, "adjustable-bench.seat_pad": HANDS },
      loads: [{ anchor: "grip_R", share: 1, grip: "hang" }],
      support: {
        kind: "planted",
        contacts: [
          { kind: "rest", anchors: ["kneeFront_L", "shinFront_L"] },
          { ...palmContact("L"), normal: [0, 1, 0] },
          footContact("R"),
        ],
      },
      required: [
        { label: "Left knee", anchor: "kneeFront_L", part: "adjustable-bench.back_pad" },
        { label: "Left palm", anchor: "palm_L", part: "adjustable-bench.seat_pad" },
        ...(["heel", "ballIn", "ballOut", "toe"] as const).map((part) => ({
          label: `Right ${part}`,
          anchor: `${part}_R`,
          surfaceY: 0,
        })),
      ],
      checks,
      cameraHint: { view: "Angle" },
    };
  },
});
