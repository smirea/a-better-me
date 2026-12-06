import { anchorPoint, SIDES, type Body, type Frame } from "../body";
import { everyFrame } from "../checks";
import type { HandleSpec } from "../contracts";
import type { PropDef } from "../equipment";
import type { ExerciseSpec, FormCheck } from "../exercise";
import { carryProp, graspProp } from "../grasp";
import { deg } from "../math";
import { dumbbellProp, propHandles } from "../machines";
import { plantBothFeet, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, within } from "../solver";
import {
  bothWithin,
  dumbbellsClearOfBody,
  elbowHingeYaw,
  handAcross,
  handleOffAcross,
  solesOnFloor,
  spanOver,
  torsoLean,
  upperArmForward,
  upperArmOut,
  worstOver,
} from "./_dumbbells";
import { checkControlledLowering, checkShouldersSet, holdShouldersSet, LIFT_FIRST } from "./_arms";

export interface StandingCurl {
  id: string;
  catalogId: string;
  name: string;
  loadKg: number;
  /** Forearm rotation the grip holds, in degrees: negative turns the palms forward. */
  pronation: [number, number];
  /** How far off the side-to-side line the handles run, in degrees: near 0 underhand, near 90 neutral. */
  handle: [number, number];
  /** Heels this far either side of the midline. */
  stanceX: number;
  cues: {
    stance: string;
    grip: string;
    upperArms: string;
    full: string;
    extended: string;
    sides: string;
  };
  gripLabel: string;
  /**
   * Furthest the upper arm may sit out from the side, in degrees: dumbbells held across the body need the hands
   * out past the thighs, a neutral grip doesn't.
   */
  armOut: number;
  /** How far the elbows bend at the top: "fully flexed". */
  fullFlexDeg: number;
  /** A dumbbell other than `prop-dumbbell`, such as one with a fat grip on its handle. */
  dumbbell?: { prop: (id: string) => PropDef; handle: HandleSpec };
}

/** How far forward of hanging the upper arm may drift before it counts as swinging, in degrees. */
const ARM_FORWARD = 15;
/** How far out to the side the upper arm may sit and still be "by your sides", in degrees. */
const ARM_OUT = 20;

/** A standing two-dumbbell curl with the upper arms pinned at the sides; the grip is what tells the variants apart. */
export function standingCurl(c: StandingCurl): ExerciseSpec {
  const checks: FormCheck[] = [
    checkControlledLowering("After your elbows have fully flexed, reverse the motion by lowering the dumbbells in a controlled manner until your elbows have returned to an extended position."),
    {
      id: "upright-stance",
      label: "Stands upright",
      cue: c.cues.stance,
      evaluate: (context) => everyFrame(context, (frame) => Math.abs(torsoLean(context.body, frame)), 8, "° of torso lean"),
    },
    {
      id: "stance-width",
      label: "Stance width",
      cue: c.cues.stance,
      evaluate: ({ body, frames, top }) => {
        const frame = frames[top];
        const heels = anchorPoint(body, frame, "heel_L").x - anchorPoint(body, frame, "heel_R").x;
        const target = c.stanceX * 2;
        const pass = Math.abs(heels - target) <= 0.04;
        return { pass, measured: `heels ${(heels * 100).toFixed(0)} cm apart (target ${(target * 100).toFixed(0)} cm)` };
      },
    },
    {
      id: "grip",
      label: c.gripLabel,
      cue: c.cues.grip,
      evaluate: (context) =>
        everyFrame(
          context,
          (frame, a) => {
            let worst = 0;
            for (const side of SIDES) {
              const pron = deg(a[`forearm_${side}.pron`]);
              const turn = handleOffAcross(context.body, frame, side);
              worst = Math.max(worst, c.pronation[0] - pron, pron - c.pronation[1], c.handle[0] - turn, turn - c.handle[1]);
            }
            return Math.max(0, worst);
          },
          0,
          "° outside the grip (forearm rotation or handle direction)",
        ),
    },
    {
      id: "upper-arms-fixed",
      label: "Upper arms stay fixed",
      cue: c.cues.upperArms,
      evaluate: (context) => {
        const forward = worstOver(context, (frame, side) => upperArmForward(context.body, frame, side), "max");
        const swing = spanOver(context, (frame, side) => upperArmForward(context.body, frame, side));
        return {
          pass: forward <= ARM_FORWARD && swing <= ARM_FORWARD,
          measured: `upper arms reach ${forward.toFixed(0)}° forward of hanging and swing through ${swing.toFixed(0)}°`,
        };
      },
    },
    {
      id: "full-flexion",
      label: "Elbows fully flex",
      cue: c.cues.full,
      evaluate: ({ angles, bottom }) => {
        const flex = Math.min(deg(angles[bottom]["elbow_L.flex"]), deg(angles[bottom]["elbow_R.flex"]));
        return { pass: flex >= c.fullFlexDeg, measured: `elbows bend to ${flex.toFixed(0)}° at the top (at least ${c.fullFlexDeg}°)` };
      },
    },
    {
      id: "elbows-extended",
      label: "Elbows return to straight",
      cue: c.cues.extended,
      evaluate: ({ angles, top }) => {
        const flex = Math.max(deg(angles[top]["elbow_L.flex"]), deg(angles[top]["elbow_R.flex"]));
        return { pass: flex <= 8, measured: `elbows ${flex.toFixed(0)}° bent at the bottom` };
      },
    },
    {
      id: "arms-at-sides",
      label: "Upper arms stay by the sides",
      cue: c.cues.sides,
      evaluate: (context) =>
        everyFrame(
          context,
          (frame) => Math.max(...SIDES.map((side) => upperArmOut(context.body, frame, side))),
          ARM_OUT,
          "° out from the sides",
        ),
    },
    checkShouldersSet(SIDES),
  ];

  return composeExercise({
    id: c.id,
    catalogId: c.catalogId,
    name: c.name,
    defaultLoadKg: c.loadKg,
    loadUnit: "perSide",
    setup(body: Body) {
      const handle = c.dumbbell?.handle ?? propHandles("prop-dumbbell").grip;
      const makeDumbbell = c.dumbbell?.prop ?? dumbbellProp;
      const props = [makeDumbbell("dbL"), makeDumbbell("dbR")];
      const grasps = [graspProp("L", "dbL", handle), graspProp("R", "dbR", handle)];
      const pron = (c.pronation[0] + c.pronation[1]) / 2;
      const hang = {
        ...POSTURE_HINTS.standing,
        "hip.abd": 5,
        "shoulder.elev": 12,
        "shoulder.plane": 30,
        "elbow.flex": 6,
        "forearm.pron": pron,
        "lumbar.flex": 0,
        "thoracic.flex": 0,
        "neck.flex": 0,
      };
      return {
        hints: {
          start: hang,
          end: { ...hang, "shoulder.elev": 10, "shoulder.plane": 70, "elbow.flex": c.fullFlexDeg + 4 },
        },
        goals: [
          ...plantBothFeet(body, c.stanceX, -0.04, 0.12, 0, 400),
          mirrored(body, 80),
          ...SIDES.flatMap((side) => [
            angleWithin(body, `forearm_${side}.pron`, c.pronation[0] + 2, c.pronation[1] - 2, 80),
            // The grip is set once and held: a forearm left free to roll inside its range trades load between the
            // wrist and shoulder rotators from frame to frame.
            lockAngle(body, `forearm_${side}.pron`, pron, 20),
            angleWithin(body, `knee_${side}.flex`, 3, 10, 40),
            angleWithin(body, `ankle_${side}.inv`, -3, 3, 60),
            // A curl holds the wrist straight under the dumbbell; left to the load, the hand would hang off it.
            angleWithin(body, `wrist_${side}.flex`, -8, 8, 60),
            lockAngle(body, `wrist_${side}.flex`, 0, 10),
            angleWithin(body, `wrist_${side}.dev`, -12, 5, 60),
          ]),
          ...holdShouldersSet(body, SIDES),
          bothWithin((frame, side) => handleOffAcross(body, frame, side), c.handle[0] + 3, c.handle[1] - 3, 3),
          dumbbellsClearOfBody(body, 150),
          bothWithin((frame, side) => upperArmForward(body, frame, side), 4, 7, 3),
          // The forearm curls up in front of its upper arm, not across the body.
          bothWithin((frame, side) => handAcross(body, frame, side), -4, 4, 7),
          bothWithin((frame, side) => upperArmOut(body, frame, side), c.armOut - 2, c.armOut, 3),
          within(({ frame }) => torsoLean(body, frame), -4, 4, 2),
          lockAngle(body, "lumbar.flex", 0, 20),
          lockAngle(body, "thoracic.flex", 0, 20),
          lockAngle(body, "neck.flex", 0, 8),
        ],
        effort: true,
        // "Upper arms fixed": the arm keeps its turn about its own length, which otherwise drifts with the load.
        steady: SIDES.map((side) => (frame: Frame) => elbowHingeYaw(body, frame, side)),
        keyGoals: {
          // All the way down: the stretched end of a curl is where it grows the arm most (Pedrosa 2023).
          start: SIDES.map((side) => angleWithin(body, `elbow_${side}.flex`, 3, 7, 60)),
          end: SIDES.map((side) => angleWithin(body, `elbow_${side}.flex`, c.fullFlexDeg + 2, 148, 60)),
        },
        stiffness: { default: 0.3, root: 0.3 },
        progress: (frame) => anchorPoint(body, frame, "grip_L").y,
        ground: "heel_L",
        props,
        propState: (frame) => props.map((prop) => carryProp(body, frame, prop, grasps)),
        grasps,
        loads: SIDES.map((side) => ({ anchor: `grip_${side}`, share: 1, grip: "hang" as const })),
        support: { kind: "standing" },
        tempo: LIFT_FIRST,
        phaseLabels: ["Curl", "Top", "Lower", "Bottom"],
        required: solesOnFloor(),
        checks,
        cameraHint: { view: "Angle", azimuthDeg: -40, elevationDeg: 10, zoom: 1.15 },
      };
    },
  });
}
