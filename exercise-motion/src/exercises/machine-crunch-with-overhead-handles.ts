import { Vector3 } from "three";
import { anchorPoint, SIDES, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { holdGrasp } from "../grasp";
import { handOnLever, leverLoad } from "../levers";
import { deg } from "../math";
import { abCrunchMachine } from "../machines";
import { checkFeetPlanted, checkNeutralNeck, plantBothFeet, restBackOnPad } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, restOnPlane, within } from "../solver";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

const LOAD_KG = 40;
const SEAT = 0;
/** Stack lift per radian the frame turns forward (`lever-arms.ts`). */
const CRUNCH_LIFT = 0.35;
/** The elbow's joint centre sits this far behind the front of the arm that rests on the pad. */
const ARM_HALF = 0.045;

const still = abCrunchMachine({ seatOffset: SEAT });
const pivot = still.pivots!.arm;
const bindHandles = { L: still.handles!.handle_L.pos, R: still.handles!.handle_R.pos };
const pads = { L: still.surfaces!.elbow_pad_L, R: still.surfaces!.elbow_pad_R };
/**
 * How much of the stack's turning moment the elbows put into their pads; the hands hold the rest. The catalog has the
 * arms relaxed and only passing the trunk's push to the machine, and the pads are where it goes.
 */
const ON_PADS = 0.7;
const reach = (p: readonly number[]) => Math.hypot(p[1] - pivot.origin[1], p[2] - pivot.origin[2]);
/** What each hand and each elbow carries of the stack, geared by how far it sits from the axle. */
const HAND_SHARE = ((1 - ON_PADS) * CRUNCH_LIFT) / reach(bindHandles.L) / 2;
const PAD_SHARE = (ON_PADS * CRUNCH_LIFT) / reach(pads.L.origin) / 2;

const axis = new Vector3(1, 0, 0);
const axle = new Vector3(...pivot.origin);
/** Half the elbow pad's width and height, less a margin, in metres: where on it the elbow may rest. */
const PAD_HALF = [0.04, 0.06];

/**
 * Where the elbow sits against its pad, with the pad turned as far as the frame has, in metres: how far the front of
 * the arm is off it, and how far the elbow sits across and up it from its middle.
 */
function elbowOnPad(body: Body, frame: Frame, side: Side, turn: number) {
  const pad = pads[side];
  const at = frame.pos[body.index[`elbow_${side}`]].clone().sub(new Vector3(...pad.origin).sub(axle).applyAxisAngle(axis, turn).add(axle));
  return {
    off: at.dot(new Vector3(...pad.normal).applyAxisAngle(axis, turn)) - ARM_HALF,
    across: at.dot(new Vector3(...pad.left!)),
    up: at.dot(new Vector3(...pad.up).applyAxisAngle(axis, turn)),
  };
}

/** How far the elbow is from resting on its pad, in metres: off its face, or past its edges. */
function elbowOffPad(body: Body, frame: Frame, side: Side, turn: number) {
  const { off, across, up } = elbowOnPad(body, frame, side, turn);
  return Math.max(Math.abs(off), Math.abs(across) - PAD_HALF[0], Math.abs(up) - PAD_HALF[1]);
}

/** How far the spine is curled, lumbar and thoracic together, in degrees: negative is arched. */
const spineCurl = (angles: Record<string, number>) => deg(angles["lumbar.flex"] + angles["thoracic.flex"]);

const beam = new Vector3();
const toKnees = new Vector3();
/** The angle between a line straight out of the middle of the chest and the point between the knees, in degrees. */
function laserOffKnees(body: Body, frame: Frame) {
  beam.set(0, 0, 1).applyQuaternion(frame.rot[body.index.thoracic]);
  const chest = anchorPoint(body, frame, "chestFront");
  toKnees
    .addVectors(anchorPoint(body, frame, "kneeFront_L"), anchorPoint(body, frame, "kneeFront_R"))
    .multiplyScalar(0.5)
    .sub(chest)
    .normalize();
  return deg(Math.acos(Math.max(-1, Math.min(1, beam.dot(toKnees)))));
}

const cues = {
  arched: "Sit on the seat with your back snugly against the back pad as your lower back is comfortably arched.",
  curl: "Curl your spine as you pull the bottom of your ribs toward the tops of your hip bones in a controlled manner.",
  rounded:
    "If you finish the movement with your back fairly flat as opposed to rounded, you most likely are primarily bending at your hips rather than curling your spine.",
  arms: "Avoid pulling down with your arms. Your arms should only move because they are attached to your torso, which is what you are directly moving.",
  laser:
    "You can imagine that a laser beam is shooting out from the middle of your chest, and you are trying to point that closer toward the middle point between your knees.",
  elbows: "Reach up and grasp the handles with your palms facing in toward each other. If your machine has elbow pads, rest your elbows against them as well.",
  neck: "In the starting position, your neck should be near a neutral position, like when you are normally standing upright and looking straight ahead. Maintain this neck position during the exercise.",
  lower: "Reverse the movement in a controlled manner as you uncurl your back by flaring your ribs up and away from your hip bones.",
  feet: "Position your feet in the stable position permitted by your machine, which will vary based on the specific model you are using.",
};

export const spec = composeExercise({
  id: "machine-crunch-with-overhead-handles",
  catalogId: "1a35c6f170d88050a8b7db0d4f1bc8f2",
  name: "Machine Crunch (With Overhead Handles)",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  machines: (body) => {
    const left = handOnLever(body, still.grasp("L", "handle_L"), pivot, bindHandles.L);
    const right = handOnLever(body, still.grasp("R", "handle_R"), pivot, bindHandles.R);
    // The frame turns forward positively about +X; one frame under both hands follows their mean.
    return abCrunchMachine({ seatOffset: SEAT, drive: (frame) => ({ crunchDeg: deg((left(frame) + right(frame)) / 2) }) });
  },
  setup(body, ctx) {
    const machine = ctx.machine!;
    const seat = machine.surfaces!.seat;
    const back = machine.surfaces!.back;
    const grasps = SIDES.map((side) => machine.grasp(side, `handle_${side}`));
    const turn = handOnLever(body, grasps[0], pivot, bindHandles.L);
    const checks: FormCheck[] = [
      {
        id: "arched",
        label: "Starts with the lower back arched against the pad",
        cue: cues.arched,
        evaluate: ({ angles }) => {
          const lumbar = deg(angles[0]["lumbar.flex"]);
          return { pass: lumbar <= -4, measured: `lower back ${(-lumbar).toFixed(0)}° arched at the start` };
        },
      },
      {
        id: "curled",
        label: "Finishes with the whole back rounded",
        cue: cues.curl,
        evaluate: ({ angles, sequence }) => {
          const peak = sequence.phases[0].to;
          const end = spineCurl(angles[peak]);
          const range = end - spineCurl(angles[0]);
          return { pass: end >= 35 && range >= 45, measured: `spine curls ${range.toFixed(0)}° to ${end.toFixed(0)}° rounded` };
        },
      },
      {
        id: "hips-still",
        label: "The spine curls, the hips barely bend",
        cue: cues.rounded,
        evaluate: ({ angles, sequence }) => {
          const peak = sequence.phases[0].to;
          const hips = deg(angles[peak]["hip_L.flex"] - angles[0]["hip_L.flex"]);
          const curl = spineCurl(angles[peak]) - spineCurl(angles[0]);
          return { pass: Math.abs(hips) <= curl / 3, measured: `the hips bend ${hips.toFixed(0)}° while the spine curls ${curl.toFixed(0)}°` };
        },
      },
      {
        id: "arms-still",
        label: "The arms ride with the torso",
        cue: cues.arms,
        evaluate: ({ angles }) => {
          const span = (key: string) => {
            const v = angles.map((a) => deg(a[key]));
            return Math.max(...v) - Math.min(...v);
          };
          const worst = Math.max(...SIDES.flatMap((s) => [span(`elbow_${s}.flex`), span(`shoulder_${s}.elev`)]));
          return { pass: worst <= 15, measured: `shoulders and elbows move ${worst.toFixed(0)}° at most` };
        },
      },
      {
        id: "laser",
        label: "The chest turns toward the knees",
        cue: cues.laser,
        evaluate: ({ frames, sequence }) => {
          const start = laserOffKnees(body, frames[0]);
          const end = laserOffKnees(body, frames[sequence.phases[0].to]);
          return { pass: start - end >= 20, measured: `the chest points ${end.toFixed(0)}° off the knees at the finish, from ${start.toFixed(0)}°` };
        },
      },
      {
        id: "elbows-on-pads",
        label: "Elbows rest against the pads",
        cue: cues.elbows,
        evaluate: (context) =>
          everyFrame(context, (frame) => Math.max(...SIDES.map((s) => elbowOffPad(body, frame, s, turn(frame)))) * 100, 2, " cm off the pad"),
      },
      checkNeutralNeck(cues.neck, 20),
      checkFeetPlanted(cues.feet),
      checkControlledLowering(cues.lower, "toEnd"),
    ];
    const sitting = {
      "root.y": seat.origin[1] + 0.085,
      "root.z": back.origin[2] + 0.13,
      "root.pitch": -2,
      "hip.flex": 88,
      "hip.abd": 8,
      "knee.flex": 80,
      "neck.flex": 0,
      "shoulder.elev": 85,
      "shoulder.plane": 85,
      "shoulder.twist": -70,
      "elbow.flex": 120,
      "forearm.pron": 0,
    };
    return {
      hints: {
        start: { ...sitting, "lumbar.flex": -8, "thoracic.flex": -4 },
        end: { ...sitting, "lumbar.flex": 32, "thoracic.flex": 26, "root.pitch": 6 },
      },
      goals: [
        ...plantBothFeet(body, 0.16, seat.origin[2] + 0.34, 0.1, 0, 80),
        restOnPlane(body, "pelvisBottom", new Vector3(...seat.origin), new Vector3(...seat.normal), 300, 0.008),
        // No thumb convention: with the fist held up beside the head the thumb points back, against the grip's axis.
        ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { weight: 300, align: 16 })),
        ...SIDES.flatMap((s) => [
          within(({ frame }) => elbowOnPad(body, frame, s, turn(frame)).off, -0.01, 0.005, 300),
          within(({ frame }) => elbowOnPad(body, frame, s, turn(frame)).across, -PAD_HALF[0], PAD_HALF[0], 300),
          within(({ frame }) => elbowOnPad(body, frame, s, turn(frame)).up, -PAD_HALF[1], PAD_HALF[1], 300),
        ]),
        mirrored(body, 60),
        ...SIDES.map((s) => angleWithin(body, `wrist_${s}.flex`, -15, 15, 40)),
        ...SIDES.map((s) => angleWithin(body, `clavicle_${s}.elev`, -6, 10, 40)),
        ...SIDES.map((s) => angleWithin(body, `clavicle_${s}.prot`, -12, 15, 60)),
        lockAngle(body, "neck.flex", 0, 10),
      ],
      effort: true,
      // The pelvis sits still on the seat while the spine does the moving.
      steady: [(frame) => 3 * anchorPoint(body, frame, "pelvisBottom").z],
      keyGoals: {
        start: [
          ...restBackOnPad(body, back, { sacrumAlong: null, occiputAlong: null, weight: 200 }),
          angleWithin(body, "lumbar.flex", -12, -5, 200),
          angleWithin(body, "thoracic.flex", -8, 0, 200),
        ],
        end: [angleWithin(body, "lumbar.flex", 30, 42, 200), angleWithin(body, "thoracic.flex", 22, 32, 200)],
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => frame.pos[body.index.neck].z - frame.pos[body.index.neck].y,
      ground: "pelvisBottom",
      grasps,
      // The stack resists the frame's forward turn; with the hands holding it back, it pulls them up and back.
      loads: [
        ...grasps.map((g) => leverLoad(g, HAND_SHARE, pivot, -1, "hang")),
        // The pads push back on the elbows: carried by the forearm at the point of the elbow, next to the joint.
        ...SIDES.map((s) => ({ anchor: `elbowTip_${s}`, share: PAD_SHARE, grip: "rest" as const, lever: { pivot: pivot.origin, axis: [-1, 0, 0] as [number, number, number] } })),
      ],
      support: { kind: "seated", passive: ["knee", "ankle"] },
      required: [
        { label: "Seat", anchor: "pelvisBottom", part: "ab-crunch-machine.seat_pad" },
        ...SIDES.flatMap((side) =>
          (["heel", "ballIn"] as const).map((part) => ({ label: `${side === "L" ? "Left" : "Right"} ${part}`, anchor: `${part}_${side}`, surfaceY: 0 })),
        ),
      ],
      checks,
      tempo: hypertrophyTempo("toEnd"),
      phaseLabels: ["Crunch", "Squeeze", "Uncurl", "Stretch"],
      cameraHint: { view: "Angle", azimuthDeg: -30, elevationDeg: 10 },
    };
  },
});
