import { Vector3 } from "three";
import { anchorPoint, SIDES, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { holdGrasp } from "../grasp";
import { hornLoad } from "../levers";
import { hornPlates, machineSpec, type Drive, type MachineInstance } from "../machines";
import { deg, type Vec3 } from "../math";
import { checkFlatBack, checkNeutralNeck, plantBothFeet, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, keepApart, lockAngle, mirrored, within } from "../solver";
import { armsStraight, bladesApart, bladesTogether, controlledReturn, elbowBehind, elbowsReachTorso, flareDeg, PULL_PHASES, PULL_TEMPO } from "./_rows";

type Hints = Record<string, number>;

const spine = new Vector3();
/** How far the trunk rises above level, in degrees: 0 flat, 90 upright. */
function trunkRise(body: Body, frame: Frame) {
  spine.set(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(Math.asin(Math.max(-1, Math.min(1, spine.y))));
}

/**
 * An unsupported standing row on a plate-loaded floor lever (`standing-t-bar-row`, `lever-row-bent-over`): the lifter
 * stands on the machine's plates in a held hip hinge and only the arms and shoulder blades move. The lever angle is
 * an extra the solve moves with the hands.
 */
export interface StandingLeverRowConfig<S> {
  id: string;
  catalogId: string;
  name: string;
  defaultLoadKg: number;
  loadUnit: "total" | "perSide";
  machine: (options?: { drive?: Drive<S> }) => MachineInstance<S>;
  /** The machine state that puts the lever(s) `deg` off their stops. */
  lift: (deg: number) => Partial<S>;
  handle: string;
  style?: "overhand" | "underhand" | "neutral";
  /** Both hands on one lever's yoke (`lever`, horn `T`) or each on its own lever (`lever_L/R`, horns `L/R`). */
  yoke: boolean;
  /** The footplate part(s) the soles stand on, and the height of their tops. */
  feet: { parts: (side: Side) => string; y: number; stanceX: number; heelZ: number };
  start: Hints;
  end: Hints;
  /** Elbow flare at the top, in degrees (0 tucked .. 90 a T). */
  flare: [number, number];
  checks: FormCheck[];
  cue: { feet: string; hinge: string; back: string; reach: string; flare: string; apart: string; together: string; finish: string; lower: string };
}

export function standingLeverRow<S>(config: StandingLeverRowConfig<S>) {
  const still = config.machine();
  const id = still.id;
  const points = machineSpec(id).anchors.points ?? {};
  const pivotOf = (side: Side) => still.pivots![config.yoke ? "lever" : `lever_${side}`];
  const hornOf = (side: Side) => {
    const horn = points[`horn_${config.yoke ? "T" : side}`];
    return still.pointAt(horn.pos as Vec3, horn.node);
  };
  const bindHandle = (side: Side) => still.handles![`${config.handle}_${side}`].pos as Vec3;
  const { feet } = config;

  const checks: FormCheck[] = [
    {
      id: "soles-on-plates",
      label: "Soles flat on the footplates",
      cue: config.cue.feet,
      evaluate: (context) =>
        everyFrame(
          context,
          (frame) =>
            Math.max(
              ...SIDES.flatMap((side) =>
                ["heel", "ballIn", "ballOut", "toe"].map((part) => Math.abs(anchorPoint(context.body, frame, `${part}_${side}`).y - feet.y)),
              ),
            ) * 1000,
          12,
          " mm off the footplate",
        ),
    },
    {
      id: "held-hinge",
      label: "Hips and knees hold their bend",
      cue: config.cue.hinge,
      evaluate: ({ angles }) => {
        const change = (key: string) => {
          const v = angles.map((a) => (a[key] * 180) / Math.PI);
          return Math.max(...v) - Math.min(...v);
        };
        const worst = Math.max(change("hip_L.flex"), change("knee_L.flex"));
        return { pass: worst <= 4, measured: `hip and knee bend change by up to ${worst.toFixed(1)}° over the rep` };
      },
    },
    checkFlatBack(config.cue.back, 8),
    checkNeutralNeck(config.cue.back),
    armsStraight(config.cue.reach),
    bladesApart(config.cue.apart),
    bladesTogether(config.cue.together),
    elbowsReachTorso(config.cue.finish),
    controlledReturn(config.cue.lower),
    {
      id: "flare",
      label: "Elbows flare as the grip asks",
      cue: config.cue.flare,
      evaluate: ({ body, frames, bottom }) => {
        const flare = SIDES.map((side) => flareDeg(body, frames[bottom], side));
        return {
          pass: flare.every((f) => f >= config.flare[0] && f <= config.flare[1]),
          measured: `elbows flare ${flare.map((f) => f.toFixed(0)).join("° and ")}° at the top`,
        };
      },
    },
    ...config.checks,
  ];

  return composeExercise({
    id: config.id,
    catalogId: config.catalogId,
    name: config.name,
    defaultLoadKg: config.defaultLoadKg,
    loadUnit: config.loadUnit,
    machines: () => config.machine({ drive: (_frame, extras) => config.lift(extras[0]) }),
    setup(body, ctx) {
      const m = ctx.machine!;
      const grasps = SIDES.map((side) => m.grasp(side, `${config.handle}_${side}`));
      const perHorn = config.yoke || config.loadUnit === "perSide" ? config.defaultLoadKg : config.defaultLoadKg / 2;
      const plates = hornPlates(m as MachineInstance<S>, perHorn);
      const hinge = {
        ...POSTURE_HINTS.stand,
        "root.z": feet.heelZ - 0.08,
        "root.pitch": 58,
        "hip.flex": 80,
        "hip.abd": 4,
        "knee.flex": 25,
        "ankle.dorsi": 10,
        "lumbar.flex": 0,
        "thoracic.flex": 3,
        "neck.flex": -5,
        "wrist.flex": 0,
        "wrist.dev": 0,
        ...config.start,
      };
      return {
        hints: { start: hinge, end: { ...hinge, ...config.end } },
        extras: 1,
        extraStart: [12],
        goals: [
          ...plantBothFeet(body, feet.stanceX, feet.heelZ, 0.1, feet.y, 140),
          // "Meaningfully inclined closer to horizontal than vertical, with your hips mostly bent".
          within(({ frame }) => trunkRise(body, frame), 30, 45, 300),
          mirrored(body, 40),
          lockAngle(body, "lumbar.flex", 0, 22),
          lockAngle(body, "thoracic.flex", 3, 20),
          lockAngle(body, "neck.flex", -5, 8),
          keepApart(
            body,
            SIDES.flatMap((side): [string, string][] => [
              [`forearm_${side}`, "abdomen"],
              [`forearm_${side}`, `thigh_${side}`],
              [`upperarm_${side}`, "chest"],
            ]),
          ),
          ...SIDES.flatMap((side, i) => [
            ...holdGrasp(body, grasps[i], ctx.live, { style: config.style, weight: 400, align: 16, wrist: 1 }),
            angleWithin(body, `knee_${side}.flex`, 15, 35, 60),
            angleWithin(body, `hip_${side}.flex`, 65, 95, 60),
          ]),
        ],
        effort: true,
        // The hinge is held: the pelvis and the legs stay where the setup put them. Scaled up, as a few millimetres of
        // knee or pelvis drift is already degrees of hip and knee bend.
        steady: [
          (frame) => 5 * frame.pos[0].y,
          (frame) => 5 * frame.pos[0].z,
          (frame) => frame.pos[body.index.thoracic].y,
          (frame) => 5 * frame.pos[body.index.knee_L].z,
          (frame) => 5 * frame.pos[body.index.knee_L].y,
          (frame) => 5 * frame.rot[0].x,
        ],
        keyGoals: {
          start: [
            ...SIDES.map((side) => angleWithin(body, `elbow_${side}.flex`, 0, 8, 60)),
            ...SIDES.map((side) => angleWithin(body, `clavicle_${side}.prot`, 10, 22, 60)),
            // The lever lifted just off its stops, as the setup deadlift leaves it (the extra is in degrees).
            ({ q, push }) => {
              push(30 * Math.min(0, q[body.dofCount] - 5));
              push(30 * Math.max(0, q[body.dofCount] - 18));
            },
          ],
          end: [
            ...SIDES.map((side) => within(({ frame }) => elbowBehind(body, frame, side), 0, 0.08, 300)),
            ...SIDES.map((side) => angleWithin(body, `clavicle_${side}.prot`, -22, -10, 60)),
          ],
        },
        stiffness: { default: 0.3, root: 0.3 },
        progress: (frame) => anchorPoint(body, frame, "grip_L").y,
        ground: "heel_L",
        grasps,
        props: plates.props,
        propState: plates.states,
        loads: grasps.map((g) => hornLoad(g, config.yoke || config.loadUnit === "total" ? 0.5 : 1, pivotOf(g.side), hornOf(g.side), bindHandle(g.side))),
        support: { kind: "standing", ...(config.yoke ? { bars: [["grip_L", "grip_R"]] as [string, string][] } : {}) },
        required: SIDES.flatMap((side) =>
          (["heel", "ballIn", "ballOut", "toe"] as const).map((part) => ({
            label: `${side === "L" ? "Left" : "Right"} ${part}`,
            anchor: `${part}_${side}`,
            part: `${id}.${feet.parts(side)}`,
          })),
        ),
        tempo: PULL_TEMPO,
        phaseLabels: PULL_PHASES,
        checks,
        cameraHint: { view: "Side", azimuthDeg: -125, elevationDeg: 25, zoom: 1.0 },
      };
    },
  });
}
