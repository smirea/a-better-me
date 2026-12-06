import { Vector3 } from "three";
import { anchorPoint, SIDES, sideSign, type Body, type Frame } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck, LoadAttachment } from "../exercise";
import { holdGrasp } from "../grasp";
import { padOnLimb, restOnPad } from "../machine-contacts";
import { deg, type Vec3 } from "../math";
import { donkeyCalfMachine, donkeyCalfPlateMachine, hornPlates, machineSpec } from "../machines";
import { composeExercise } from "../scene";
import { angleWithin, mirrored, within } from "../solver";
import { rollOverEdge } from "./_g19-standing-calf";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

export interface DonkeyCalfConfig {
  id: string;
  catalogId: string;
  name: string;
  loadKg: number;
  plates: boolean;
}

const STANCE_X = 0.1;
const TOE_OUT = 0.12;
/** The skin over the sacrum the hip pad bears on (catalog: "your lower back should be snugly resting under the back pad"). */
const PAD_ON = "beltBack";

/** How far the trunk leans forward off vertical, in degrees: 90 is level. */
function trunkLean(body: Body, frame: Frame): number {
  const up = new Vector3(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(Math.acos(Math.max(-1, Math.min(1, up.y))));
}

const cues = {
  hinge: "With your knees mildly bent and your torso flexed forward at your hips while facing toward the handles, position the front halves of your feet onto the foot plate.",
  pad: "In this position, your lower back should be snugly resting under the back pad.",
  knees: "Maintain your knees in a position of extension or a slight bend with the front halves of your feet on the foot plate throughout the set.",
  raise: "Raise your heels into the air through the available range of motion of your ankles.",
  stretch: "Strive to lower your heels as far as you can, and you will likely feel a stretching sensation in your calf at the bottom position.",
  lower: "In a controlled manner, allow your heels to descend toward the ground through the available range of motion of your ankles while continuing to keep the front halves of your feet on top of the foot plate.",
};

/** A donkey calf raise: hinged over the forearm pad, the hip pad on the lower back. */
export function donkeyCalfRaise(config: DonkeyCalfConfig) {
  const factory = config.plates ? donkeyCalfPlateMachine : donkeyCalfMachine;
  const still = factory();
  const id = still.id;
  const block = still.footplates!.block.surface;
  const blockTop = block.origin[1];
  const pivot = still.pivots!.lever;
  const hipPad = still.surfaces!.hip_pad;
  const horn = config.plates ? machineSpec(id).anchors.points!.horn_R : null;
  // The arm falls back by turning whichever way carries the pad down; a stack resists with that constant moment.
  const r = new Vector3(...hipPad.origin).sub(new Vector3(...pivot.origin));
  const falls = new Vector3(...pivot.axis).cross(r).y < 0 ? 1 : -1;
  const padBind: Vec3 = [0, hipPad.origin[1], hipPad.origin[2]];

  const checks: FormCheck[] = [
    {
      id: "hinged",
      label: "Trunk hinged forward to about level",
      cue: cues.hinge,
      evaluate: (context) => {
        let lo = Infinity;
        let hi = -Infinity;
        context.frames.forEach((frame) => {
          const lean = trunkLean(context.body, frame);
          lo = Math.min(lo, lean);
          hi = Math.max(hi, lean);
        });
        return { pass: lo >= 75 && hi <= 95, measured: `trunk ${lo.toFixed(0)}–${hi.toFixed(0)}° from vertical` };
      },
    },
    {
      id: "knees",
      label: "Knees straight or slightly bent",
      cue: cues.knees,
      evaluate: (context) => everyFrame(context, (_, a) => Math.max(deg(a["knee_L.flex"]), deg(a["knee_R.flex"])), 12, "° of knee bend"),
    },
    {
      id: "pad-on-back",
      label: "Lower back stays under the pad",
      cue: cues.pad,
      evaluate: (context) =>
        everyFrame(
          context,
          (frame) => {
            const pad = still.at({ raiseDeg: driveFor(context.body)(frame) }).surfaces!.hip_pad;
            return (pad.origin[1] - anchorPoint(context.body, frame, PAD_ON).y) * 1000;
          },
          20,
          " mm between the lower back and the pad",
        ),
    },
    {
      id: "stretch",
      label: "Heels drop below the block",
      cue: cues.stretch,
      evaluate: ({ body, frames, angles, top }) => {
        const drop = Math.min(...SIDES.map((s) => blockTop - anchorPoint(body, frames[top], `heel_${s}`).y)) * 100;
        const dorsi = Math.min(deg(angles[top]["ankle_L.dorsi"]), deg(angles[top]["ankle_R.dorsi"]));
        return { pass: drop >= 5 && dorsi >= 16, measured: `heels ${drop.toFixed(1)} cm below the block, ankles ${dorsi.toFixed(0)}° dorsiflexed` };
      },
    },
    {
      id: "raise",
      label: "Heels rise through the ankles' range",
      cue: cues.raise,
      evaluate: ({ body, frames, angles, top, bottom }) => {
        const plantar = -Math.max(deg(angles[bottom]["ankle_L.dorsi"]), deg(angles[bottom]["ankle_R.dorsi"]));
        const rise = Math.min(...SIDES.map((s) => frames[bottom].pos[body.index[`ankle_${s}`]].y - frames[top].pos[body.index[`ankle_${s}`]].y)) * 100;
        return { pass: plantar >= 32 && rise >= 10, measured: `ankles plantarflex ${plantar.toFixed(0)}° at the top and rise ${rise.toFixed(1)} cm` };
      },
    },
    {
      id: "feet-on-block",
      label: "Front halves of the feet stay on the block",
      cue: cues.lower,
      evaluate: (context) =>
        everyFrame(
          context,
          (frame) => Math.max(...SIDES.flatMap((s) => ["forefoot", "toe"].map((a) => Math.abs(anchorPoint(context.body, frame, `${a}_${s}`).y - blockTop)))) * 1000,
          15,
          " mm off the block",
        ),
    },
    checkControlledLowering(cues.lower, "toEnd"),
  ];

  const drives = new WeakMap<Body, (frame: Frame) => number>();
  function driveFor(body: Body) {
    let drive = drives.get(body);
    if (!drive) {
      drive = padOnLimb(body, still, "hip_pad", "raiseDeg", PAD_ON);
      drives.set(body, drive);
    }
    return drive;
  }

  return composeExercise({
    id: config.id,
    catalogId: config.catalogId,
    name: config.name,
    defaultLoadKg: config.loadKg,
    loadUnit: "total",
    machines: (body) => {
      const raise = driveFor(body);
      return factory({ drive: (frame) => ({ raiseDeg: raise(frame) }) });
    },
    setup(body, ctx) {
      const machine = ctx.machine! as ReturnType<typeof donkeyCalfMachine>;
      const grasps = SIDES.map((side) => machine.grasp(side, `handle_${side}`));
      const plates = config.plates ? hornPlates(machine, config.loadKg) : null;
      const bent: Record<string, number> = {
        "root.y": 1.04,
        "root.z": 0.08,
        "root.pitch": 76,
        "hip.flex": 84,
        "hip.abd": 3,
        "hip.rot": 6,
        "knee.flex": 5,
        "ankle.dorsi": 20,
        "lumbar.flex": 2,
        "thoracic.flex": 2,
        "neck.flex": -10,
        "shoulder.elev": 80,
        "shoulder.plane": 85,
        "elbow.flex": 90,
        "forearm.pron": 0,
      };
      const loads: LoadAttachment[] = [
        {
          anchor: PAD_ON,
          share: 1,
          grip: "rest",
          lever: horn
            ? { pivot: pivot.origin, axis: pivot.axis, horn: { at: horn.pos as Vec3, handle: padBind } }
            : { pivot: pivot.origin, axis: pivot.axis.map((v) => falls * v) as Vec3 },
        },
      ];
      return {
        hints: { start: bent, end: { ...bent, "root.y": 1.16, "ankle.dorsi": -36, "toes.ext": 40 } },
        goals: [
          ...SIDES.flatMap((side) => [
            ...rollOverEdge(body, side, new Vector3(sideSign(side) * STANCE_X, blockTop, block.origin[2] + 0.01), TOE_OUT, 200),
            angleWithin(body, `knee_${side}.flex`, 2, 10, 80),
            angleWithin(body, `ankle_${side}.inv`, -3, 3, 40),
            ...restOnPad(body, machine, "forearm_pad", ctx.live, `forearmProx_${side}`, {
              // The pad runs 0.62–0.84 m forward; the hands on the handles at 0.865 put the forearms' near ends at its
              // back edge, where they stay: the hands hold the far ends.
              along: [-0.075, -0.06],
              lateral: side === "L" ? [0.115, 0.13] : [-0.13, -0.115],
              weight: 400,
            }),
          ]),
          ...restOnPad(body, machine, "hip_pad", ctx.live, PAD_ON, { along: [-0.06, 0.06], lateral: [-0.03, 0.03], weight: 150 }),
          ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { style: "neutral", weight: 300 })),
          mirrored(body, 40),
          // The spine holds its shape; the trunk tips as one piece about the hips and shoulders.
          angleWithin(body, "lumbar.flex", 2, 4, 150),
          angleWithin(body, "thoracic.flex", 3, 5, 150),
          // Face forward and down between the arms; least effort would let the head hang.
          angleWithin(body, "neck.flex", -10, 5, 60),
          angleWithin(body, "neck.twist", -5, 5, 60),
          angleWithin(body, "neck.bend", -5, 5, 60),
          // The shoulder blades stay set (raised as far as the arms' elevation carries them) while the trunk tips about the
          // elbows; free, they would take up the whole tip.
          ...SIDES.flatMap((side) => [angleWithin(body, `clavicle_${side}.prot`, -5, 5, 80), angleWithin(body, `clavicle_${side}.elev`, 4, 14, 80)]),
          // The pad (top 0.80 m) sits 0.25 m below the hips: the upper arms reach it hanging straight down only with the
          // shoulders above the hips, the trunk tipped about 10° up from level at the stretch. The forearms hold the
          // shoulders where they are, so the hips rising 0.1 m tip the trunk to about level at the top.
          within(({ frame }) => trunkLean(body, frame), 76, 92, 200),
          // The hips rise straight up; least effort would let them roll forward over the balls with the ankles and
          // shove the shoulders along the forearms.
          within(({ frame }) => anchorPoint(body, frame, PAD_ON).z, -0.03, 0.03, 300),
        ],
        effort: true,
        // The forearms stay on their pad while the hips rise with the hip pad, so the trunk tips up a little about the
        // elbows rather than keeping its lean exactly.
        keyGoals: {
          start: SIDES.flatMap((side) => [
            angleWithin(body, `ankle_${side}.dorsi`, 18, 22, 80),
            within(({ frame }) => blockTop - anchorPoint(body, frame, `heel_${side}`).y, 0.055, 0.08, 400),
          ]),
          end: SIDES.map((side) => angleWithin(body, `ankle_${side}.dorsi`, -38, -34, 80)),
        },
        stiffness: { default: 0.3, root: 0.3 },
        tempo: hypertrophyTempo("toEnd"),
        progress: (frame) => anchorPoint(body, frame, "heel_L").y,
        ground: "forefoot_L",
        props: plates?.props ?? [],
        propState: plates?.states ?? (() => []),
        grasps,
        loads,
        // The solver sees the hip pad where it rests at the stretch; the drive lifts it with the hips.
        contacts: <Record<string, Record<string, number>>>{ [`${id}.hip_pad`]: { pelvis: 0.2, abdomen: 0.2, thigh_L: 0.2, thigh_R: 0.2 } },
        support: {
          kind: "planted",
          contacts: [
            ...SIDES.map((side) => ({ kind: "rest" as const, anchors: ["ballIn", "ballOut", "forefoot", "toe"].map((p) => `${p}_${side}`) })),
            { kind: "rest", anchors: SIDES.flatMap((side) => [`forearmProx_${side}`, `forearmMid_${side}`]) },
          ],
        },
        required: [
          ...SIDES.flatMap((side) =>
            (["forefoot", "toe"] as const).map((part) => ({ label: `${side === "L" ? "Left" : "Right"} ${part}`, anchor: `${part}_${side}`, part: `${id}.block` })),
          ),
          ...SIDES.map((side) => ({ label: `${side === "L" ? "Left" : "Right"} forearm on the pad`, anchor: `forearmProx_${side}`, part: `${id}.forearm_pad` })),
        ],
        checks,
        phaseLabels: ["Raise", "Top", "Lower", "Stretch"],
        cameraHint: { view: "Side", azimuthDeg: -90, elevationDeg: 10 },
      };
    },
  });
}
