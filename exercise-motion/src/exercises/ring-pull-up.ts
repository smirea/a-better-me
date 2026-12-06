import { Vector3 } from "three";
import { anchorPoint, centerOfMass, SIDES, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { carryProp, graspProp, gripCenter } from "../grasp";
import { deg, type Vec3 } from "../math";
import { powerRackMachine, propHandles } from "../machines";
import { hangingStrap, smallProp, smallPropPoint } from "../machines/small-props";
import { POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, within, type Goal } from "../solver";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

/** The rack's hooks and safeties go to the bottom holes, out of the way of the hanging legs. */
const machine = powerRackMachine({ hookY: 0.35, safetyY: 0.2 });
const bar = machine.handles!.pullup;
/** The straps loop over the rack's pull-up bar, about shoulder width apart. */
const STRAP_X = 0.23;
/**
 * Strap from the top of the bar down to the ring's buckle. A 2.2 m bar leaves the rings at about 1.8 m, low enough
 * that the knees bend to keep the feet off the floor, which the instructions allow.
 */
const STRAP = 0.02;
const tops: Record<Side, Vec3> = {
  L: [STRAP_X, bar.pos[1] + bar.radius, bar.pos[2]],
  R: [-STRAP_X, bar.pos[1] + bar.radius, bar.pos[2]],
};
/** From the grip in the bottom of the ring to the buckle: the ring hangs in line with its strap. */
const RING_REACH = smallPropPoint("prop-gym-ring", "eye")[1];

const rings = SIDES.map((side) => smallProp(`ring${side}`, "prop-gym-ring"));
const grasps = SIDES.map((side, i) => graspProp(side, rings[i].id, propHandles("prop-gym-ring").hang));
const straps = SIDES.map((side, i) => hangingStrap(`strap_${side}`, rings[i], tops[side]));

const grip = new Vector3();
const top = new Vector3();

/** How much longer than the strap and ring the line from the strap's top to the hand is, in metres. */
function strapSlack(body: Body, frame: Frame, side: Side): number {
  gripCenter(body, frame, side, "hang", propHandles("prop-gym-ring").hang.radius, grip);
  return grip.distanceTo(top.set(...tops[side])) - STRAP - RING_REACH;
}

/** How far each strap leans off vertical, fore and aft and side to side, in degrees, the worse of the two straps. */
function strapLean(body: Body, frame: Frame): { foreAft: number; sideways: number } {
  const leans = SIDES.map((side) => {
    gripCenter(body, frame, side, "hang", propHandles("prop-gym-ring").hang.radius, grip);
    const d = top.set(...tops[side]).sub(grip);
    return { foreAft: Math.abs(deg(Math.atan2(d.z, d.y))), sideways: Math.abs(deg(Math.atan2(d.x, d.y))) };
  });
  return { foreAft: Math.max(...leans.map((l) => l.foreAft)), sideways: Math.max(...leans.map((l) => l.sideways)) };
}

const forearm = new Vector3();
const strap = new Vector3();
/** Angle between the forearm and its strap, in degrees: hanging, the forearm lines up under the ring. */
function forearmOffStrap(body: Body, frame: Frame, side: Side): number {
  forearm.subVectors(frame.pos[body.index[`wrist_${side}`]], frame.pos[body.index[`elbow_${side}`]]).normalize();
  gripCenter(body, frame, side, "hang", propHandles("prop-gym-ring").hang.radius, grip);
  strap.set(...tops[side]).sub(grip).normalize();
  return deg(forearm.angleTo(strap));
}

const thumb = new Vector3();
/** The ring's bottom lies across the palm, so the thumb's axis runs square to the strap. */
function ringAcrossHand(body: Body, side: Side, weight: number): Goal {
  return ({ frame, push }) => {
    thumb.set(0, 0, 1).applyQuaternion(frame.rot[body.index[`wrist_${side}`]]);
    gripCenter(body, frame, side, "hang", propHandles("prop-gym-ring").hang.radius, grip);
    strap.set(...tops[side]).sub(grip).normalize();
    push(weight * thumb.dot(strap));
  };
}

/**
 * How far the thumb points back, as a cosine: 1 at the top of the pull with the palms facing each other, so each
 * ring's plane turns fore and aft beside the shoulder instead of across it.
 */
function thumbBack(body: Body, frame: Frame, side: Side): number {
  return -thumb.set(0, 0, 1).applyQuaternion(frame.rot[body.index[`wrist_${side}`]]).z;
}

/** How far the torso leans back off vertical, in degrees; negative leans forward. */
function torsoLeanBack(body: Body, frame: Frame): number {
  const up = new Vector3(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(Math.atan2(-up.z, up.y));
}

/** How far each thigh points off straight down, in degrees; positive brings the knees forward. */
function thighForward(body: Body, frame: Frame, side: Side): number {
  const hip = frame.pos[body.index[`hip_${side}`]];
  const knee = frame.pos[body.index[`knee_${side}`]];
  return deg(Math.atan2(knee.z - hip.z, hip.y - knee.y));
}

/**
 * Free rings swing until the body's weight hangs straight under the straps: fore and aft distance from the strap
 * tops to the centre of mass, in metres.
 */
const underStraps = (body: Body, frame: Frame) => centerOfMass(body, frame).z - tops.L[2];

const ringHeight = (body: Body, frame: Frame) => (anchorPoint(body, frame, "grip_L").y + anchorPoint(body, frame, "grip_R").y) / 2;

const checks: FormCheck[] = [
  {
    id: "rings-hang",
    label: "Straps stay taut and hang straight",
    cue: "Adjust a pair of securely anchored gymnastic rings to be fairly close to shoulder width apart and elevated above your head.",
    evaluate: (context) => {
      const slack = Math.max(...context.frames.map((f) => Math.max(...SIDES.map((s) => Math.abs(strapSlack(context.body, f, s))))));
      const leans = context.frames.map((f) => strapLean(context.body, f));
      const foreAft = Math.max(...leans.map((l) => l.foreAft));
      const sideways = Math.max(...leans.map((l) => l.sideways));
      return {
        pass: slack <= 0.01 && foreAft <= 6 && sideways <= 10,
        measured: `hands within ${(slack * 100).toFixed(1)} cm of the straps' length, straps at most ${foreAft.toFixed(0)}° fore and aft and ${sideways.toFixed(0)}° sideways off vertical`,
      };
    },
  },
  {
    id: "dead-hang",
    label: "Hang on straight elbows at the start",
    cue: "Lift your feet up off the ground by bending your knees to begin hanging on the rings with straight elbows.",
    evaluate: ({ angles, top }) => {
      const bend = Math.max(deg(angles[top]["elbow_L.flex"]), deg(angles[top]["elbow_R.flex"]));
      return { pass: bend <= 10, measured: `elbows bent ${bend.toFixed(0)}° in the hang` };
    },
  },
  {
    id: "shoulders-down",
    label: "Shoulder blades pulled down",
    cue: "While hanging on the rings with straight elbows, simultaneously pull your shoulder blades down and mildly arch your middle and upper back to angle your chest slightly upward.",
    evaluate: (context) => everyFrame(context, (_, a) => Math.max(deg(a["clavicle_L.elev"]), deg(a["clavicle_R.elev"])), 22, "° of shrug"),
  },
  {
    id: "chest-to-rings",
    label: "Chest up to the rings, arms at the sides",
    cue: "Strive to pull through your full available range of motion, which commonly results in the upper arms near the sides of the torso and elbows bent enough that the forearms contact the biceps.",
    evaluate: ({ body, frames, angles, bottom }) => {
      const frame = frames[bottom];
      const below = ringHeight(body, frame) - anchorPoint(body, frame, "sternum").y;
      const elbows = Math.min(deg(angles[bottom]["elbow_L.flex"]), deg(angles[bottom]["elbow_R.flex"]));
      const arms = Math.max(...SIDES.map((s) => deg(angles[bottom][`shoulder_${s}.elev`])));
      return {
        pass: below <= 0.12 && elbows >= 110 && arms <= 50,
        measured: `rings ${(below * 100).toFixed(0)} cm above the sternum, elbows ${elbows.toFixed(0)}°, upper arms ${arms.toFixed(0)}° off the sides at the top`,
      };
    },
  },
  {
    id: "grip-width",
    label: "Rings near shoulder width",
    cue: "Adjust a pair of securely anchored gymnastic rings to be fairly close to shoulder width apart and elevated above your head.",
    evaluate: ({ body, frames, top }) => {
      const hands = anchorPoint(body, frames[top], "grip_L").x - anchorPoint(body, frames[top], "grip_R").x;
      const shoulders = frames[top].pos[body.index.shoulder_L].x - frames[top].pos[body.index.shoulder_R].x;
      const ratio = hands / shoulders;
      return { pass: ratio >= 0.9 && ratio <= 1.5, measured: `hands ${(ratio * 100).toFixed(0)}% of the shoulder joints' width` };
    },
  },
  {
    id: "no-leg-swing",
    label: "Legs don't swing",
    cue: "Regardless, avoid swinging your legs during the rep.",
    evaluate: (context) => {
      const thighs = context.frames.map((f) => thighForward(context.body, f, "L"));
      const swing = Math.max(...thighs) - Math.min(...thighs);
      return { pass: swing <= 12, measured: `thighs swing through ${swing.toFixed(0)}°` };
    },
  },
  {
    id: "feet-off-floor",
    label: "Feet stay off the ground",
    cue: "You only need to bend your knees as much as is required to keep your feet above the ground.",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) => -Math.min(...SIDES.flatMap((side) => ["heel", "toe"].map((p) => anchorPoint(context.body, frame, `${p}_${side}`).y))) * 100,
        -3,
        " cm (negative is clear of the floor)",
      ),
  },
];

export const spec = composeExercise({
  id: "ring-pull-up",
  catalogId: "1a15c6f170d8807dbb6ef4be8153acaa",
  name: "Ring Pull-Up",
  defaultLoadKg: 0,
  loadUnit: "total",
  machines: machine,
  setup(body) {
    const hang = {
      ...POSTURE_HINTS.hanging,
      "root.y": 0.78,
      "root.z": bar.pos[2] - 0.02,
      "hip.flex": 15,
      "hip.abd": 6,
      "knee.flex": 120,
      "ankle.dorsi": -30,
      "lumbar.flex": -6,
      "thoracic.flex": -4,
      "neck.flex": 0,
      "clavicle.elev": 14,
      "shoulder.elev": 168,
      "shoulder.plane": 25,
      "elbow.flex": 4,
      "forearm.pron": 80,
    };
    return {
      hints: {
        start: hang,
        end: {
          ...hang,
          "root.y": 1.2,
          "clavicle.elev": 0,
          "shoulder.elev": 30,
          "shoulder.plane": 10,
          "elbow.flex": 135,
          "forearm.pron": 20,
        },
      },
      goals: [
        ...SIDES.flatMap((side) => [
          within(({ frame }) => strapSlack(body, frame, side), -0.003, 0.003, 400),
          // Free rings hang plumb under their straps' tops.
          within(({ frame }) => (side === "L" ? 1 : -1) * (anchorPoint(body, frame, `grip_${side}`).x - tops[side][0]), -0.03, 0.03, 200),
          within(({ frame }) => anchorPoint(body, frame, `grip_${side}`).z - tops[side][2], -0.02, 0.02, 200),
          within(({ frame }) => forearmOffStrap(body, frame, side), 0, 25, 3),
          ringAcrossHand(body, side, 60),
          angleWithin(body, `wrist_${side}.flex`, -15, 15, 60),
          angleWithin(body, `wrist_${side}.dev`, -15, 15, 60),
          // "Allow your palms to rotate naturally": from facing forward in the hang toward facing each other at the top.
          angleWithin(body, `forearm_${side}.pron`, 0, 90, 40),
          angleWithin(body, `hip_${side}.abd`, 4, 10, 40),
          angleWithin(body, `hip_${side}.rot`, -10, 10, 40),
          // Knees bent just enough to clear the floor, and held there: the legs don't swing.
          angleWithin(body, `knee_${side}.flex`, 112, 125, 60),
          angleWithin(body, `ankle_${side}.dorsi`, -40, -20, 40),
          within(({ frame }) => thighForward(body, frame, side), 9, 13, 6),
          // Shoulder blades pulled down: the shrug from the bodyweight is resisted all through.
          angleWithin(body, `clavicle_${side}.elev`, -6, 18, 60),
        ]),
        within(({ frame }) => underStraps(body, frame), -0.015, 0.015, 400),
        within(({ frame }) => torsoLeanBack(body, frame), -4, 22, 3),
        mirrored(body, 40),
        // "Mildly arch your middle and upper back": the proud chest held all set.
        angleWithin(body, "thoracic.flex", -12, -2, 40),
        angleWithin(body, "lumbar.flex", -10, 2, 40),
        lockAngle(body, "neck.flex", 0, 8),
      ],
      effort: true,
      keyGoals: {
        start: SIDES.flatMap((side) => [angleWithin(body, `elbow_${side}.flex`, 0, 6, 80), angleWithin(body, `forearm_${side}.pron`, 70, 90, 40)]),
        end: [
          ...SIDES.flatMap((side) => [
            angleWithin(body, `elbow_${side}.flex`, 125, 145, 80),
            angleWithin(body, `shoulder_${side}.elev`, 10, 40, 60),
            angleWithin(body, `forearm_${side}.pron`, 0, 30, 40),
            within(({ frame }) => thumbBack(body, frame, side), 0.8, 1, 60),
          ]),
          within(({ frame }) => ringHeight(body, frame) - anchorPoint(body, frame, "sternum").y, 0, 0.08, 100),
        ],
      },
      tempo: hypertrophyTempo("toEnd"),
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => frame.pos[body.index.pelvis].y,
      ground: "grip_L",
      props: rings,
      propState: (frame) => SIDES.map((side, i) => carryProp(body, frame, rings[i], [grasps[i]], { toward: tops[side] })),
      tethers: straps.map((s) => s.def),
      tetherState: (_frame, _extras, propStates) => straps.map((s, i) => s.state(propStates[i])),
      grasps,
      loads: [],
      support: { kind: "hanging" },
      required: [],
      phaseLabels: ["Pull", "Top", "Lower", "Hang"],
      checks: [...checks, checkControlledLowering("You do not need to perform an extremely slow lowering phase, but you should actively control the entire descent rather than just letting gravity pull you down abruptly.", "toEnd")],
      cameraHint: { view: "Angle", azimuthDeg: -35, elevationDeg: 5 },
    };
  },
});
