import { Vector3 } from "three";
import { anchorPoint, SIDES, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import { footContact, type FormCheck } from "../exercise";
import { deg } from "../math";
import { wallPanelMachine } from "../machines/wall-panel";
import { plantBothFeet, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, kneeOffFootLine, lockAngle, mirrored, restOnPlane, within } from "../solver";
import { solesOnFloor } from "./_dumbbells";

/** The wall's face, 1 cm behind where the heels stood, before stepping out "two foot lengths" (about 52 cm). */
const WALL_Z = -0.48;
const HEEL_Z = WALL_Z + 0.52;
const STANCE_X = 0.17;
const BACK = ["sacrum", "upperBack"] as const;

const wall = wallPanelMachine({ pos: [0, 0, WALL_Z] });

function thighAboveParallel(body: Body, frame: Frame, side: Side): number {
  return frame.pos[body.index[`hip_${side}`]].y - frame.pos[body.index[`knee_${side}`]].y;
}

/** How far a body point sits in front of the wall's face, in metres. */
const offWall = (body: Body, frame: Frame, anchor: string) => anchorPoint(body, frame, anchor).z - WALL_Z;

const checks: FormCheck[] = [
  {
    id: "parallel",
    label: "Thighs reach parallel",
    cue: "Bend at your knees and hips to squat down as you slide your back down the wall in a controlled manner until your thighs are approximately parallel to the ground or somewhat below that point.",
    evaluate: ({ body, frames, bottom }) => {
      const above = Math.max(...SIDES.map((side) => thighAboveParallel(body, frames[bottom], side)));
      return { pass: above <= 0.04, measured: `hip finishes ${(above * 100).toFixed(1)} cm above the knee` };
    },
  },
  {
    id: "back-on-wall",
    label: "Pelvis and upper back stay on the wall",
    cue: "Keep the soles of your feet fully in contact with the ground as you continue keeping your upper back and pelvis in contact with the wall.",
    evaluate: (context) =>
      everyFrame(context, (frame) => Math.max(...BACK.map((anchor) => offWall(context.body, frame, anchor))) * 1000, 10, " mm off the wall"),
  },
  {
    id: "knees-over-feet",
    label: "Knees stay over the feet",
    cue: "Keep your knees aligned with your feet rather than letting either knee cave inward relative to that side’s foot.",
    evaluate: (context) =>
      everyFrame(context, (frame) => Math.max(...SIDES.map((side) => Math.abs(kneeOffFootLine(context.body, frame, side)))) * 100, 4, " cm off the toe line"),
  },
  {
    id: "knees-straight-top",
    label: "Knees straight at the top",
    cue: "After finishing adjusting your foot position, your knees should be straight.",
    evaluate: ({ angles, top }) => {
      const knee = Math.max(...SIDES.map((side) => deg(angles[top][`knee_${side}.flex`])));
      return { pass: knee <= 10, measured: `knees ${knee.toFixed(0)}° bent at the top` };
    },
  },
];

export const spec = composeExercise({
  id: "bodyweight-wall-squat",
  catalogId: "1a25c6f170d88059a472e442705b75fa",
  name: "Bodyweight Wall Squat",
  defaultLoadKg: 0,
  loadUnit: "total",
  machines: wall,
  setup(body, ctx) {
    const face = ctx.machine!.surfaces!.face;
    const origin = new Vector3(...face.origin);
    const normal = new Vector3(...face.normal);
    const arms = { "shoulder.elev": 8, "shoulder.plane": 20, "elbow.flex": 10, "forearm.pron": 0 };
    const tall = { ...POSTURE_HINTS.standing, "root.z": WALL_Z + 0.12, "root.pitch": -8, "hip.flex": -6, "knee.flex": 2, "ankle.dorsi": -6, ...arms };
    return {
      hints: {
        start: tall,
        end: { ...tall, "root.y": 0.5, "root.z": WALL_Z + 0.12, "root.pitch": -2, "hip.flex": 90, "hip.abd": 8, "knee.flex": 95, "ankle.dorsi": 4 },
      },
      goals: [
        ...plantBothFeet(body, STANCE_X, HEEL_Z, 0.18, 0, 140),
        mirrored(body, 60),
        ...BACK.map((anchor) => restOnPlane(body, anchor, origin, normal, 300, 0.006)),
        ...SIDES.flatMap((side) => [
          within(({ frame }) => kneeOffFootLine(body, frame, side), -0.025, 0.025, 300),
          angleWithin(body, `elbow_${side}.flex`, 5, 25, 30),
        ]),
        lockAngle(body, "lumbar.flex", 0, 40),
        lockAngle(body, "thoracic.flex", 0, 40),
        lockAngle(body, "neck.flex", 0, 8),
      ],
      effort: true,
      keyGoals: {
        start: SIDES.map((side) => angleWithin(body, `knee_${side}.flex`, 0, 6, 60)),
        end: SIDES.map((side) => within(({ frame }) => thighAboveParallel(body, frame, side), -0.04, 0.02, 300)),
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => -frame.pos[body.index.hip_L].y,
      ground: "heel_L",
      loads: [],
      support: {
        kind: "planted",
        contacts: [...SIDES.map((side) => footContact(side)), { kind: "rest", anchors: [...BACK], normal: [0, 0, 1] }],
      },
      required: [
        ...solesOnFloor(),
        ...BACK.map((anchor) => ({ label: anchor === "sacrum" ? "Pelvis on the wall" : "Upper back on the wall", anchor, part: "wall-panel.face", allowSlide: true })),
      ],
      checks,
      cameraHint: { view: "Side", azimuthDeg: -70, elevationDeg: 8 },
    };
  },
});
