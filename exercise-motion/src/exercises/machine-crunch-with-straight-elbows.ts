import { Vector3 } from "three";
import { anchorPoint, SIDES, type Frame } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { holdGrasp } from "../grasp";
import { handOnLever, leverLoad } from "../levers";
import { deg } from "../math";
import { seatedBackExtensionMachine } from "../machines";
import { checkNeutralNeck, plantBothFeetOnPlate } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, restOnPlane, within } from "../solver";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

const LOAD_KG = 40;
/** The handle arms' start setting: as far back as the arms reach straight with the lower back arched. */
const HANDLE_START = -6;
/** The roller lever parked back out of the way while the machine is set for crunches. */
const ROLLER_PARKED = -25;
const FOOT_BAR = 0;

const base = { mode: "crunch" as const, backDeg: ROLLER_PARKED, backStartDeg: ROLLER_PARKED, handleStartDeg: HANDLE_START, footBar: FOOT_BAR };
const still = seatedBackExtensionMachine({ ...base, handleDeg: 0 });
const pivot = still.pivots!.handle_arm_L;
const bindHandles = { L: still.handles!.handle_L.pos, R: still.handles!.handle_R.pos };
const reach = Math.hypot(bindHandles.L[1] - pivot.origin[1], bindHandles.L[2] - pivot.origin[2]);
/** The machine's cam, 0.30 m of stack per radian, split between the hands at the handles' reach. */
const HAND_SHARE = 0.3 / reach / 2;

const spineCurl = (angles: Record<string, number>) => deg(angles["lumbar.flex"] + angles["thoracic.flex"]);

const cues = {
  hips: "Sit on the seat with the back of your hip bones snugly against the hip pad and your feet on the foot bar.",
  arched: "Arch your lower back to a degree that feels comfortable, and grasp the handles with straight elbows as your palms face in toward each other.",
  curl: "Curl your spine as you pull the bottom of your ribs toward the tops of your hip bones in a controlled manner.",
  rounded:
    "If you finish the movement with your back fairly flat as opposed to rounded, you most likely are primarily bending at your hips rather than curling your spine.",
  straight: "Keep your elbows straight as you avoid actively pushing the handles with your arms.",
  neck: "Keep your neck near a neutral position throughout the exercise.",
  lower: "Reverse the movement in a controlled manner as you uncurl your back by flaring your ribs up and away from your hip bones.",
  feet: "Keep your feet stationary throughout your set.",
};

export const spec = composeExercise({
  id: "machine-crunch-with-straight-elbows",
  catalogId: "2845c6f170d880f78920f5f18b59f2d7",
  name: "Machine Crunch (With Straight Elbows)",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  machines: (body) => {
    const left = handOnLever(body, still.grasp("L", "handle_L"), pivot, bindHandles.L);
    const right = handOnLever(body, still.grasp("R", "handle_R"), pivot, bindHandles.R);
    return seatedBackExtensionMachine({ ...base, drive: (frame) => ({ handleDeg: deg((left(frame) + right(frame)) / 2) }) });
  },
  setup(body, ctx) {
    const machine = ctx.machine!;
    const seat = machine.surfaces!.seat;
    const hipPad = machine.surfaces!.hip_pad;
    const plate = machine.footplates!.foot_bar.surface;
    const grasps = SIDES.map((side) => machine.grasp(side, `handle_${side}`));
    const sacrumOffPad = (frame: Frame) => anchorPoint(body, frame, "sacrum").z - hipPad.origin[2];
    const checks: FormCheck[] = [
      {
        id: "arched",
        label: "Starts with the lower back arched",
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
        id: "straight-elbows",
        label: "The elbows stay straight",
        cue: cues.straight,
        evaluate: (context) => everyFrame(context, (_, a) => Math.max(...SIDES.map((s) => deg(a[`elbow_${s}.flex`]))), 15, "° bent"),
      },
      {
        id: "hips-on-pad",
        label: "The hips stay against the hip pad",
        cue: cues.hips,
        evaluate: (context) => everyFrame(context, (frame) => Math.abs(sacrumOffPad(frame)) * 100, 2, " cm off the pad"),
      },
      checkNeutralNeck(cues.neck, 20),
      checkControlledLowering(cues.lower, "toEnd"),
    ];
    const sitting = {
      "root.y": seat.origin[1] + 0.085,
      "root.z": hipPad.origin[2] + 0.115,
      "root.pitch": -2,
      "hip.flex": 95,
      "hip.abd": 6,
      "knee.flex": 95,
      "neck.flex": 0,
      "shoulder.elev": 70,
      "shoulder.plane": 85,
      "shoulder.twist": 0,
      "elbow.flex": 5,
      "forearm.pron": 0,
    };
    return {
      hints: {
        start: { ...sitting, "lumbar.flex": -8, "thoracic.flex": -4 },
        end: { ...sitting, "lumbar.flex": 26, "thoracic.flex": 21, "shoulder.elev": 65 },
      },
      goals: [
        restOnPlane(body, "pelvisBottom", new Vector3(...seat.origin), new Vector3(...seat.normal), 300, 0.008),
        within(({ frame }) => sacrumOffPad(frame), 0, 0.01, 200),
        ...plantBothFeetOnPlate(body, plate, 0.13, -0.08, 0.15, 120),
        ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { weight: 300, align: 16 })),
        mirrored(body, 60),
        ...SIDES.map((s) => angleWithin(body, `elbow_${s}.flex`, 0, 12, 80)),
        ...SIDES.map((s) => angleWithin(body, `hip_${s}.flex`, 85, 105, 150)),
        ...SIDES.map((s) => angleWithin(body, `wrist_${s}.flex`, -15, 15, 40)),
        ...SIDES.map((s) => angleWithin(body, `clavicle_${s}.prot`, -12, 15, 60)),
        lockAngle(body, "neck.flex", 0, 10),
      ],
      effort: true,
      steady: [(frame) => 3 * anchorPoint(body, frame, "pelvisBottom").z],
      keyGoals: {
        start: [angleWithin(body, "lumbar.flex", -12, -5, 200), angleWithin(body, "thoracic.flex", -8, 0, 200)],
        // A deeper curl swings the straight-armed handles down past the knees, further than these machines travel.
        end: [angleWithin(body, "lumbar.flex", 22, 30, 200), angleWithin(body, "thoracic.flex", 18, 24, 200)],
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => frame.pos[body.index.neck].z - frame.pos[body.index.neck].y,
      ground: "pelvisBottom",
      grasps,
      // The stack holds the handle arms back against the hands pushing them forward and down.
      loads: grasps.map((g) => leverLoad(g, HAND_SHARE, pivot, -1, "press")),
      support: { kind: "seated", passive: ["knee", "ankle"] },
      required: [
        { label: "Seat", anchor: "pelvisBottom", part: "seated-back-extension.seat_pad" },
        ...SIDES.flatMap((side) =>
          (["heel", "ballIn"] as const).map((part) => ({ label: `${side === "L" ? "Left" : "Right"} ${part}`, anchor: `${part}_${side}`, part: "seated-back-extension.footplate" })),
        ),
      ],
      checks,
      tempo: hypertrophyTempo("toEnd"),
      phaseLabels: ["Crunch", "Squeeze", "Uncurl", "Stretch"],
      cameraHint: { view: "Side" },
    };
  },
});
