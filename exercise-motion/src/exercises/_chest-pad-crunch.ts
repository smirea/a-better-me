import { Vector3 } from "three";
import { anchorPoint, SIDES, type Body, type Frame } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { holdGrasp } from "../grasp";
import { handOnLever, leverLoad } from "../levers";
import { deg, type Vec3 } from "../math";
import { abCrunchChestPadMachine, hornPlates, machineSpec, plateLoadedAbCrunchChestPadMachine } from "../machines";
import { checkFeetPlanted, checkNeutralNeck, plantBothFeet } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, restOnPlane, within } from "../solver";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";
import { spineCurl } from "./_g01-curl-common";

const SEAT = 0;
/** Stack lift per radian the arm turns forward (`ab-crunch-variants.ts`). */
const CRUNCH_LIFT = 0.35;
/**
 * How much of the load's turning moment the chest puts into the pad; the hands hold the rest. The catalog has the arms
 * only keeping the pad against the chest, so nearly all of it goes through the chest.
 */
const ON_PAD = 0.85;

const machineFor = { pin: abCrunchChestPadMachine, plate: plateLoadedAbCrunchChestPadMachine };
const still = abCrunchChestPadMachine({ seatOffset: SEAT });
const pivot = still.pivots!.arm;
const bindHandles = { L: still.handles!.handle_L.pos, R: still.handles!.handle_R.pos };
const pad = still.surfaces!.chest_pad;
const reach = (p: readonly number[]) => Math.hypot(p[1] - pivot.origin[1], p[2] - pivot.origin[2]);

const axis = new Vector3(1, 0, 0);
const axle = new Vector3(...pivot.origin);
/** Half the chest pad's height, less a margin, in metres: where on it the chest may rest. */
const PAD_HALF_UP = 0.05;

/** Where the front of the chest sits against the pad, turned as far as the arm has: off its face and up it, in metres. */
function chestOnPad(body: Body, frame: Frame, turn: number) {
  const at = anchorPoint(body, frame, "chestFront").sub(new Vector3(...pad.origin).sub(axle).applyAxisAngle(axis, turn).add(axle));
  return {
    off: -at.dot(new Vector3(...pad.normal).applyAxisAngle(axis, turn)),
    up: at.dot(new Vector3(...pad.up).applyAxisAngle(axis, turn)),
  };
}

/** The start, finish and hips checks every seated machine crunch makes. */
export function crunchChecks(cues: { arched: string; curl: string; rounded: string }, archedLabel = "Starts with the lower back arched"): FormCheck[] {
  return [
    {
      id: "arched",
      label: archedLabel,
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
  ];
}

export function armsRideCheck(cue: string): FormCheck {
  return {
    id: "arms-still",
    label: "The arms ride with the torso",
    cue,
    evaluate: ({ angles }) => {
      const span = (key: string) => {
        const v = angles.map((a) => deg(a[key]));
        return Math.max(...v) - Math.min(...v);
      };
      const worst = Math.max(...SIDES.flatMap((s) => [span(`elbow_${s}.flex`), span(`shoulder_${s}.elev`)]));
      return { pass: worst <= 15, measured: `shoulders and elbows move ${worst.toFixed(0)}° at most` };
    },
  };
}

const cues = {
  arched: "Sit on the seat with the back of your hip bones snugly against the hip pad as your lower back is comfortably arched.",
  curl: "Curl your spine as you pull the bottom of your ribs toward the tops of your hip bones in a controlled manner.",
  rounded:
    "If you finish the movement with your back fairly flat as opposed to rounded, you most likely are primarily bending at your hips rather than curling your spine.",
  arms: "Avoid pulling down with your arms. Your arms should only move indirectly because they are attached to your torso, which is what you are directly moving.",
  pad: "Position your arms in a manner that will allow you to keep the chest pad securely against your chest during the exercise.",
  neck: "In the starting position, your neck should be near a neutral position, like when you are normally standing upright and looking straight ahead. Maintain this neck position during the exercise.",
  lower: "Reverse the movement in a controlled manner as you uncurl your back by flaring your ribs up and away from your hip bones.",
  feet: "Keep your feet planted in a stationary position throughout your set.",
};

/**
 * A seated crunch on the chest-pad crunch machine: the chest pushes a padded roller on the `ab-crunch-machine` frame's
 * arm while the hands steady it by the grips under the pad. `pin` loads the stack, `plate` the arm's two horns.
 */
export const chestPadCrunch = (opts: { id: string; catalogId: string; name: string; loadKg: number; loading: "pin" | "plate" }) =>
  composeExercise({
    id: opts.id,
    catalogId: opts.catalogId,
    name: opts.name,
    defaultLoadKg: opts.loadKg,
    loadUnit: "total",
    machines: (body) => {
      const left = handOnLever(body, still.grasp("L", "handle_L"), pivot, bindHandles.L);
      const right = handOnLever(body, still.grasp("R", "handle_R"), pivot, bindHandles.R);
      return machineFor[opts.loading]({ seatOffset: SEAT, drive: (frame) => ({ crunchDeg: deg((left(frame) + right(frame)) / 2) }) });
    },
    setup(body, ctx) {
      const machine = ctx.machine!;
      const plates = opts.loading === "plate" ? hornPlates(machine as ReturnType<typeof plateLoadedAbCrunchChestPadMachine>, opts.loadKg / 2) : null;
      const hornPoint = machineSpec("plate-loaded-ab-crunch-chest-pad").anchors.points!.horn_L;
      const horn = still.pointAt(hornPoint.pos as Vec3, hornPoint.node);
      const liftPerRad = plates ? Math.abs(horn[2] - pivot.origin[2]) : CRUNCH_LIFT;
      const seat = machine.surfaces!.seat;
      const back = machine.surfaces!.back;
      const grasps = SIDES.map((side) => machine.grasp(side, `handle_${side}`));
      const turn = handOnLever(body, grasps[0], pivot, bindHandles.L);
      const checks: FormCheck[] = [
        ...crunchChecks(cues),
        armsRideCheck(cues.arms),
        {
          id: "chest-on-pad",
          label: "The chest stays against the pad",
          cue: cues.pad,
          evaluate: (context) =>
            everyFrame(
              context,
              (frame) => {
                const { off, up } = chestOnPad(body, frame, turn(frame));
                return Math.max(Math.abs(off), Math.abs(up) - PAD_HALF_UP) * 100;
              },
              2,
              " cm off the pad",
            ),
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
        "shoulder.elev": 40,
        "shoulder.plane": 75,
        "shoulder.twist": 0,
        "elbow.flex": 120,
        "forearm.pron": 0,
      };
      return {
        hints: {
          start: { ...sitting, "lumbar.flex": -8, "thoracic.flex": -4 },
          end: { ...sitting, "lumbar.flex": 28, "thoracic.flex": 22, "root.pitch": 0 },
        },
        goals: [
          ...plantBothFeet(body, 0.16, seat.origin[2] + 0.34, 0.1, 0, 80),
          restOnPlane(body, "pelvisBottom", new Vector3(...seat.origin), new Vector3(...seat.normal), 300, 0.008),
          ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { weight: 300, align: 16 })),
          within(({ frame }) => chestOnPad(body, frame, turn(frame)).off, -0.005, 0.01, 300),
          within(({ frame }) => chestOnPad(body, frame, turn(frame)).up, -PAD_HALF_UP, PAD_HALF_UP, 200),
          mirrored(body, 60),
          ...SIDES.map((s) => angleWithin(body, `hip_${s}.flex`, 82, 96, 150)),
          ...SIDES.map((s) => angleWithin(body, `wrist_${s}.flex`, -15, 15, 40)),
          ...SIDES.map((s) => angleWithin(body, `clavicle_${s}.elev`, -6, 10, 40)),
          // Elbows out to the sides round the pad: the other basin, arms tucked under it, crosses the forearms.
          ...SIDES.map((s) => angleWithin(body, `shoulder_${s}.elev`, 72, 95, 80)),
          ...SIDES.map((s) => angleWithin(body, `clavicle_${s}.prot`, -12, 15, 60)),
          lockAngle(body, "neck.flex", 0, 10),
        ],
        effort: true,
        steady: [(frame) => 3 * anchorPoint(body, frame, "pelvisBottom").z],
        keyGoals: {
          start: [angleWithin(body, "lumbar.flex", -12, -5, 200), angleWithin(body, "thoracic.flex", -8, 0, 200)],
          // The arm stops at 50° on its axle, which sits level with the middle of the back: a deeper curl would roll the
          // pelvis back off the seat to keep the chest on the pad.
          end: [angleWithin(body, "lumbar.flex", 24, 32, 200), angleWithin(body, "thoracic.flex", 18, 26, 200)],
        },
        stiffness: { default: 0.3, root: 0.3 },
        progress: (frame) => frame.pos[body.index.neck].z - frame.pos[body.index.neck].y,
        ground: "pelvisBottom",
        grasps,
        // The stack resists the arm's forward turn through its 0.35 m cam; the plates through their horns, which sit
      // behind the axle and rise as the arm turns forward, with the horn's level distance behind the axle as the arm.
      loads: [
        ...grasps.map((g) => leverLoad(g, ((1 - ON_PAD) * liftPerRad) / reach(bindHandles.L) / 2, pivot, -1, "hang")),
        { anchor: "chestFront", share: (ON_PAD * liftPerRad) / reach(pad.origin), grip: "rest" as const, lever: { pivot: pivot.origin, axis: [-1, 0, 0] as Vec3 } },
      ],
      ...(plates ? { props: plates.props, propState: plates.states } : {}),
        support: { kind: "seated", passive: ["knee", "ankle"] },
        required: [
          { label: "Seat", anchor: "pelvisBottom", part: `${machine.id}.seat_pad` },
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
