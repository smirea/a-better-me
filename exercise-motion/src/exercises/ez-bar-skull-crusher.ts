import { Vector3 } from "three";
import { anchorPoint, SIDES, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import { footContact, type FormCheck } from "../exercise";
import { carryProp, graspProp, holdGrasp, keepGraspSpan } from "../grasp";
import { deg } from "../math";
import { adjustableBenchMachine, loadedEzBar, propHandles } from "../machines";
import { plantBothFeet, POSTURE_HINTS, restBackOnPad } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, restOnPlane, within } from "../solver";
import { checkControlledLowering, LOWER_FIRST } from "./_arms";

const LOAD_KG = 25;
/** Feet set wide, either side of the bench's front foot, which sits right under the knees with the head at the bench's end. */
const STANCE_X = 0.3;
const HEEL_Z = 0.36;

const handles = propHandles("prop-ez-bar");

function barCentre(body: Body, frame: Frame, at = new Vector3()) {
  return anchorPoint(body, frame, "press_L", at).add(anchorPoint(body, frame, "press_R")).multiplyScalar(0.5);
}

/** How far the upper arm leans off vertical seen from the side, toward the head (positive) or the feet, in degrees. */
function upperArmLean(body: Body, frame: Frame, side: Side): number {
  const shoulder = frame.pos[body.index[`shoulder_${side}`]];
  const elbow = frame.pos[body.index[`elbow_${side}`]];
  return deg(Math.atan2(shoulder.z - elbow.z, elbow.y - shoulder.y));
}

/** Gap between the bar's line and the forehead, in metres. */
function barToForehead(body: Body, frame: Frame): number {
  return barCentre(body, frame).distanceTo(anchorPoint(body, frame, "forehead"));
}

/** How far the bar sits toward the head (negative) or the feet from over the shoulder joints, in metres. */
function barPastShoulders(body: Body, frame: Frame): number {
  const shoulders = (frame.pos[body.index.shoulder_L].z + frame.pos[body.index.shoulder_R].z) / 2;
  return barCentre(body, frame).z - shoulders;
}

const span = (angles: Record<string, number>[], key: string) => {
  let lo = Infinity;
  let hi = -Infinity;
  for (const a of angles) {
    lo = Math.min(lo, deg(a[key]));
    hi = Math.max(hi, deg(a[key]));
  }
  return hi - lo;
};

const checks: FormCheck[] = [
  checkControlledLowering("While you do not have to perform the lowering phase with an extremely slow tempo, you should be actively controlling the weight the entire way, especially when the bar approaches your head.", false),
  {
    id: "upper-arms-vertical",
    label: "Upper arms stay vertical",
    cue: "When viewed from the side, the proper elbow position should result in your upper arms remaining in a vertical position.",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) => Math.max(...SIDES.map((side) => Math.abs(upperArmLean(context.body, frame, side)))),
        12,
        "° of upper arm lean",
      ),
  },
  {
    id: "elbows-only",
    label: "The forearms do the moving",
    cue: "Essentially all the motion should occur from your forearms hinging at your elbows without any shoulder motion.",
    evaluate: ({ angles }) => {
      const elbow = Math.min(span(angles, "elbow_L.flex"), span(angles, "elbow_R.flex"));
      const shoulder = Math.max(span(angles, "shoulder_L.elev"), span(angles, "shoulder_R.elev"));
      return {
        pass: elbow >= 70 && shoulder <= 12,
        measured: `elbows move ${elbow.toFixed(0)}°, shoulders ${shoulder.toFixed(0)}°`,
      };
    },
  },
  {
    id: "before-forehead",
    label: "Bar stops just before the forehead",
    cue: "Finish lowering the bar just before it reaches your forehead.",
    evaluate: ({ body, frames, bottom }) => {
      const gap = barToForehead(body, frames[bottom]) * 100;
      return { pass: gap >= 2 && gap <= 9, measured: `bar finishes ${gap.toFixed(1)} cm from the forehead` };
    },
  },
  {
    id: "lockout",
    label: "Elbows straight, bar over the shoulders",
    cue: "You should finish with your elbows fully straightened as the bar is vertically above your shoulders.",
    evaluate: ({ body, frames, angles, top }) => {
      const elbow = Math.max(deg(angles[top]["elbow_L.flex"]), deg(angles[top]["elbow_R.flex"]));
      const off = barPastShoulders(body, frames[top]) * 100;
      return {
        pass: elbow <= 10 && Math.abs(off) <= 5,
        measured: `elbows ${elbow.toFixed(0)}° bent, bar ${off.toFixed(1)} cm from over the shoulders at the top`,
      };
    },
  },
  {
    id: "grip-width",
    label: "Hands shoulder width or mildly closer",
    cue: "Your hands should be about shoulder-width apart or mildly closer.",
    evaluate: ({ body, frames, top }) => {
      const hands = anchorPoint(body, frames[top], "press_L").x - anchorPoint(body, frames[top], "press_R").x;
      const shoulders = frames[top].pos[body.index.shoulder_L].x - frames[top].pos[body.index.shoulder_R].x;
      const ratio = hands / shoulders;
      return { pass: ratio >= 0.7 && ratio <= 1.1, measured: `hands ${(ratio * 100).toFixed(0)}% of shoulder width` };
    },
  },
  {
    id: "straight-wrists",
    label: "Wrists reasonably straight",
    cue: "In this starting position (that should look like the end of a bench press rep), the bar should be sitting on top of the bases of your palms (AKA heels of your hands) with reasonably straight wrists.",
    evaluate: (context) =>
      everyFrame(context, (_, a) => Math.max(-deg(a["wrist_L.flex"]), -deg(a["wrist_R.flex"])), 30, "° of wrist extension"),
  },
  {
    id: "feet-planted",
    label: "Feet stay put",
    cue: "Once you are lying down, your feet should be on the ground in a stable position with your knees bent. You will keep them in this position throughout the exercise.",
    evaluate: (context) =>
      everyFrame(context, (frame) => {
        let worst = 0;
        for (const side of SIDES) {
          for (const part of ["heel", "ballIn", "ballOut", "toe"]) {
            worst = Math.max(worst, Math.abs(anchorPoint(context.body, frame, `${part}_${side}`).y));
          }
        }
        return worst * 1000;
      }, 12, " mm off the floor"),
  },
];

export const spec = composeExercise({
  id: "ez-bar-skull-crusher",
  catalogId: "1a15c6f170d88003bf5cd77bef6a5034",
  name: "EZ Bar Skull Crusher",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  machines: () => adjustableBenchMachine({ backAngleDeg: 0 }),
  setup(body, ctx) {
    const bench = ctx.machine!;
    const back = bench.surfaces!.back;
    const loaded = loadedEzBar("bar", LOAD_KG);
    const ez = loaded.props[0];
    // The angled inner grips: a semi-overhand grip, palms turned backward and in, hands mildly inside shoulder width.
    const gL = graspProp("L", "bar", handles.inner_L, "press");
    const gR = graspProp("R", "bar", handles.inner_R, "press");
    const grasps = [gL, gR];
    const lying = POSTURE_HINTS.supineFlat;
    const top = {
      ...lying,
      "root.y": 0.555,
      // The head right by the end of the bench.
      "root.z": -0.04,
      "root.pitch": -86,
      "hip.flex": 14,
      "hip.abd": 14,
      "knee.flex": 82,
      "ankle.dorsi": 6,
      "lumbar.flex": -6,
      "thoracic.flex": -4,
      "neck.flex": 4,
      "clavicle.prot": 0,
      "shoulder.elev": 90,
      "shoulder.plane": 88,
      "shoulder.twist": 20,
      "elbow.flex": 4,
      "forearm.pron": 55,
      "wrist.flex": -10,
    };
    return {
      hints: {
        start: top,
        end: { ...top, "shoulder.elev": 96, "elbow.flex": 115, "wrist.flex": -15 },
      },
      goals: [
        // With the head at the end of the bench the buttocks rest on the back pad, short of the seat.
        ...restBackOnPad(body, back, { sacrumAlong: null, occiputAlong: null, upperBackAlong: 0.62, weight: 80 }),
        restOnPlane(body, "occiput", new Vector3(...back.origin), new Vector3(...back.normal), 120, 0.008),
        ...plantBothFeet(body, STANCE_X, HEEL_Z, 0.3, 0, 120),
        ...grasps.map((g) => holdGrasp(body, g, ctx.live, { style: "overhand", weight: 80, align: 6, wrist: 1 })).flat(),
        keepGraspSpan(body, gL, gR, ez, 80),
        ...SIDES.flatMap((side) => [
          within(({ frame }) => upperArmLean(body, frame, side), -4, 4, 6),
          angleWithin(body, `wrist_${side}.flex`, -20, 10, 40),
        ]),
        mirrored(body, 40),
        lockAngle(body, "lumbar.flex", -6, 12),
        lockAngle(body, "thoracic.flex", -4, 12),
        lockAngle(body, "neck.flex", 4, 8),
      ],
      effort: true,
      keyGoals: {
        start: [
          lockAngle(body, "elbow_L.flex", 4, 60),
          lockAngle(body, "elbow_R.flex", 4, 60),
          within(({ frame }) => barPastShoulders(body, frame), -0.03, 0.03, 300),
        ],
        end: [within(({ frame }) => barToForehead(body, frame), 0.03, 0.07, 300)],
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => -barCentre(body, frame).y,
      tempo: LOWER_FIRST,
      ground: "pelvisBottom",
      props: loaded.props,
      propState: (frame) => loaded.states(carryProp(body, frame, ez, grasps)),
      grasps,
      loads: [{ anchor: "press_L", with: "press_R", share: 1, grip: "press" }],
      support: {
        kind: "lying",
        passive: ["lumbar", "thoracic", "neck"],
        bars: [["press_L", "press_R"]],
        contacts: SIDES.map((side) => footContact(side)),
      },
      required: [
        { label: "Buttocks", anchor: "sacrum", part: "adjustable-bench.back_pad" },
        { label: "Upper back", anchor: "upperBack", part: "adjustable-bench.back_pad" },
        { label: "Head", anchor: "occiput", part: "adjustable-bench.back_pad" },
        ...SIDES.flatMap((side) =>
          (["heel", "ballIn", "ballOut", "toe"] as const).map((part) => ({
            label: `${side === "L" ? "Left" : "Right"} ${part}`,
            anchor: `${part}_${side}`,
            surfaceY: 0,
          })),
        ),
      ],
      checks,
      cameraHint: { view: "Side", azimuthDeg: -75, elevationDeg: 15, zoom: 1.15 },
    };
  },
});
