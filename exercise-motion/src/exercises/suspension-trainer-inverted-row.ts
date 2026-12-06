import { Vector3 } from "three";
import { anchorPoint, SIDES, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { carryProp, graspProp, gripCenter } from "../grasp";
import { deg, type Vec3 } from "../math";
import { powerRackMachine, propHandles } from "../machines";
import { hangingStrap, smallProp, smallPropPoint } from "../machines/small-props";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, pin, restOnPlane, within } from "../solver";
import { armsStraight, bladesApart, bladesTogether, controlledReturn, elbowBehind, flareDeg, PULL_PHASES, PULL_TEMPO } from "./_rows";

/** Hooks and safeties at the top holes, clear of the lifter lying under the bar. */
const machine = powerRackMachine({ hookY: 1.85, safetyY: 1.5 });
const bar = machine.handles!.pullup;
const handle = propHandles("prop-suspension-handle").grip;

/** The anchor's loop sits over the middle of the rack's pull-up bar; both straps leave from the split below it. */
const anchorState = { pos: [0, bar.pos[1] + bar.radius, bar.pos[2]] as Vec3, quat: [0, 0, 0, 1] as [number, number, number, number] };
const splitLocal = smallPropPoint("prop-suspension-anchor", "split");
const split: Vec3 = [anchorState.pos[0] + splitLocal[0], anchorState.pos[1] + splitLocal[1], anchorState.pos[2] + splitLocal[2]];
/**
 * From the split to the hand: "handles approximately at the level of your waist", about 1.0 m, with the hands a little
 * either side of the middle under the one anchor.
 */
const REACH = Math.hypot(0.19, split[1] - 1.0);
/** The heels on the floor this far in front of the anchor: the straps hang plumb at the start. */
const HEEL_Z = bar.pos[2] + 1.42;
const HEEL_X = 0.1;

const anchorProp = smallProp("suspensionAnchor", "prop-suspension-anchor");
const handles = SIDES.map((side) => smallProp(`handle${side}`, "prop-suspension-handle"));
const grasps = SIDES.map((side, i) => graspProp(side, handles[i].id, handle));
const straps = SIDES.map((side, i) => hangingStrap(`strap_${side}`, handles[i], split));

const grip = new Vector3();
const splitAt = new Vector3(...split);

function strapSlack(body: Body, frame: Frame, side: Side): number {
  gripCenter(body, frame, side, "hang", handle.radius, grip);
  return grip.distanceTo(splitAt) - REACH;
}

/** How far a strap leans fore and aft off vertical, in degrees; positive leans its bottom toward the feet. */
function strapForeAft(body: Body, frame: Frame, side: Side): number {
  gripCenter(body, frame, side, "hang", handle.radius, grip);
  return deg(Math.atan2(grip.z - split[2], split[1] - grip.y));
}

/** Knees, hips and shoulders in one line: how far the hip sags (+) or piks (-) off it, in degrees. */
function hipOffLine(body: Body, frame: Frame): number {
  const knee = frame.pos[body.index.knee_L].clone().add(frame.pos[body.index.knee_R]).multiplyScalar(0.5);
  const hip = frame.pos[body.index.hip_L].clone().add(frame.pos[body.index.hip_R]).multiplyScalar(0.5);
  const shoulder = frame.pos[body.index.shoulder_L].clone().add(frame.pos[body.index.shoulder_R]).multiplyScalar(0.5);
  const a = hip.clone().sub(knee);
  const b = shoulder.clone().sub(hip);
  return deg(Math.atan2(a.z * b.y - a.y * b.z, a.z * b.z + a.y * b.y));
}

const spineUp = new Vector3();
/** How far a hand sits toward the head from its shoulder along the trunk, in metres: negative is toward the feet. */
function handAlongTrunk(body: Body, frame: Frame, side: Side): number {
  spineUp.set(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  return anchorPoint(body, frame, `grip_${side}`).sub(frame.pos[body.index[`shoulder_${side}`]]).dot(spineUp);
}

const handleHeight = (body: Body, frame: Frame) => (anchorPoint(body, frame, "grip_L").y + anchorPoint(body, frame, "grip_R").y) / 2;

const checks: FormCheck[] = [
  {
    id: "straps-taut",
    label: "Straps taut, plumb at the start",
    cue: "For the standard version of this exercise, you can aim to have the straps directed vertically down toward the ground, so you can walk your feet forward if you notice that the straps are initially angled somewhat backward.",
    evaluate: ({ body, frames, top }) => {
      const slack = Math.max(...frames.map((f) => Math.max(...SIDES.map((s) => Math.abs(strapSlack(body, f, s))))));
      const lean = Math.max(...SIDES.map((s) => Math.abs(strapForeAft(body, frames[top], s))));
      const most = Math.max(...frames.map((f) => Math.max(...SIDES.map((s) => Math.abs(strapForeAft(body, f, s))))));
      return {
        pass: slack <= 0.01 && lean <= 6 && most <= 34,
        measured: `hands within ${(slack * 100).toFixed(1)} cm of the straps' length, straps ${lean.toFixed(0)}° off plumb at the start and at most ${most.toFixed(0)}° in the rep`,
      };
    },
  },
  {
    id: "straight-line",
    label: "Knees, hips and shoulders in a line",
    cue: "In the bridged position, which you will maintain throughout your set, you should be able to draw a straight line from your knees through your hips to your shoulders when viewed from the side.",
    evaluate: (context) => everyFrame(context, (frame) => Math.abs(hipOffLine(context.body, frame)), 8, "° off the line"),
  },
  {
    id: "heels-down",
    label: "Heels on the floor",
    cue: "Simulatenasouly drive the back of your heels into the ground while squeezing your glutes to bridge your hips upward with straight knees.",
    evaluate: (context) =>
      everyFrame(context, (frame) => Math.max(...SIDES.map((s) => Math.abs(anchorPoint(context.body, frame, `heel_${s}`).y))) * 100, 1, " cm off the floor"),
  },
  {
    id: "neutral-grip",
    label: "Palms face each other",
    cue: "Sit down on the ground with your legs outstretched in front of you and the handles situated a little in front of your torso before firmly grasping the handles with a neutral grip where your palms are facing in toward each other.",
    evaluate: (context) => everyFrame(context, (_, a) => Math.max(...SIDES.map((s) => Math.abs(deg(a[`forearm_${s}.pron`])))), 20, "° off neutral"),
  },
  {
    id: "chest-to-handles",
    label: "Chest to the handles, elbows at the torso",
    cue: "Pull through your full range of motion while aiming for the front of your chest to reach near the level of the handles, which will typically result in your elbows being aligned with your torso or a little behind your torso at the end of the lifting phase.",
    evaluate: ({ body, frames, bottom }) => {
      const gap = handleHeight(body, frames[bottom]) - anchorPoint(body, frames[bottom], "chestFront").y;
      const behind = Math.min(...SIDES.map((s) => elbowBehind(body, frames[bottom], s)));
      return { pass: gap <= 0.08 && behind >= -0.02, measured: `handles ${(gap * 100).toFixed(0)} cm above the chest, elbows ${(behind * 100).toFixed(1)} cm behind the shoulders at the top` };
    },
  },
  {
    id: "elbows-tucked",
    label: "Elbows tucked by the sides",
    cue: "Move your elbows through a path of motion that feels comfortable to you, which will typically involve keeping them tucked close to your sides with this exercise rather than notably flaring your elbows away from your sides.",
    evaluate: ({ body, frames, bottom }) => {
      const flare = Math.max(...SIDES.map((s) => flareDeg(body, frames[bottom], s)));
      return { pass: flare <= 35, measured: `elbows flare ${flare.toFixed(0)}° at the top` };
    },
  },
  armsStraight("Fully return to the starting position with your arms outstretched up in front of you."),
  bladesTogether("Pull your chest up toward the handles by driving your elbows simultaneously downward and backward while progressively bending them and pulling your shoulder blades together."),
  bladesApart("Allow your shoulder blades to spread apart naturally."),
  controlledReturn("While you do not have to lower yourself extremely slowly, you should actively resist the descent rather than abruptly dropping in an uncontrolled fashion."),
];

export const spec = composeExercise({
  id: "suspension-trainer-inverted-row",
  catalogId: "1a15c6f170d8807a903bf497e2880347",
  name: "Suspension Trainer Inverted Row",
  defaultLoadKg: 0,
  loadUnit: "total",
  machines: machine,
  setup(body) {
    const floor = new Vector3(0, 0, 0);
    const up = new Vector3(0, 1, 0);
    const hang = {
      "root.y": 0.42,
      "root.z": bar.pos[2] + 0.55,
      "root.pitch": -72,
      "hip.flex": 0,
      "knee.flex": 2,
      "ankle.dorsi": -25,
      "lumbar.flex": 0,
      "thoracic.flex": 0,
      "neck.flex": 5,
      "clavicle.prot": 15,
      "shoulder.elev": 85,
      "shoulder.plane": 85,
      "elbow.flex": 4,
      "forearm.pron": 0,
    };
    return {
      hints: {
        start: hang,
        end: {
          ...hang,
          "root.y": 0.75,
          "root.z": bar.pos[2] + 0.75,
          "root.pitch": -48,
          "clavicle.prot": -20,
          "shoulder.elev": 40,
          "shoulder.plane": -80,
          "elbow.flex": 110,
        },
      },
      goals: [
        ...SIDES.flatMap((side) => [
          within(({ frame }) => strapSlack(body, frame, side), -0.003, 0.003, 900),
          // The heels pivot on the floor where they were planted: the body swings up about them.
          restOnPlane(body, `heel_${side}`, floor, up, 800, 0.002),
          pin(body, `heel_${side}`, () => new Vector3(side === "L" ? HEEL_X : -HEEL_X, 0, HEEL_Z), 200, "xz"),
          angleWithin(body, `knee_${side}.flex`, 3, 8, 60),
          angleWithin(body, `hip_${side}.abd`, 4, 8, 40),
          angleWithin(body, `hip_${side}.flex`, -5, 6, 60),
          angleWithin(body, `ankle_${side}.dorsi`, -35, -10, 40),
          angleWithin(body, `forearm_${side}.pron`, -12, 12, 60),
          angleWithin(body, `wrist_${side}.flex`, -15, 15, 60),
          angleWithin(body, `wrist_${side}.dev`, -15, 15, 60),
          // The body pivots up about the heels: to bring the chest up to handles at waist height it rises to about 40°
          // and comes about 0.3 m toward the feet, and the straps lean after it, the heels' grip on the floor holding
          // the pull.
          within(({ frame }) => strapForeAft(body, frame, side), -4, 32, 20),
          // The two straps hang from one anchor, so each hand stays near the middle.
          within(({ frame }) => (side === "L" ? 1 : -1) * anchorPoint(body, frame, `grip_${side}`).x, 0.16, 0.3, 100),
        ]),
        within(({ frame }) => hipOffLine(body, frame), -5, 5, 20),
        lockAngle(body, "lumbar.flex", 0, 40),
        lockAngle(body, "thoracic.flex", 0, 40),
        lockAngle(body, "neck.flex", 5, 10),
        mirrored(body, 40),
      ],
      effort: true,
      keyGoals: {
        start: SIDES.flatMap((side) => [
            angleWithin(body, `elbow_${side}.flex`, 0, 6, 80),
            within(({ frame }) => strapForeAft(body, frame, side), -3, 3, 20),
            angleWithin(body, `clavicle_${side}.prot`, 8, 20, 40),
          ]),
        end: [
          ...SIDES.flatMap((side) => [
            angleWithin(body, `elbow_${side}.flex`, 100, 135, 60),
            within(({ frame }) => flareDeg(body, frame, side), 15, 30, 4),
            within(({ frame }) => elbowBehind(body, frame, side), 0.04, 0.1, 300),
            // The handles finish beside the lower chest a little outside the shoulders, so their straps run past them.
            within(({ frame }) => (side === "L" ? 1 : -1) * anchorPoint(body, frame, `grip_${side}`).x, 0.25, 0.3, 200),
            within(({ frame }) => handAlongTrunk(body, frame, side), -0.2, -0.12, 200),
            angleWithin(body, `clavicle_${side}.prot`, -25, -12, 40),
          ]),
          within(({ frame }) => handleHeight(body, frame) - anchorPoint(body, frame, "chestFront").y, -0.02, 0.04, 400),
        ],
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => frame.pos[body.index.thoracic].y,
      ground: "heel_L",
      props: [anchorProp, ...handles],
      propState: (frame) => [anchorState, ...SIDES.map((side, i) => carryProp(body, frame, handles[i], [grasps[i]], { toward: split }))],
      tethers: straps.map((s) => s.def),
      tetherState: (_frame, _extras, propStates) => straps.map((s, i) => s.state(propStates[i + 1])),
      grasps,
      loads: [],
      support: {
        kind: "planted",
        contacts: [{ kind: "rest", anchors: ["heel_L", "heel_R"] }],
      },
      required: [],
      tempo: PULL_TEMPO,
      phaseLabels: PULL_PHASES,
      checks,
      cameraHint: { view: "Side", azimuthDeg: -110, elevationDeg: 10 },
    };
  },
});
