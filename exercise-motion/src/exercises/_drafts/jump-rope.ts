import { anchorPoint, SIDES, type Body, type Frame, type Side } from "../../body";
import { footContact, TOES_ONLY, type FormCheck, type Touch } from "../../exercise";
import { deg } from "../../math";
import { checkNeutralNeck, plantBothToes, POSTURE_HINTS } from "../../postures";
import { composeExercise } from "../../scene";
import { angleWithin, lockAngle, mirrored, within } from "../../solver";

/**
 * No catalog instructions or images: the g22 dossier's two-footed hop, 2 to 2.5 a second, 3 to 5 cm off the floor,
 * ankle-driven with the knees bent 10 to 25°. The rope itself isn't drawn: a spinning loop needs a swept prop.
 */
const FOOT_X = 0.12;
const BALL_Z = 0.14;
/** On the floor, landing to take-off, and in the air: 0.2 s of flight is a 5 cm hop, about 2.2 hops a second. */
const ABSORB = 0.12;
const PUSH = 0.13;
const FLIGHT = 0.2;

const Name = (side: Side) => (side === "L" ? "Left" : "Right");

const lowestToe = (body: Body, frame: Frame) => Math.min(...SIDES.map((side) => anchorPoint(body, frame, `toe_${side}`).y));
const lowestHeel = (body: Body, frame: Frame) => Math.min(...SIDES.map((side) => anchorPoint(body, frame, `heel_${side}`).y));

const checks: FormCheck[] = [
  {
    id: "leaves-floor",
    label: "Hops 3 to 5 cm",
    cue: "Two-footed hops a few centimetres off the floor (no catalog instructions; the g22 dossier).",
    evaluate: ({ body, frames }) => {
      const high = Math.max(...frames.map((frame) => lowestToe(body, frame)));
      return { pass: high >= 0.03 && high <= 0.07, measured: `toes ${(high * 100).toFixed(1)} cm off the floor at the top` };
    },
  },
  {
    id: "on-the-balls",
    label: "Lands on the balls of the feet",
    cue: "The heels stay off the floor; the ankles do the work (no catalog instructions; the g22 dossier).",
    evaluate: ({ body, frames }) => {
      const low = Math.min(...frames.map((frame) => lowestHeel(body, frame)));
      return { pass: low >= 0.005, measured: `heels at least ${(low * 100).toFixed(1)} cm off the floor` };
    },
  },
  {
    id: "soft-knees",
    label: "Knees stay soft",
    cue: "Knees bent 10 to 25° (no catalog instructions; the g22 dossier).",
    evaluate: ({ angles }) => {
      const most = Math.max(...angles.map((a) => Math.max(...SIDES.map((side) => deg(a[`knee_${side}.flex`])))));
      return { pass: most >= 10 && most <= 28, measured: `knees bend to ${most.toFixed(0)}°` };
    },
  },
  checkNeutralNeck("Head level, eyes ahead (no catalog instructions; standard jump-rope form)."),
];

export const spec = composeExercise({
  id: "jump-rope",
  catalogId: "2ff5c6f170d880a6a051db7051c1058b",
  name: "Jump Rope",
  defaultLoadKg: 0,
  loadUnit: "total",
  setup(body) {
    const arms = {
      "shoulder.elev": 20,
      "shoulder.plane": 40,
      "shoulder.twist": 0,
      "elbow.flex": 75,
      "forearm.pron": 30,
      "wrist.flex": 0,
      "lumbar.flex": 0,
      "thoracic.flex": 0,
      "neck.flex": 0,
    };
    const tall = {
      ...POSTURE_HINTS.standing,
      ...arms,
      "root.y": 0.99,
      "root.z": 0.02,
      "hip.flex": 4,
      "hip.abd": 5,
      "knee.flex": 8,
      "ankle.dorsi": -28,
      "toes.ext": 30,
    };
    const absorbed = {
      ...tall,
      "root.y": 0.93,
      "root.pitch": 6,
      "hip.flex": 14,
      "knee.flex": 22,
      "ankle.dorsi": -12,
      "toes.ext": 22,
    };
    const touches: Touch[] = [
      {
        name: "balls",
        goals: plantBothToes(body, FOOT_X, BALL_Z, 0, 300),
        contacts: SIDES.map((side) => footContact(side, { points: TOES_ONLY })),
        required: SIDES.map((side) => ({ label: `${Name(side)} toes`, anchor: `toe_${side}`, surfaceY: 0 })),
        lift: 0.04,
      },
    ];
    const heelsUp = within(({ frame }) => lowestHeel(body, frame), 0.01, 0.06, 200);
    return {
      hints: { start: tall, end: absorbed },
      touches,
      waypoints: [
        { hints: tall, touching: ["balls"], goals: [heelsUp], flight: true, duration: FLIGHT, hold: 0, label: "Hop" },
        {
          hints: absorbed,
          touching: ["balls"],
          goals: [heelsUp, ...SIDES.map((side) => angleWithin(body, `knee_${side}.flex`, 15, 25, 60))],
          duration: ABSORB,
          hold: 0,
          ease: "out",
          label: "Land",
        },
        {
          hints: tall,
          touching: ["balls"],
          goals: [heelsUp, ...SIDES.map((side) => angleWithin(body, `knee_${side}.flex`, 6, 12, 60))],
          duration: PUSH,
          hold: 0,
          ease: "in",
          label: "Push off",
        },
      ],
      goals: [
        mirrored(body, 40),
        lockAngle(body, "lumbar.flex", 0, 16),
        lockAngle(body, "thoracic.flex", 0, 14),
        lockAngle(body, "neck.flex", 0, 8),
        // The hands turn the rope from the wrists, held still at the hips: nothing swings the upper arms.
        ...SIDES.flatMap((side) => [
          angleWithin(body, `shoulder_${side}.elev`, 15, 25, 60),
          lockAngle(body, `shoulder_${side}.plane`, 40, 40),
          lockAngle(body, `shoulder_${side}.twist`, 0, 40),
          angleWithin(body, `elbow_${side}.flex`, 65, 85, 60),
          angleWithin(body, `wrist_${side}.flex`, -10, 10, 40),
          angleWithin(body, `ankle_${side}.inv`, -4, 4, 60),
        ]),
      ],
      effort: true,
      keyGoals: { start: [], end: [] },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => frame.pos[body.index.pelvis].y,
      ground: "toe_L",
      grips: "relaxed",
      loads: [],
      support: { kind: "standing" },
      required: [],
      checks,
      cameraHint: { view: "Side", azimuthDeg: 70, elevationDeg: 8, zoom: 1.1 },
    };
  },
});
