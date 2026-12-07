import { Vector3 } from "three";
import { anchorPoint, centerOfMass, sideSign, SIDES, type Body, type Frame } from "../body";
import { everyFrame } from "../checks";
import { footContact, type FormCheck } from "../exercise";
import { deg } from "../math";
import { machineSpec, specParam, splitSquatStandMachine } from "../machines";
import { POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, capsulesInWorld, keepAbove, kneeOffFootLine, lockAngle, newCapsules, plantFootFlat, within, type Goal } from "../solver";

/** Feet about hip width apart, the left in front and the right behind on the roller. */
const FOOT_X = 0.1;
/**
 * The stand at its lowest setting, the roller's top 0.35 m up. The catalog suggests knee height (0.45 to 0.50 m),
 * but from there a 0.43 m shin can't bring the rear kneecap to the floor with the laces still on the roller, and the
 * instructions ask for the tap; from the lowest setting it comes with the rear knee bent about 130°.
 */
const ROLLER_Y = 0.3;
/** The roller's axle behind the front heel: two and a half foot lengths, the longer placement the instructions give. */
const ROLLER_Z = -0.8;
const standAt = splitSquatStandMachine({ rollerY: ROLLER_Y, pos: [-FOOT_X, 0, ROLLER_Z] });
const ROLLER_R = specParam(machineSpec("split-squat-stand"), "rollerRadius");
const axle = new Vector3(0, ROLLER_Y, ROLLER_Z);

/** How far the laces sit off the roller's padded surface, in metres, seen from the side. */
function lacesOffRoller(body: Body, frame: Frame, anchor: string): number {
  const p = anchorPoint(body, frame, anchor);
  return Math.hypot(p.y - axle.y, p.z - axle.z) - ROLLER_R;
}

const stand = POSTURE_HINTS.standing;

/**
 * Keeps the rear foot's and shin's capsules on the roller's padding rather than through it: each may press 1 cm into
 * the foam, no more.
 */
function onRollerNotThrough(body: Body, weight: number): Goal {
  const capsules = newCapsules(body);
  const ids = ["foot_R", "toes_R", "shank_R"].map((id) => body.colliders.findIndex((c) => c.id === id));
  if (ids.some((i) => i < 0)) throw new Error("onRollerNotThrough: missing a rear foot or shin collider");
  const p = new Vector3();
  return ({ frame, push }) => {
    capsulesInWorld(body, frame, capsules);
    for (const i of ids) {
      let least = Infinity;
      for (let t = 0; t <= 1; t += 0.1) {
        p.lerpVectors(capsules.a[i], capsules.b[i], t);
        const r = body.colliders[i].ra + (body.colliders[i].rb - body.colliders[i].ra) * t;
        least = Math.min(least, Math.hypot(p.y - axle.y, p.z - axle.z) - ROLLER_R - r);
      }
      push(weight * Math.min(0, least + 0.01));
    }
  };
}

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
 * The share of the weight the front foot carries standing still: where the centre of mass falls between the middle
 * of the front sole and the rear foot's rest on the roller.
 */
function frontShare(body: Body, frame: Frame): number {
  const com = centerOfMass(body, frame);
  const front = FRONT_SOLE.reduce((sum, a) => sum.add(anchorPoint(body, frame, a)), new Vector3()).multiplyScalar(1 / FRONT_SOLE.length);
  const rear = anchorPoint(body, frame, "instep_R");
  return (com.z - rear.z) / (front.z - rear.z);
}

/**
 * How far the rear knee sits to one side of its foot seen from the front, in metres. The rear foot points down and
 * back from the roller, so the line from its heel to its toes says nothing about where the knee should track.
 */
function rearKneeOffFoot(body: Body, frame: Frame): number {
  return frame.pos[body.index.knee_R].x - frame.pos[body.index.ankle_R].x;
}

const checks: FormCheck[] = [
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
    id: "arms-by-sides",
    label: "Arms rest by the sides",
    cue: "You can position your hands wherever you prefer, such as resting by your sides, on top of your hips, in front of your chest, etc.",
    evaluate: (context) =>
      everyFrame(context, (_, a) => Math.max(deg(a["elbow_L.flex"]), deg(a["elbow_R.flex"]), deg(a["shoulder_L.elev"]), deg(a["shoulder_R.elev"])), 25, "° of elbow or shoulder bend"),
  },
  {
    id: "laces-on-roller",
    label: "Laces stay on the roller",
    cue: "Shift your bodyweight into your front foot before placing the top surface (on the side of your shoe laces) of your rear foot on top of the elevated surface with that side's knee bent.",
    evaluate: (context) => everyFrame(context, (frame) => Math.abs(lacesOffRoller(context.body, frame, "instep_R")) * 100, 1.5, " cm off the roller"),
  },
  {
    id: "hip-width",
    label: "Feet stay hip width apart",
    cue: "Strive to move your rear foot backward in a straight line to keep your feet approximately hip-width apart, rather than bringing your rear foot closer toward the midline of your body",
    evaluate: ({ body, frames, top }) => {
      const apart = (anchorPoint(body, frames[top], "heel_L").x - anchorPoint(body, frames[top], "instep_R").x) * 100;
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
  id: "bodyweight-bulgarian-split-squat",
  catalogId: "1a25c6f170d880878b1ec1de56994a35",
  name: "Bodyweight Bulgarian Split Squat",
  defaultLoadKg: 0,
  loadUnit: "total",
  laterality: "asymmetrical",
  machines: standAt,
  setup(body) {
    const top = {
      ...stand,
      "root.y": 0.88,
      "root.z": -0.35,
      "hip_L.flex": 28,
      "knee_L.flex": 10,
      "ankle_L.dorsi": 4,
      "hip_R.flex": -18,
      "knee_R.flex": 70,
      "ankle_R.dorsi": -45,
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
          "knee_R.flex": 128,
          "ankle_R.dorsi": -45,
        },
      },
      goals: [
        ...plantFootFlat(body, "L", 0, new Vector3(FOOT_X, 0, 0), 0.12, 300),
        // The laces and the front of the ankle lie across the roller, which turns under them as the knee bends.
        within(({ frame }) => lacesOffRoller(body, frame, "instep_R"), -0.006, 0, 300),
        onRollerNotThrough(body, 300),
        within(({ frame }) => anchorPoint(body, frame, "instep_R").z - axle.z, -0.03, 0.03, 120),
        within(({ frame }) => anchorPoint(body, frame, "instep_R").x + FOOT_X, -0.01, 0.01, 120),
        ...SIDES.flatMap((side) => [
          // Arms resting by the sides.
          angleWithin(body, `elbow_${side}.flex`, 3, 15, 60),
          angleWithin(body, `shoulder_${side}.elev`, 2, 18, 60),
          angleWithin(body, `forearm_${side}.pron`, -15, 15, 40),
          within(({ frame }) => sideSign(side) * (anchorPoint(body, frame, `grip_${side}`).x - frame.pos[body.index[`hip_${side}`]].x), 0.18, 0.3, 100),
        ]),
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
      steady: [(frame) => frame.pos[body.index.pelvis].x],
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
      loads: [],
      support: {
        kind: "standing",
        contacts: [footContact("L"), { kind: "rest", anchors: ["instep_R", "forefootTop_R"] }],
        // The rear foot lies on the roller with its ankle pointed to the end of its range, where the joint's own
        // tissue holds it, not the shin muscles.
        passive: ["ankle_R", "toes_R"],
      },
      required: [
        ...(["heel", "ballIn", "ballOut", "toe"] as const).map((part) => ({ label: `Front ${part}`, anchor: `${part}_L`, surfaceY: 0 })),
        { label: "Rear laces", anchor: "instep_R", part: "split-squat-stand.roller", allowSlide: true },
      ],
      checks,
      cameraHint: { view: "Side", azimuthDeg: 60, elevationDeg: 10, zoom: 1.25 },
    };
  },
});
