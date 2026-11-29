import { Vector3 } from "three";
import { anchorPoint, centerOfMass, sideSign, SIDES, type Body, type Frame } from "../body";
import { everyFrame } from "../checks";
import { footContact, type FormCheck } from "../exercise";
import { carryProp, graspProp } from "../grasp";
import { deg } from "../math";
import { aerobicStepMachine, dumbbellProp, propHandles } from "../machines";
import { POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, keepAbove, kneeOffFootLine, lockAngle, pin, plantFootFlat, restOnPlane, within, type Goal } from "../solver";

const LOAD_KG = 16;
/** Feet about hip width apart, the left in front and the right behind on the step. */
const FOOT_X = 0.1;
/**
 * The rear foot goes up on an aerobic step, one of the supports the catalog lists. A flat bench is the other common
 * choice, but from 45 cm the rear kneecap only reaches the floor with that knee folded to its limit or the front knee
 * past 140°, and the instructions ask for the tap.
 */
const DECK_HALF_DEPTH = 0.18;
/**
 * The step's front edge behind the front heel: heels against the step, then the front foot two and a half foot
 * lengths forward, the longer of the placements the instructions give.
 */
const STEP_EDGE_Z = -0.78;
/**
 * The top of the foot over the metatarsal heads rests this far in from the step's edge, with the ankle just past it
 * and the rest of the foot sloping up to it: lying the whole instep flat would take more pointing of the ankle than
 * it has.
 */
const FOREFOOT_IN = 0.08;
const stepAt = aerobicStepMachine({ pos: [0, 0, STEP_EDGE_Z - DECK_HALF_DEPTH] });
const pad = stepAt.surfaces!.top;

const stand = POSTURE_HINTS.standing;

/** How far the torso leans forward off vertical, in degrees. */
function torsoLean(body: Body, frame: Frame): number {
  const up = new Vector3(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(Math.atan2(up.z, up.y));
}

/** How far the hip bones tip off level, in degrees: the pelvis's side-to-side axis against the floor. */
function pelvisTilt(body: Body, frame: Frame): number {
  const across = new Vector3(1, 0, 0).applyQuaternion(frame.rot[body.index.pelvis]);
  return deg(Math.asin(Math.min(1, Math.abs(across.y))));
}

/** The front thigh's hip above its knee, in metres. Zero is parallel to the floor. */
function frontThighAboveParallel(body: Body, frame: Frame): number {
  return frame.pos[body.index.hip_L].y - frame.pos[body.index.knee_L].y;
}

const FRONT_SOLE = ["heel_L", "ballIn_L", "ballOut_L", "forefoot_L", "toe_L"];

/**
 * The share of the weight, the lifter's and the dumbbells', that the front foot carries standing still: where the
 * centre of mass falls between the middle of the front sole and the rear foot's rest on the step.
 */
function frontShare(body: Body, frame: Frame): number {
  const com = centerOfMass(body, frame).multiplyScalar(body.mass);
  for (const side of SIDES) com.addScaledVector(anchorPoint(body, frame, `grip_${side}`), LOAD_KG);
  com.multiplyScalar(1 / (body.mass + 2 * LOAD_KG));
  const front = FRONT_SOLE.reduce((sum, a) => sum.add(anchorPoint(body, frame, a)), new Vector3()).multiplyScalar(1 / FRONT_SOLE.length);
  const rear = anchorPoint(body, frame, "forefootTop_R");
  return (com.z - rear.z) / (front.z - rear.z);
}

/**
 * How far the rear knee sits to one side of its foot seen from the front, in metres. The rear foot points down and
 * back from the step, so the line from its heel to its toes says nothing about where the knee should track.
 */
function rearKneeOffFoot(body: Body, frame: Frame): number {
  return frame.pos[body.index.knee_R].x - frame.pos[body.index.ankle_R].x;
}

/** How far a palm turns away from facing its thigh, in degrees, seen from above. */
function palmOffThigh(body: Body, frame: Frame, side: "L" | "R"): number {
  const palm = new Vector3(-sideSign(side), 0, 0).applyQuaternion(frame.rot[body.index[`wrist_${side}`]]).setY(0).normalize();
  return deg(Math.acos(Math.min(1, -sideSign(side) * palm.x)));
}

/** How far an arm, shoulder to grip, hangs off plumb, in degrees. */
function armOffPlumb(body: Body, frame: Frame, side: "L" | "R"): number {
  const arm = anchorPoint(body, frame, `grip_${side}`).sub(frame.pos[body.index[`shoulder_${side}`]]).normalize();
  return deg(Math.acos(Math.min(1, -arm.y)));
}

/**
 * Keeps each handle beside its thigh, so the dumbbells hang at the lifter's sides. The front thigh comes up level
 * with the hands at the bottom, so that dumbbell hangs a head's width outside it rather than under it.
 */
function atSides(body: Body, weight: number): Goal {
  const grip = new Vector3();
  const clear = { L: 0.22, R: 0.2 };
  return ({ frame, push }) => {
    for (const side of SIDES) {
      anchorPoint(body, frame, `grip_${side}`, grip);
      push(weight * Math.min(0, sideSign(side) * (grip.x - frame.pos[body.index[`hip_${side}`]].x) - clear[side]));
    }
  };
}

const checks: FormCheck[] = [
  {
    id: "palms-in",
    label: "Palms face the thighs",
    cue: "Pick up a pair of dumbbells and stand upright while firmly holding the dumbbells at your sides with straight elbows as your palms face in toward your thighs.",
    evaluate: (context) =>
      everyFrame(context, (frame) => Math.max(...SIDES.map((side) => palmOffThigh(context.body, frame, side))), 20, "° off facing the thigh"),
  },
  {
    id: "weight-forward",
    label: "Most of the weight on the front foot",
    cue: "Keep most of your weight shifted onto your front foot while you are primarily using your rear foot to assist with balance.",
    evaluate: (context) => everyFrame(context, (frame) => -frontShare(context.body, frame) * 100, -66, "% (negative: share on the front foot)"),
  },
  {
    id: "front-sole",
    label: "Front foot stays planted",
    cue: "Continue keeping your torso fairly upright and the entirety (heel, inside of forefoot, and outside of forefoot) of your front foot in contact with the ground.",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) => Math.max(...["heel_L", "ballIn_L", "ballOut_L"].map((a) => Math.abs(anchorPoint(context.body, frame, a).y))) * 1000,
        12,
        " mm off the floor",
      ),
  },
  {
    id: "knee-tap",
    label: "Rear knee taps the ground",
    cue: "From your split stance position, allow your knees to bend as you lower your body in a controlled manner until you are able to tap the ground gently with the kneecap of your rear leg.",
    evaluate: ({ body, frames, bottom }) => {
      const gap = anchorPoint(body, frames[bottom], "kneeFront_R").y * 100;
      return { pass: gap <= 2.5 && gap >= -0.5, measured: `rear kneecap ${gap.toFixed(1)} cm above the floor at the bottom` };
    },
  },
  {
    id: "front-thigh-parallel",
    label: "Front thigh near parallel",
    cue: "At the end of the lowering phase, your front leg’s thigh should be close to parallel to the ground.",
    evaluate: ({ body, frames, bottom }) => {
      const above = frontThighAboveParallel(body, frames[bottom]) * 100;
      return { pass: above >= -5 && above <= 8, measured: `front hip ${above.toFixed(1)} cm above the knee at the bottom` };
    },
  },
  {
    id: "torso-upright",
    label: "Torso stays fairly upright",
    cue: "Once you have situated your rear foot into the elevated position, you can return to keeping your torso in a fairly upright position",
    evaluate: (context) => everyFrame(context, (frame) => torsoLean(context.body, frame), 20, "° of forward lean"),
  },
  {
    id: "hips-level",
    label: "Hip bones stay level",
    cue: "Keep the entire sole of your front foot firmly planted on the ground and the top of your hip bones level with each other to the best of your ability, rather than letting the hip bone on the side of your back leg drop down.",
    evaluate: (context) => everyFrame(context, (frame) => pelvisTilt(context.body, frame), 6, "° of pelvic tilt"),
  },
  {
    id: "knees-over-feet",
    label: "Knees stay over the feet",
    cue: "Keep your knees aligned with your feet rather than letting either knee cave inward relative to that side’s foot (when viewed from the front or the back).",
    evaluate: (context) =>
      everyFrame(context, (frame) => Math.max(Math.abs(kneeOffFootLine(context.body, frame, "L")), Math.abs(rearKneeOffFoot(context.body, frame))) * 100, 4, " cm off the foot line"),
  },
  {
    id: "arms-down",
    label: "Arms hang by the sides",
    cue: "Keep your arms by your sides, directed down toward the ground, as you continue holding the dumbbells throughout the duration of your set.",
    evaluate: (context) =>
      everyFrame(context, (_, a) => Math.max(deg(a["elbow_L.flex"]), deg(a["elbow_R.flex"]), deg(a["shoulder_L.elev"]), deg(a["shoulder_R.elev"])), 20, "° of elbow or shoulder bend"),
  },
  {
    id: "hip-width",
    label: "Feet stay hip width apart",
    cue: "Strive to move your rear foot backward in a straight line to keep your feet approximately hip-width apart, rather than bringing your rear foot closer toward the midline of your body",
    evaluate: ({ body, frames, top }) => {
      const apart = (anchorPoint(body, frames[top], "heel_L").x - anchorPoint(body, frames[top], "forefootTop_R").x) * 100;
      return { pass: apart >= 14 && apart <= 32, measured: `feet ${apart.toFixed(0)} cm apart` };
    },
  },
  {
    id: "soft-lockout",
    label: "Front knee near straight at the top",
    cue: "You can finish the ascent with a slight bend in your front knee rather than fully locking it out.",
    evaluate: ({ angles, top }) => {
      const knee = deg(angles[top]["knee_L.flex"]);
      return { pass: knee <= 20, measured: `front knee bent ${knee.toFixed(0)}° at the top` };
    },
  },
];

export const spec = composeExercise({
  id: "dumbbell-bulgarian-split-squat",
  catalogId: "1a25c6f170d8809eb8a5e76ff245649d",
  name: "Dumbbell Bulgarian Split Squat",
  defaultLoadKg: LOAD_KG,
  loadUnit: "perSide",
  laterality: "asymmetrical",
  machines: stepAt,
  setup(body) {
    const handle = propHandles("prop-dumbbell").grip;
    const props = [dumbbellProp("dbL"), dumbbellProp("dbR")];
    const grasps = [graspProp("L", "dbL", handle), graspProp("R", "dbR", handle)];
    const padTop = new Vector3(...pad.origin);
    const up = new Vector3(...pad.normal);
    const forefoot = new Vector3(-FOOT_X, padTop.y, STEP_EDGE_Z - FOREFOOT_IN);
    const top = {
      ...stand,
      "root.y": 0.88,
      "root.z": -0.35,
      "hip_L.flex": 28,
      "knee_L.flex": 10,
      "ankle_L.dorsi": 4,
      "hip_R.flex": -18,
      "knee_R.flex": 75,
      "ankle_R.dorsi": -40,
      "hip.abd": 3,
      "shoulder.elev": 8,
      "shoulder.plane": 10,
      "elbow.flex": 4,
      "forearm.pron": 0,
      "lumbar.flex": 0,
      "thoracic.flex": 0,
      "neck.flex": 0,
    };
    return {
      hints: {
        start: top,
        end: {
          ...top,
          "root.y": 0.52,
          "root.z": -0.2,
          "root.pitch": 10,
          "hip_L.flex": 95,
          "knee_L.flex": 90,
          "ankle_L.dorsi": 12,
          "hip_R.flex": -15,
          "knee_R.flex": 105,
          "ankle_R.dorsi": -40,
        },
      },
      goals: [
        ...plantFootFlat(body, "L", 0, new Vector3(FOOT_X, 0, 0), 0.12, 300),
        // The rear foot rests on the tops of its toes, pointing straight back, and rolls onto its forefoot as the knee
        // bends; the toes stay pointed rather than curled into the deck.
        restOnPlane(body, "toesTop_R", padTop, up, 120, 0.004),
        keepAbove(body, "forefootTop_R", padTop.y - 0.006, 300),
        angleWithin(body, "toes_R.ext", -35, -15, 40),
        pin(body, "forefootTop_R", () => forefoot, 120, "xz"),
        within(({ frame }) => anchorPoint(body, frame, "instep_R").x + FOOT_X, -0.01, 0.01, 120),
        ...SIDES.flatMap((side) => [
          angleWithin(body, `elbow_${side}.flex`, 3, 10, 60),
          angleWithin(body, `shoulder_${side}.elev`, 0, 15, 60),
          // "Directed down toward the ground": each arm hangs close to plumb.
          within(({ frame }) => armOffPlumb(body, frame, side), 0, 12, 3),
          // Seen from the side the arm hangs straight under the shoulder. Let it swing either way of plumb and the
          // front delts and lats trade the dumbbell back and forth through the rep.
          within(({ frame }) => anchorPoint(body, frame, `grip_${side}`).z - frame.pos[body.index[`shoulder_${side}`]].z, -0.01, 0.01, 300),
          angleWithin(body, `forearm_${side}.pron`, -15, 15, 40),
          within(({ frame }) => palmOffThigh(body, frame, side), 0, 10, 3),
        ]),
        atSides(body, 200),
        within(({ frame }) => kneeOffFootLine(body, frame, "L"), -0.03, 0.03, 300),
        within(({ frame }) => rearKneeOffFoot(body, frame), -0.03, 0.03, 300),
        // "Most of your weight" on the front foot, the rear foot "primarily" there for balance: seven tenths or more.
        within(({ frame }) => frontShare(body, frame), 0.7, 1, 1000),
        // The kneecap may tap the floor; the knee itself stays on it, not in it.
        keepAbove(body, "knee_R", 0.064, 300),
        within(({ frame }) => pelvisTilt(body, frame), 0, 4, 3),
        within(({ frame }) => torsoLean(body, frame), -5, 18, 3),
        lockAngle(body, "lumbar.flex", 0, 16),
        lockAngle(body, "thoracic.flex", 0, 14),
        lockAngle(body, "neck.flex", 0, 8),
        lockAngle(body, "neck.twist", 0, 20),
        lockAngle(body, "neck.bend", 0, 20),
        lockAngle(body, "lumbar.twist", 0, 20),
        lockAngle(body, "thoracic.twist", 0, 20),
      ],
      effort: true,
      // The hips sink straight down between the feet rather than drifting toward one of them.
      // Each arm also holds one spread from the body, wide enough for the dumbbell to pass its thigh at the bottom,
      // instead of swinging in and out with the thigh and trading the dumbbell between the delts and the lats.
      steady: [
        (frame) => frame.pos[body.index.pelvis].x,
        ...SIDES.map((side) => (frame: Frame) => anchorPoint(body, frame, `grip_${side}`).x - frame.pos[body.index[`shoulder_${side}`]].x),
      ],
      keyGoals: {
        start: [angleWithin(body, "knee_L.flex", 2, 12, 60)],
        end: [
          within(({ frame }) => anchorPoint(body, frame, "kneeFront_R").y, 0.003, 0.02, 300),
          within(({ frame }) => frontThighAboveParallel(body, frame), -0.03, 0.06, 300),
        ],
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => -frame.pos[body.index.hip_L].y,
      ground: "heel_L",
      props,
      propState: (frame) => props.map((prop) => carryProp(body, frame, prop, grasps)),
      grasps,
      loads: [
        { anchor: "grip_L", share: 1, grip: "hang" },
        { anchor: "grip_R", share: 1, grip: "hang" },
      ],
      support: {
        kind: "standing",
        contacts: [footContact("L"), { kind: "rest", anchors: ["forefootTop_R", "toesTop_R"] }],
        // The rear foot lies on the step with its ankle pointed to the end of its range, where the joint's own
        // tissue holds it, not the shin muscles.
        passive: ["ankle_R", "toes_R"],
      },
      required: [
        ...(["heel", "ballIn", "ballOut", "toe"] as const).map((part) => ({ label: `Front ${part}`, anchor: `${part}_L`, surfaceY: 0 })),
        // The rear foot rolls from the tops of its toes onto its forefoot as the knee bends.
        { label: "Rear toes", anchor: "toesTop_R", part: "aerobic-step.deck", allowSlide: true },
      ],
      checks,
      cameraHint: { view: "Side", azimuthDeg: 60, elevationDeg: 10, zoom: 1.25 },
    };
  },
});
