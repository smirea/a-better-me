import { Vector3 } from "three";
import { anchorPoint, centerOfMass, SIDES, type Body, type Frame } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { holdGrasp } from "../grasp";
import { deg } from "../math";
import { dipPullupStationMachine } from "../machines";
import { POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, within } from "../solver";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

/**
 * Half the grip: about shoulder width, inside the range the instructions give. Wider, the arms hang slanted out
 * and the body's weight pulls them further overhead, which the lats then hold.
 */
const GRIP = 0.18;

const machine = dipPullupStationMachine();
const bar = machine.handles!.pullup;

/** How far the torso leans back off vertical, in degrees; negative leans forward. */
function torsoLeanBack(body: Body, frame: Frame): number {
  const up = new Vector3(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(Math.atan2(-up.z, up.y));
}

/** How far each thigh points off straight down, in degrees, the worse of the two. */
function thighOffVertical(body: Body, frame: Frame): number {
  return Math.max(
    ...SIDES.map((side) => {
      const hip = frame.pos[body.index[`hip_${side}`]];
      const knee = frame.pos[body.index[`knee_${side}`]];
      const d = new Vector3().subVectors(knee, hip).normalize();
      return deg(Math.acos(Math.min(1, -d.y)));
    }),
  );
}

/** Fore and aft distance from the bar to the whole body's centre of mass, in metres. */
const underBar = (body: Body, frame: Frame) => centerOfMass(body, frame).z - bar.pos[2];

const checks: FormCheck[] = [
  {
    id: "dead-hang",
    label: "Thighs down, torso vertical at the start",
    cue: "While hanging, your thighs should be directed straight down toward the ground, and your torso should be in a vertical position.",
    evaluate: ({ body, frames, top }) => {
      const thigh = thighOffVertical(body, frames[top]);
      const torso = Math.abs(torsoLeanBack(body, frames[top]));
      return {
        pass: thigh <= 15 && torso <= 10,
        measured: `thighs ${thigh.toFixed(0)}° off straight down, torso ${torso.toFixed(0)}° off vertical at the start`,
      };
    },
  },
  {
    id: "elbows-straight",
    label: "Elbows stay straight",
    cue: "You will maintain a firm grip on the bar with straightened elbows throughout your set.",
    evaluate: (context) =>
      everyFrame(context, (_, a) => Math.max(deg(a["elbow_L.flex"]), deg(a["elbow_R.flex"])), 15, "° of elbow bend"),
  },
  {
    id: "knees-to-chest",
    label: "Knees march up toward the chest",
    cue: "March up both knees toward your chest through your available range of motion while curling your hips forward and allowing your knees to progressively bend as they lift higher up.",
    evaluate: ({ body, frames, angles, bottom }) => {
      const hip = Math.min(deg(angles[bottom]["hip_L.flex"]), deg(angles[bottom]["hip_R.flex"]));
      const above = Math.min(...SIDES.map((side) => frames[bottom].pos[body.index[`knee_${side}`]].y - frames[bottom].pos[body.index[`hip_${side}`]].y));
      return {
        pass: hip >= 100 && above >= 0,
        measured: `hips flex ${hip.toFixed(0)}°, knees ${(above * 100).toFixed(0)} cm above the hips at the top`,
      };
    },
  },
  {
    id: "hips-curl",
    label: "Hips curl forward",
    cue: "Curling your hips forward will round your lower back and result in your buttocks facing forward at the end of the lifting phase.",
    evaluate: ({ angles, top, bottom }) => {
      const curl = deg(angles[bottom]["lumbar.flex"] - angles[top]["lumbar.flex"]);
      return { pass: curl >= 12, measured: `lower back rounds ${curl.toFixed(0)}° from the hang to the top` };
    },
  },
  {
    id: "knees-bend",
    label: "Knees bend as they rise",
    cue: "March up both knees toward your chest through your available range of motion while curling your hips forward and allowing your knees to progressively bend as they lift higher up.",
    evaluate: ({ angles, top, bottom }) => {
      const more = deg(angles[bottom]["knee_L.flex"] - angles[top]["knee_L.flex"]);
      return { pass: more >= 15, measured: `knees bend ${more.toFixed(0)}° more at the top than in the hang` };
    },
  },
  {
    id: "no-back-swing",
    label: "Legs don't swing back past the start",
    cue: "Actively lower your legs throughout the descent rather than letting gravity rapidly pull you back down, which could result in your legs swinging back behind the starting position as momentum takes over.",
    evaluate: ({ body, frames, top }) => {
      const forward = (frame: Frame) =>
        Math.min(
          ...SIDES.map((side) => {
            const hip = frame.pos[body.index[`hip_${side}`]];
            const knee = frame.pos[body.index[`knee_${side}`]];
            return deg(Math.atan2(knee.z - hip.z, hip.y - knee.y));
          }),
        );
      const start = forward(frames[top]);
      const back = start - Math.min(...frames.map(forward));
      return { pass: back <= 3, measured: `thighs swing ${back.toFixed(1)}° back past where the rep starts` };
    },
  },
  {
    id: "chest-forward",
    label: "Chest faces ahead",
    cue: "Keep your chest facing straight ahead rather than leaning your torso backward.",
    evaluate: (context) => everyFrame(context, (frame) => torsoLeanBack(context.body, frame), 20, "° of backward lean"),
  },
  {
    id: "feet-off-floor",
    label: "Feet stay off the ground",
    cue: "So long as your feet are above the ground, it is up to you how bent your knees initially are when hanging on the bar.",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) => -Math.min(...SIDES.flatMap((side) => ["heel", "toe"].map((p) => anchorPoint(context.body, frame, `${p}_${side}`).y))) * 100,
        -3,
        " cm (negative is clear of the floor)",
      ),
  },
  {
    id: "grip-width",
    label: "Hands near shoulder width or somewhat wider",
    cue: "Firmly grasp it with your palms facing forward (i.e., an overhand grip) and your hands situated near shoulder-width apart or somewhat wider.",
    evaluate: ({ body, frames, top }) => {
      const hands = anchorPoint(body, frames[top], "grip_L").x - anchorPoint(body, frames[top], "grip_R").x;
      const shoulders = frames[top].pos[body.index.shoulder_L].x - frames[top].pos[body.index.shoulder_R].x;
      const ratio = hands / shoulders;
      return { pass: ratio >= 1 && ratio <= 1.6, measured: `hands ${(ratio * 100).toFixed(0)}% of the shoulder joints' width` };
    },
  },
];

export const spec = composeExercise({
  id: "hanging-knee-raise",
  catalogId: "1a45c6f170d880ddb995d193e0cbfeea",
  name: "Hanging Knee Raise",
  defaultLoadKg: 0,
  loadUnit: "total",
  machines: machine,
  setup(body, ctx) {
    const grasps = [machine.grasp("L", "pullup"), machine.grasp("R", "pullup")];
    const hang = {
      ...POSTURE_HINTS.hanging,
      "root.y": 1.16,
      "root.z": bar.pos[2] - 0.02,
      "hip.flex": 4,
      "hip.abd": 3,
      "knee.flex": 30,
      "ankle.dorsi": -20,
      "lumbar.flex": -4,
      "thoracic.flex": 0,
      "neck.flex": 0,
      "clavicle.elev": 26,
      "shoulder.elev": 170,
      "shoulder.plane": 30,
      "elbow.flex": 4,
      "forearm.pron": 80,
    };
    return {
      hints: {
        start: hang,
        end: {
          ...hang,
          "root.y": 1.2,
          "root.z": bar.pos[2] - 0.12,
          "root.pitch": -18,
          "hip.flex": 110,
          "knee.flex": 110,
          "lumbar.flex": 30,
          "shoulder.elev": 150,
        },
      },
      goals: [
        ...SIDES.flatMap((side) => [
          ...holdGrasp(body, grasps[side === "L" ? 0 : 1], ctx.live, { at: side === "L" ? GRIP : -GRIP, style: "overhand", weight: 200, align: 6, wrist: 1 }),
          angleWithin(body, `elbow_${side}.flex`, 0, 10, 60),
          // Knees march straight up toward the chest rather than splaying apart.
          angleWithin(body, `hip_${side}.abd`, -2, 12, 40),
          angleWithin(body, `hip_${side}.rot`, -10, 15, 40),
        ]),
        // Hanging still: the hands can't twist the body about the bar, so its weight stays right under it.
        within(({ frame }) => underBar(body, frame), -0.01, 0.01, 400),
        within(({ frame }) => torsoLeanBack(body, frame), -10, 18, 3),
        mirrored(body, 40),
        lockAngle(body, "thoracic.flex", 0, 10),
        lockAngle(body, "neck.flex", 0, 8),
      ],
      effort: true,
      keyGoals: {
        start: [
          within(({ frame }) => thighOffVertical(body, frame), 0, 10, 3),
          within(({ frame }) => torsoLeanBack(body, frame), -6, 6, 3),
          angleWithin(body, "lumbar.flex", -6, 4, 40),
          // Bent enough to keep the feet clear of the floor under this bar.
          ...SIDES.map((side) => angleWithin(body, `knee_${side}.flex`, 35, 60, 40)),
        ],
        // "Whenever you feel like you cannot bring your knees any closer toward your chest": the knees past the hips,
        // the lower back rounded. Past 110° the thighs fold into the belly's mesh deeper than its surfaces give.
        end: [
          ...SIDES.map((side) => angleWithin(body, `hip_${side}.flex`, 105, 110, 40)),
          angleWithin(body, "lumbar.flex", 20, 40, 40),
          // A knee raise, not a leg raise: the knees fold as they come up.
          ...SIDES.map((side) => angleWithin(body, `knee_${side}.flex`, 90, 130, 40)),
        ],
      },
      tempo: hypertrophyTempo("toEnd"),
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => frame.pos[body.index.knee_L].y,
      ground: "grip_L",
      grasps,
      loads: [],
      support: { kind: "hanging" },
      required: [],
      phaseLabels: ["Raise", "Top", "Lower", "Hang"],
      checks: [...checks, checkControlledLowering("Actively lower your legs throughout the descent rather than letting gravity rapidly pull you back down, which could result in your legs swinging back behind the starting position as momentum takes over.", "toEnd")],
      cameraHint: { view: "Angle", azimuthDeg: -35, elevationDeg: 5 },
    };
  },
});
