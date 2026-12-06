import { Vector3 } from "three";
import { anchorPoint, SIDES, type Body, type Frame } from "../body";
import { everyFrame } from "../checks";
import { footContact, type FormCheck } from "../exercise";
import { deg } from "../math";
import { wallPanelMachine } from "../machines";
import { plantBothFeet, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, kneeOffFootLine, lockAngle, mirrored, restOnPlane, within } from "../solver";

const machine = wallPanelMachine();
const wall = machine.surfaces!.face;
const wallAt = new Vector3(...wall.origin);
const out = new Vector3(...wall.normal);
/** "About two foot lengths in front of the wall", near shoulder width. */
const HEEL_Z = 0.5;
const STANCE_X = 0.16;

/** How far an anchor sits off the wall's face, in centimetres. */
const offWall = (body: Body, frame: Frame, anchor: string) => anchorPoint(body, frame, anchor).sub(wallAt).dot(out) * 100;

/** The thigh's slope off level, in degrees: positive with the knee above the hip. */
function thighSlope(body: Body, frame: Frame) {
  return Math.max(
    ...SIDES.map((side) => {
      const hip = frame.pos[body.index[`hip_${side}`]];
      const knee = frame.pos[body.index[`knee_${side}`]];
      return deg(Math.atan2(knee.y - hip.y, Math.hypot(knee.x - hip.x, knee.z - hip.z)));
    }),
  );
}

const checks: FormCheck[] = [
  {
    id: "thighs-parallel",
    label: "Thighs about parallel to the floor",
    cue: "Bend at your knees and hips to squat down as you slide your back down the wall in a controlled manner until your thighs are approximately parallel to the ground.",
    evaluate: (context) => everyFrame(context, (frame) => Math.abs(thighSlope(context.body, frame)), 10, "° off level"),
  },
  {
    id: "back-on-wall",
    label: "Back and pelvis on the wall",
    cue: "Keep the soles of your feet fully in contact with the ground as you continue keeping your back and pelvis in contact with the wall.",
    evaluate: (context) =>
      everyFrame(context, (frame) => Math.max(offWall(context.body, frame, "sacrum"), offWall(context.body, frame, "upperBack")), 1.5, " cm off the wall"),
  },
  {
    id: "knees-over-feet",
    label: "Knees in line with the feet",
    cue: "Keep your knees aligned with your feet rather than letting either knee cave inward relative to that side's foot.",
    evaluate: (context) =>
      everyFrame(context, (frame) => Math.max(...SIDES.map((s) => Math.abs(kneeOffFootLine(context.body, frame, s)))) * 100, 4, " cm off the foot line"),
  },
  {
    id: "hands-off-legs",
    label: "Hands off the legs",
    cue: "So long as you do not place them on your legs, you can position your hands wherever you prefer, such as resting by your sides or crossed on your shoulders.",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) =>
          -Math.min(
            ...SIDES.map((s) => anchorPoint(context.body, frame, `palm_${s}`).distanceTo(anchorPoint(context.body, frame, `thighOuter_${s}`))),
          ) * 100,
        -5,
        " cm (negative: the hands this far from the thighs)",
      ),
  },
];

export const spec = composeExercise({
  id: "bodyweight-wall-sit",
  catalogId: "1a25c6f170d880e988f9f3837d4eb70b",
  name: "Bodyweight Wall Sit",
  defaultLoadKg: 0,
  loadUnit: "total",
  machines: machine,
  setup(body) {
    const sit = {
      ...POSTURE_HINTS.standing,
      "root.y": 0.5,
      "root.z": 0.13,
      "root.pitch": 0,
      "hip.flex": 88,
      "hip.abd": 8,
      "knee.flex": 92,
      "ankle.dorsi": 6,
      "lumbar.flex": 0,
      "thoracic.flex": 0,
      "shoulder.elev": 12,
      "shoulder.plane": 0,
      "elbow.flex": 10,
    };
    return {
      hints: { start: sit, end: sit },
      isometric: true,
      goals: [
        ...plantBothFeet(body, STANCE_X, HEEL_Z, 0.25, 0, 200),
        // The pelvis presses into the wall and the upper back rests on it: "transmitting pressure to the wall through
        // your pelvis".
        restOnPlane(body, "sacrum", wallAt, out, 300, 0.008),
        restOnPlane(body, "upperBack", wallAt, out, 150, 0.004),
        ...SIDES.flatMap((side) => [
          within(({ frame }) => kneeOffFootLine(body, frame, side), -0.02, 0.02, 200),
          // Hands resting by the sides, hanging beside the hips clear of the thighs.
          angleWithin(body, `shoulder_${side}.elev`, 5, 20, 40),
          angleWithin(body, `elbow_${side}.flex`, 5, 25, 40),
          within(({ frame }) => -offWall(body, frame, `palm_${side}`), -12, -2, 2),
        ]),
        within(({ frame }) => thighSlope(body, frame), -4, 4, 6),
        lockAngle(body, "lumbar.flex", 0, 30),
        lockAngle(body, "thoracic.flex", 0, 30),
        lockAngle(body, "neck.flex", 0, 20),
        mirrored(body, 60),
      ],
      keyGoals: { start: [], end: [] },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => frame.pos[body.index.pelvis].y,
      ground: "heel_L",
      loads: [],
      support: {
        kind: "planted",
        contacts: [...SIDES.map((side) => footContact(side)), { kind: "rest", anchors: ["sacrum", "upperBack"], normal: [0, 0, 1] }],
      },
      required: SIDES.flatMap((side) =>
        (["heel", "ballIn", "ballOut", "toe"] as const).map((part) => ({
          label: `${side === "L" ? "Left" : "Right"} ${part}`,
          anchor: `${part}_${side}`,
          surfaceY: 0,
        })),
      ),
      phaseLabels: ["Hold", "Hold", "Hold", "Hold"],
      checks,
      cameraHint: { view: "Side", azimuthDeg: -110, elevationDeg: 10 },
    };
  },
});
