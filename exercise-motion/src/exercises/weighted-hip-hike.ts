import { Vector3 } from "three";
import { anchorPoint, type Body, type Frame, type PoseHints, type Side } from "../body";
import { everyFrame } from "../checks";
import { footContact, type FormCheck, type RequiredContact } from "../exercise";
import { carryProp, graspProp } from "../grasp";
import { deg } from "../math";
import { aerobicStepMachine, dumbbellProp, propHandles } from "../machines";
import { POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { holdShouldersSet } from "./_arms";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";
import { angleWithin, keepAbove, keepApart, lockAngle, plantFootFlat, within } from "../solver";

/** "A step height of a few inches (about 8-10cm) is sufficiently tall": the club step's platform with no risers. */
const STEP_Y = 0.1;
/** The stance foot, a hip's width left of the midline. */
const FOOT_X = 0.09;
const HEEL_Z = -0.08;
/** The deck's right end, just past the stance foot's inside edge, so the free foot hangs clear of it. */
const DECK_END_X = 0.015;
const DECK_HALF_LENGTH = 0.46;
const step = aerobicStepMachine({ height: STEP_Y, pos: [DECK_END_X + DECK_HALF_LENGTH, 0, HEEL_Z + 0.12] });

const across = new Vector3();
/** How far the right hip bone sits below the left, in degrees: positive dropped, negative hiked. */
export function pelvisDrop(body: Body, frame: Frame): number {
  across.set(1, 0, 0).applyQuaternion(frame.rot[body.index.pelvis]);
  return deg(Math.asin(Math.max(-1, Math.min(1, across.y))));
}

const up = new Vector3();
/** How far the chest leans off vertical, any way, in degrees. */
function trunkTilt(body: Body, frame: Frame): number {
  up.set(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(Math.acos(Math.min(1, up.y)));
}

/** How far an arm, shoulder to grip, hangs off plumb, in degrees. */
function armOffPlumb(body: Body, frame: Frame, side: Side = "R"): number {
  const arm = anchorPoint(body, frame, `grip_${side}`).sub(frame.pos[body.index[`shoulder_${side}`]]).normalize();
  return deg(Math.acos(Math.min(1, -arm.y)));
}

const FREE_SOLE = ["heel_R", "ballIn_R", "ballOut_R", "toe_R"];
const freeFootHeight = (body: Body, frame: Frame) => Math.min(...FREE_SOLE.map((a) => anchorPoint(body, frame, a).y));

const stanceSole: RequiredContact[] = (["heel", "ballIn", "ballOut", "toe"] as const).map((part) => ({
  label: `Stance ${part}`,
  anchor: `${part}_L`,
  // Held to the deck's height rather than its part: the step's collider tops out 1 cm under the deck it draws.
  surfaceY: STEP_Y,
}));

const cues = {
  drop: "While keeping your torso upright and your stance leg straight, lower your free foot toward the ground by letting your hip bone (on the side of your free foot) tilt down in a controlled manner.",
  hike: "Strive to finish with your free leg’s hip bone higher up than your stance leg’s hip bone.",
  straight: "Continue keeping your torso upright and your legs straight as you exclusively move at your hip.",
  arm: "When using a dumbbell, kettlebell, or weight plate, you will hold it with your arm straight by your side throughout the exercise.",
};

const checks: FormCheck[] = [
  {
    id: "full-drop",
    label: "Hip bone drops fully",
    cue: "Descend until you feel that your hip bones are fully tilted",
    evaluate: ({ body, frames, top }) => {
      const drop = pelvisDrop(body, frames[top]);
      return { pass: drop >= 7, measured: `right hip bone ${drop.toFixed(1)}° below the left at the bottom` };
    },
  },
  {
    id: "hike-past-level",
    label: "Hikes past level",
    cue: cues.hike,
    evaluate: ({ body, frames, bottom }) => {
      const hike = -pelvisDrop(body, frames[bottom]);
      return { pass: hike >= 4, measured: `right hip bone ${hike.toFixed(1)}° above the left at the top` };
    },
  },
  {
    id: "torso-upright",
    label: "Torso stays upright",
    cue: cues.straight,
    evaluate: (context) => everyFrame(context, (frame) => trunkTilt(context.body, frame), 5, "° of trunk lean"),
  },
  {
    id: "legs-straight",
    label: "Legs stay straight",
    cue: cues.straight,
    evaluate: (context) => everyFrame(context, (_, a) => Math.max(deg(a["knee_L.flex"]), deg(a["knee_R.flex"])), 8, "° of knee bend"),
  },
  {
    id: "free-foot-clear",
    label: "Free foot stays off the ground",
    cue: "The purpose of keeping your foot in this position is to make sure that your toes do not contact the ground during the exercise and restrict your range of motion.",
    evaluate: (context) => everyFrame(context, (frame) => -freeFootHeight(context.body, frame) * 100, -1, " cm (negative: the free sole this far up)"),
  },
  {
    id: "stance-on-step",
    label: "Stance sole stays on the step",
    cue: "Stand directly to the side of the step, and place your foot (that is opposite to the weight) fully onto the step while leaving your other foot on the ground.",
    evaluate: (context) =>
      everyFrame(context, (frame) => Math.max(...stanceSole.map((r) => Math.abs(anchorPoint(context.body, frame, r.anchor).y - STEP_Y))) * 1000, 12, " mm off the step"),
  },
  {
    id: "arm-straight",
    label: "Arm straight by the side",
    cue: cues.arm,
    evaluate: (context) =>
      everyFrame(context, (frame, a) => Math.max(deg(a["elbow_R.flex"]), armOffPlumb(context.body, frame)), 10, "° (elbow bend or arm off plumb)"),
  },
  checkControlledLowering("There is no need to perform this step with an extremely slow tempo, but you should be using your hip muscles to control the descent actively, rather than just letting your hip bone abruptly drop.", "toEnd"),
];

export const spec = composeExercise({
  id: "weighted-hip-hike",
  catalogId: "34b5c6f170d8800b97a0fb798f6b4148",
  name: "Weighted Hip Hike",
  defaultLoadKg: 8,
  loadUnit: "total",
  laterality: "unilateral",
  machines: step,
  setup(body) {
    const handle = propHandles("prop-dumbbell").grip;
    const props = [dumbbellProp("db")];
    const grasps = [graspProp("R", "db", handle)];
    const tall: PoseHints = {
      ...POSTURE_HINTS.standing,
      "root.x": FOOT_X,
      "root.y": POSTURE_HINTS.standing["root.y"] + STEP_Y,
      "knee.flex": 2,
      "ankle_R.dorsi": 15,
      "shoulder.elev": 6,
      "shoulder.plane": 10,
      "elbow.flex": 6,
      "forearm.pron": 0,
    };
    const dropped: PoseHints = { ...tall, "root.roll": 0, "hip_L.abd": -10, "hip_R.abd": 10, "lumbar.bend": 6, "thoracic.bend": 4 };
    const hiked: PoseHints = { ...tall, "hip_L.abd": 7, "hip_R.abd": -7, "lumbar.bend": -4, "thoracic.bend": -3 };
    return {
      hints: { start: dropped, end: hiked },
      goals: [
        ...plantFootFlat(body, "L", STEP_Y, new Vector3(FOOT_X, STEP_Y, HEEL_Z), 0, 300),
        // "Situate your feet about hip-width apart": the free leg hangs a hip's width from the stance leg.
        within(({ frame }) => frame.pos[body.index.ankle_L].x - frame.pos[body.index.ankle_R].x, 0.19, 0.25, 200),
        within(({ frame }) => frame.pos[body.index.knee_L].x - frame.pos[body.index.knee_R].x, 0.19, 0.25, 200),
        keepApart(body, [["thighShaft_L", "thighShaft_R"]]),
        // The free hand "by your side".
        angleWithin(body, "elbow_L.flex", 4, 14, 40),
        within(({ frame }) => armOffPlumb(body, frame, "L"), 0, 10, 3),
        angleWithin(body, "forearm_L.pron", -15, 15, 40),
        angleWithin(body, "shoulder_L.twist", -12, 12, 60),
        ...(["flex", "dev"] as const).map((axis) => angleWithin(body, `wrist_L.${axis}`, -8, 8, 60)),
        within(({ frame }) => anchorPoint(body, frame, "palm_L").x - frame.pos[body.index.hip_L].x, 0.09, 0.2, 200),
        // The pelvis tilts under an upright chest, so the spine side-bends: shared between its two segments.
        angleWithin(body, "lumbar.bend", -8, 8, 60),
        angleWithin(body, "thoracic.bend", -7, 7, 60),
        angleWithin(body, "knee_L.flex", 0, 5, 60),
        angleWithin(body, "knee_R.flex", 0, 5, 60),
        angleWithin(body, "ankle_R.dorsi", 10, 20, 40),
        ...FREE_SOLE.map((a) => keepAbove(body, a, 0.02, 200)),
        angleWithin(body, "elbow_R.flex", 2, 8, 60),
        within(({ frame }) => armOffPlumb(body, frame), 0, 6, 3),
        angleWithin(body, "forearm_R.pron", -15, 15, 40),
        angleWithin(body, "shoulder_R.twist", -12, 12, 60),
        angleWithin(body, "wrist_R.flex", -8, 8, 60),
        angleWithin(body, "wrist_R.dev", -8, 8, 60),
        // The right dumbbell hangs a hand's width outside the thigh.
        within(({ frame }) => frame.pos[body.index.hip_R].x - anchorPoint(body, frame, "grip_R").x, 0.18, 0.3, 300),
        within(({ frame }) => trunkTilt(body, frame), 0, 3, 6),
        angleWithin(body, "hip_L.rot", -5, 5, 30),
        angleWithin(body, "hip_R.rot", -5, 5, 30),
        angleWithin(body, "hip_R.flex", -3, 5, 30),
        ...holdShouldersSet(body, ["L", "R"], { elev: [-6, 10], prot: [-8, 4] }),
        lockAngle(body, "neck.flex", 0, 8),
        lockAngle(body, "neck.bend", 0, 20),
        lockAngle(body, "neck.twist", 0, 20),
        lockAngle(body, "lumbar.flex", 0, 30),
        lockAngle(body, "thoracic.flex", 0, 30),
        lockAngle(body, "lumbar.twist", 0, 20),
        lockAngle(body, "thoracic.twist", 0, 20),
      ],
      effort: true,
      keyGoals: {
        start: [within(({ frame }) => pelvisDrop(body, frame), 8, 12, 20)],
        end: [within(({ frame }) => pelvisDrop(body, frame), -8, -5, 20)],
      },
      stiffness: { default: 0.3, root: 0.3 },
      tempo: hypertrophyTempo("toEnd"),
      progress: (frame) => anchorPoint(body, frame, "heel_R").y,
      ground: "heel_L",
      props,
      propState: (frame) => props.map((prop) => carryProp(body, frame, prop, grasps)),
      grasps,
      grips: { L: "open", R: "bar" },
      loads: [{ anchor: "grip_R", share: 1, grip: "hang" }],
      support: { kind: "standing", feet: ["L"], contacts: [footContact("L")] },
      required: stanceSole,
      checks,
      cameraHint: { view: "Front", azimuthDeg: -10, elevationDeg: 5 },
    };
  },
});
