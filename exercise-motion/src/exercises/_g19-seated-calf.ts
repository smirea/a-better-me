import { Vector3 } from "three";
import { anchorPoint, SIDES, sideSign, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import { footContact, type FormCheck, type LoadAttachment } from "../exercise";
import { holdGrasp } from "../grasp";
import { padOnLimb, type SkinPoint } from "../machine-contacts";
import { deg, type Vec3 } from "../math";
import { hornPlates, machineSpec, seatedCalfMachine, seatedCalfPlateMachine } from "../machines";
import { sitOnSeat } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, keepApart, lockAngle, mirrored, plantFootOnToeBreak, within } from "../solver";
import { rollOverEdge, trunkTilt } from "./_g19-standing-calf";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

export interface SeatedCalfConfig {
  id: string;
  catalogId: string;
  name: string;
  loadKg: number;
  plates: boolean;
  /** The one foot on the block in a single-leg rep; the other stands flat on the floor beside it. */
  working?: Side;
}

const STANCE_X = 0.1;
const SINGLE_X = 0.06;
const TOE_OUT = 0.08;
/**
 * The free foot's ball, on the floor left of the block (g19: 0.10–0.15 m beyond its edge at x 0.23) and under its
 * knee. It rests on its toes, heel up: flat on the floor, the knee sits so low that the thigh runs 5 cm into the
 * seat's front edge.
 */
const FREE_BALL = new Vector3(0.36, 0, -0.08);
/**
 * The thigh pad sits 4 cm down its rail from the default, so the roller meets the thighs at the stretch near the
 * lever's bottom and the 25° the lever turns covers the whole raise ("Avoid setting the pad to a height that requires
 * you to lift your heels up").
 */
const PAD_OFFSET = -0.04;
/** The top of the thigh's skin over the femur, 6 cm above the knee joint: the drawn thigh is 0.10 m thick there. */
const thighTop = (side: Side): SkinPoint => ({ joint: `hip_${side}`, local: [0, -0.37, 0.1] });

/** How far the shin leans off vertical, in degrees. */
function shinLean(body: Body, frame: Frame, side: Side): number {
  const knee = frame.pos[body.index[`knee_${side}`]];
  const ankle = frame.pos[body.index[`ankle_${side}`]];
  const d = new Vector3().subVectors(knee, ankle).normalize();
  return deg(Math.acos(Math.min(1, d.y)));
}

/** The pelvis's forward tilt, in degrees. */
function pelvisPitch(body: Body, frame: Frame): number {
  const up = new Vector3(0, 1, 0).applyQuaternion(frame.rot[body.index.pelvis]);
  return deg(Math.atan2(up.z, up.y));
}

/** The pelvis's turn about vertical, in degrees. */
function pelvisYaw(body: Body, frame: Frame): number {
  const ahead = new Vector3(0, 0, 1).applyQuaternion(frame.rot[body.index.pelvis]);
  return deg(Math.atan2(ahead.x, ahead.z));
}

const cues = {
  pad: "Adjust the height of the machine's thigh pad to a level that allows you to fit the lowest portions of your thighs just underneath it, while the front halves of your feet are situated on the foot plate.",
  stretch: "Strive to lower your heels as far as you can, and you will likely feel a stretching sensation in your calf/and or ankle at the bottom position.",
  raise: "Push through the balls of your feet to raise your heels into the air through the available range of motion of your ankles. At the top, your heels should be higher than the balls of your feet.",
  lower: "In a controlled manner, allow your heels to descend toward the ground through the available range of motion of your ankles while continuing to keep the front halves of your feet on top of the foot plate.",
  free: "Because this is a single leg variation, you can leave your other foot resting on the ground.",
};

/** A seated calf raise: the thigh pad across the lower thighs rides up as the ankles lift the knees. */
export function seatedCalfRaise(config: SeatedCalfConfig) {
  const factory = config.plates ? seatedCalfPlateMachine : seatedCalfMachine;
  const still = factory({ padOffset: PAD_OFFSET });
  const id = still.id;
  const block = still.footplates!.block.surface;
  const blockTop = block.origin[1];
  const seat = still.surfaces!.seat;
  const pad = still.surfaces!.thigh_pad;
  const pivot = still.pivots!.lever;
  const horn = config.plates ? machineSpec(id).anchors.points!.horn_R : null;
  const r = new Vector3(...pad.origin).sub(new Vector3(...pivot.origin));
  const falls = new Vector3(...pivot.axis).cross(r).y < 0 ? 1 : -1;
  const padBind: Vec3 = [0, pad.origin[1], pad.origin[2]];
  const free = config.working ? (config.working === "L" ? "R" : "L") : null;
  const feet: Side[] = config.working ? [config.working] : [...SIDES];
  const ball = (side: Side) =>
    new Vector3(config.working ? sideSign(side) * SINGLE_X : sideSign(side) * STANCE_X, blockTop, block.origin[2] + 0.01);

  const drives = new WeakMap<Body, (frame: Frame) => number>();
  function driveFor(body: Body) {
    let drive = drives.get(body);
    if (!drive) {
      const each = feet.map((side) => padOnLimb(body, still, "thigh_pad", "raiseDeg", thighTop(side)));
      drive = (frame) => Math.max(...each.map((f) => f(frame)));
      drives.set(body, drive);
    }
    return drive;
  }

  const checks: FormCheck[] = [
    {
      id: "pad-on-thighs",
      label: "The pad stays on the lower thighs",
      cue: cues.pad,
      evaluate: (context) =>
        everyFrame(
          context,
          (frame) => {
            const at = still.at({ raiseDeg: driveFor(context.body)(frame) }).surfaces!.thigh_pad.origin[1];
            return Math.min(
              ...feet.map((side) => {
                const p = thighTop(side);
                const skin = new Vector3(...p.local).applyQuaternion(frame.rot[context.body.index[p.joint]]).add(frame.pos[context.body.index[p.joint]]);
                return (at - skin.y) * 1000;
              }),
            );
          },
          20,
          " mm between the thighs and the pad",
        ),
    },
    {
      id: "shins",
      label: "Shins near vertical",
      cue: cues.pad,
      evaluate: (context) => everyFrame(context, (frame) => Math.max(...feet.map((side) => shinLean(context.body, frame, side))), 8, "° of shin lean"),
    },
    {
      id: "stretch",
      label: "Heels drop below the block",
      cue: cues.stretch,
      evaluate: ({ body, frames, angles, top }) => {
        const drop = Math.min(...feet.map((s) => anchorPoint(body, frames[top], `ballIn_${s}`).y - anchorPoint(body, frames[top], `heel_${s}`).y)) * 100;
        const dorsi = Math.min(...feet.map((s) => deg(angles[top][`ankle_${s}.dorsi`])));
        return { pass: drop >= 7 && dorsi >= 25, measured: `heels ${drop.toFixed(1)} cm below the balls, ankles ${dorsi.toFixed(0)}° dorsiflexed` };
      },
    },
    {
      id: "raise",
      label: "Heels above the balls at the top",
      cue: cues.raise,
      evaluate: ({ body, frames, angles, bottom }) => {
        const plantar = -Math.max(...feet.map((s) => deg(angles[bottom][`ankle_${s}.dorsi`])));
        const rise = Math.min(...feet.map((s) => anchorPoint(body, frames[bottom], `heel_${s}`).y - anchorPoint(body, frames[bottom], `ballIn_${s}`).y)) * 100;
        return { pass: plantar >= 32 && rise >= 8, measured: `ankles plantarflex ${plantar.toFixed(0)}°, heels ${rise.toFixed(1)} cm above the balls` };
      },
    },
    {
      id: "feet-on-block",
      label: "Front halves of the feet stay on the block",
      cue: cues.lower,
      evaluate: (context) =>
        everyFrame(
          context,
          (frame) => Math.max(...feet.flatMap((s) => ["forefoot", "toe"].map((a) => Math.abs(anchorPoint(context.body, frame, `${a}_${s}`).y - blockTop)))) * 1000,
          15,
          " mm off the block",
        ),
    },
    {
      id: "upright",
      label: "Trunk upright and still",
      cue: cues.pad,
      evaluate: (context) => everyFrame(context, (frame) => trunkTilt(context.body, frame), 10, "° of trunk tilt"),
    },
    checkControlledLowering(cues.lower, "toEnd"),
  ];

  return composeExercise({
    id: config.id,
    catalogId: config.catalogId,
    name: config.name,
    defaultLoadKg: config.loadKg,
    loadUnit: config.working ? "perSide" : "total",
    laterality: config.working ? "unilateral" : "bilateral",
    machines: (body) => {
      const raise = driveFor(body);
      return factory({ padOffset: PAD_OFFSET, drive: (frame) => ({ raiseDeg: raise(frame) }) });
    },
    setup(body, ctx) {
      const machine = ctx.machine! as ReturnType<typeof seatedCalfMachine>;
      const grasps = SIDES.map((side) => machine.grasp(side, `handle_${side}`));
      const plates = config.plates ? hornPlates(machine, config.loadKg) : null;
      const sit: Record<string, number> = {
        "root.y": seat.origin[1] + 0.1,
        "root.z": -0.58,
        "root.pitch": 0,
        "hip.flex": 88,
        "hip.abd": 4,
        "hip.rot": 4,
        "knee.flex": 88,
        "ankle.dorsi": 28,
        "lumbar.flex": 0,
        "thoracic.flex": 0,
        "neck.flex": 0,
        "shoulder.elev": 25,
        "shoulder.plane": 75,
        "elbow.flex": 90,
        "forearm.pron": 0,
      };
      if (free) Object.assign(sit, { [`hip_${free}.abd`]: 18, [`hip_${free}.flex`]: 85, [`knee_${free}.flex`]: 90, [`ankle_${free}.dorsi`]: -30, [`toes_${free}.ext`]: 30 });
      const top: Record<string, number> = { ...sit, "ankle.dorsi": -36, "toes.ext": 35, "hip.flex": 104, "knee.flex": 104 };
      if (free) Object.assign(top, { [`hip_${free}.flex`]: 85, [`knee_${free}.flex`]: 90, [`ankle_${free}.dorsi`]: -30, [`toes_${free}.ext`]: 30 });
      const lever = horn
        ? { pivot: pivot.origin, axis: pivot.axis, horn: { at: horn.pos as Vec3, handle: padBind } }
        : { pivot: pivot.origin, axis: pivot.axis.map((v) => falls * v) as Vec3 };
      const loads: LoadAttachment[] = feet.map((side) => ({ anchor: `thighFrontLow_${side}`, share: 1 / feet.length, grip: "rest", lever }));
      return {
        hints: { start: sit, end: top },
        goals: [
          ...sitOnSeat(body, seat.origin[1], -0.6, 0.01, 300),
          ...feet.flatMap((side) => [
            ...rollOverEdge(body, side, ball(side), TOE_OUT, 200),
            angleWithin(body, `ankle_${side}.inv`, -3, 3, 40),
            within(({ frame }) => shinLean(body, frame, side), 0, 6, 60),
          ]),
          ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { weight: 300 })),
          ...(free
            ? [
                ...plantFootOnToeBreak(body, free, 0, FREE_BALL, 0.15, { weight: 200 }),
                angleWithin(body, `ankle_${free}.dorsi`, -35, -20, 60),
                keepApart(body, [[`thighShaft_${free}`, `thighShaft_${config.working!}`], [`shank_${free}`, `shank_${config.working!}`]]),
                ...["lumbar.bend", "thoracic.bend", "lumbar.twist", "thoracic.twist"].map((key) => angleWithin(body, key, -3, 3, 60)),
              ]
            : [mirrored(body, 40)]),
          within(({ frame }) => trunkTilt(body, frame), 0, 6, 60),
          lockAngle(body, "lumbar.flex", 0, 30),
          lockAngle(body, "thoracic.flex", 0, 30),
          angleWithin(body, "neck.flex", -5, 5, 60),
          angleWithin(body, "neck.twist", -5, 5, 60),
          angleWithin(body, "neck.bend", -5, 5, 60),
        ],
        effort: true,
        steady: [(frame: Frame) => trunkTilt(body, frame), (frame: Frame) => pelvisPitch(body, frame), (frame: Frame) => pelvisYaw(body, frame)],
        keyGoals: {
          start: feet.flatMap((side) => [
            angleWithin(body, `ankle_${side}.dorsi`, 28, 32, 80),
            within(({ frame }) => anchorPoint(body, frame, `ballIn_${side}`).y - anchorPoint(body, frame, `heel_${side}`).y, 0.075, 0.1, 400),
          ]),
          end: feet.map((side) => angleWithin(body, `ankle_${side}.dorsi`, -38, -36.5, 80)),
        },
        stiffness: { default: 0.3, root: 0.3 },
        tempo: hypertrophyTempo("toEnd"),
        progress: (frame) => frame.pos[body.index[`knee_${feet[0]}`]].y,
        ground: "pelvisBottom",
        props: plates?.props ?? [],
        propState: plates?.states ?? (() => []),
        grasps,
        loads,
        // The solver sees the roller and its grips where they sit at bind; the drive lifts them with the thighs.
        contacts: <Record<string, Record<string, number>>>{
          [`${id}.thigh_pad`]: { thigh_L: 0.2, thigh_R: 0.2, thighShaft_L: 0.2, thighShaft_R: 0.2 },
          [`${id}.grip_`]: { hand_L: 0.2, hand_R: 0.2, forearm_L: 0.2, forearm_R: 0.2 },
        },
        support: {
          kind: "seated",
          contacts: [
            ...feet.map((side) => ({ kind: "rest" as const, anchors: ["ballIn", "ballOut", "forefoot", "toe"].map((p) => `${p}_${side}`) })),
            ...(free ? [footContact(free, { points: ["ballIn", "ballOut", "toe"] })] : []),
          ],
        },
        required: [
          { label: "Seat", anchor: "pelvisBottom", part: `${id}.seat_pad` },
          ...feet.flatMap((side) =>
            (["forefoot", "toe"] as const).map((part) => ({ label: `${side === "L" ? "Left" : "Right"} ${part}`, anchor: `${part}_${side}`, part: `${id}.block` })),
          ),
          ...(free
            ? (["forefoot", "toe"] as const).map((part) => ({ label: `Free ${part}`, anchor: `${part}_${free}`, surfaceY: 0 }))
            : []),
        ],
        checks: [
          ...checks,
          ...(free
            ? [
                {
                  id: "free-foot",
                  label: "The other foot rests on the floor",
                  cue: cues.free,
                  evaluate: (context) =>
                    everyFrame(context, (frame) => Math.max(...["forefoot", "toe"].map((a) => Math.abs(anchorPoint(context.body, frame, `${a}_${free}`).y))) * 1000, 15, " mm off the floor"),
                } satisfies FormCheck,
              ]
            : []),
        ],
        phaseLabels: ["Raise", "Top", "Lower", "Stretch"],
        // In profile the lever's arm and the stack hide the ankles (g19's alternative: front three-quarter).
        cameraHint: { view: "Angle", azimuthDeg: -40, elevationDeg: 12 },
      };
    },
  });
}
