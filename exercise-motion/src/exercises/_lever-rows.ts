import { Vector3 } from "three";
import { anchorPoint, SIDES, type Side } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { holdGrasp } from "../grasp";
import { hornLoad, leverLoad } from "../levers";
import { hornPlates, machineSpec, type Drive, type LeverRowState, type MachineInstance } from "../machines";
import type { Vec3 } from "../math";
import { plantBothFeet, POSTURE_HINTS, sitOnSeat } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, keepApart, lockAngle, mirrored, within } from "../solver";
import {
  armsStraight,
  bladesApart,
  bladesTogether,
  chestOnPad,
  controlledReturn,
  elbowBehind,
  elbowsReachTorso,
  offPad,
  PULL_PHASES,
  PULL_TEMPO,
} from "./_rows";

type Hints = Record<string, number>;
type LeverRowMachine = (options?: Partial<LeverRowState> & { drive?: Drive<LeverRowState> }) => MachineInstance<LeverRowState>;

/**
 * A seated, chest-supported row on two plate- or stack-loaded levers (`lever-row-low`, `-dy`, `-high`, `pin-row-high`):
 * the library's chest-supported row body, the lever angle an extra the solve moves with the hands.
 */
export interface SeatedLeverRowConfig {
  id: string;
  catalogId: string;
  name: string;
  defaultLoadKg: number;
  loadUnit: "total" | "perSide";
  machine: LeverRowMachine;
  /** The handle each hand holds, without its side suffix. */
  handle: string;
  style?: "overhand" | "underhand" | "neutral";
  /** `plates` hangs half the load on each lever's horn; a number is each hand's share of a stack through `leverLoad`. */
  load: "plates" | number;
  /** +1 when a lever falls back toward full reach by turning positively about its pivot's axis (stack loading only). */
  falls?: 1 | -1;
  seatZ: number;
  thighPad?: boolean;
  start: Hints;
  end: Hints;
  /** Where the hands start the pull, as a band of shoulder elevation the start key holds. */
  startElev?: [number, number];
  /** Elbow bend the end key holds, in degrees, where the pull's path leaves elbow travel to the solve's choice. */
  endElbow?: [number, number];
  checks: FormCheck[];
  cue: { chest: string; reach: string; apart: string; together: string; finish: string; back: string };
}

export function seatedLeverRow(config: SeatedLeverRowConfig) {
  const still = config.machine();
  const id = still.id;
  const pad = still.surfaces!.chest;
  const padOrigin = new Vector3(...pad.origin);
  const padNormal = new Vector3(...pad.normal);
  const pivots = { L: still.pivots!.lever_L, R: still.pivots!.lever_R };
  const points = machineSpec(id).anchors.points ?? {};
  const bindHandles = { L: still.handles![`${config.handle}_L`].pos as Vec3, R: still.handles![`${config.handle}_R`].pos as Vec3 };
  const hornAt = (side: Side) => still.pointAt(points[`horn_${side}`].pos as Vec3, points[`horn_${side}`].node);

  const checks: FormCheck[] = [
    chestOnPad(config.cue.chest, padOrigin, padNormal),
    {
      id: "feet-flat",
      label: "Feet flat on the floor",
      cue: config.cue.chest,
      evaluate: (context) =>
        everyFrame(
          context,
          (frame) =>
            Math.max(
              ...SIDES.flatMap((side) =>
                ["heel", "ballIn", "ballOut", "toe"].map((part) => Math.abs(anchorPoint(context.body, frame, `${part}_${side}`).y)),
              ),
            ) * 1000,
          12,
          " mm off the floor",
        ),
    },
    armsStraight(config.cue.reach),
    bladesApart(config.cue.apart),
    bladesTogether(config.cue.together),
    elbowsReachTorso(config.cue.finish),
    controlledReturn(config.cue.back),
    ...config.checks,
  ];

  return composeExercise({
    id: config.id,
    catalogId: config.catalogId,
    name: config.name,
    defaultLoadKg: config.defaultLoadKg,
    loadUnit: config.loadUnit,
    machines: () => config.machine({ drive: (_frame, extras) => ({ pullDeg: extras[0] }) }),
    setup(body, ctx) {
      const m = ctx.machine!;
      const seat = m.surfaces!.seat;
      const grasps = SIDES.map((side) => m.grasp(side, `${config.handle}_${side}`));
      const plates = config.load === "plates" ? hornPlates(m as MachineInstance<LeverRowState>, config.defaultLoadKg / (config.loadUnit === "total" ? 2 : 1)) : null;
      const sit = {
        ...POSTURE_HINTS.seated,
        "root.y": seat.origin[1] + 0.09,
        "root.z": config.seatZ,
        "root.pitch": 3,
        "hip.flex": 85,
        "knee.flex": 80,
        "lumbar.flex": 0,
        "thoracic.flex": 0,
        "neck.flex": 0,
        "wrist.flex": 0,
        "wrist.dev": 0,
        ...config.start,
      };
      const [elevLo, elevHi] = config.startElev ?? [0, 180];
      return {
        hints: { start: sit, end: { ...sit, ...config.end } },
        extras: 1,
        extraStart: [3],
        goals: [
          ...sitOnSeat(body, seat.origin[1], config.seatZ, 0.006, 400),
          ...plantBothFeet(body, 0.15, config.seatZ + 0.25, 0.1, 0, 80),
          within(({ frame }) => offPad(body, frame, "chestFront", padOrigin, padNormal) / 100, -0.006, 0.003, 2000),
          mirrored(body, 40),
          lockAngle(body, "lumbar.flex", 0, 25),
          lockAngle(body, "thoracic.flex", 0, 25),
          lockAngle(body, "neck.flex", 0, 8),
          keepApart(
            body,
            SIDES.flatMap((side): [string, string][] => [
              [`forearm_${side}`, "abdomen"],
              [`forearm_${side}`, "chest"],
              [`upperarm_${side}`, "chest"],
            ]),
          ),
          ...SIDES.flatMap((side, i) => holdGrasp(body, grasps[i], ctx.live, { style: config.style, weight: 500, align: 16, wrist: 1 })),
        ],
        effort: true,
        steady: [(frame) => frame.pos[0].z],
        keyGoals: {
          start: [
            ...SIDES.map((side) => angleWithin(body, `elbow_${side}.flex`, 0, 8, 60)),
            ...SIDES.map((side) => angleWithin(body, `clavicle_${side}.prot`, 10, 25, 60)),
            ...SIDES.map((side) => angleWithin(body, `shoulder_${side}.elev`, elevLo, elevHi, 30)),
          ],
          end: [
            ...SIDES.map((side) => within(({ frame }) => elbowBehind(body, frame, side), 0.01, 0.08, 300)),
            ...SIDES.map((side) => angleWithin(body, `clavicle_${side}.prot`, -25, -10, 60)),
            ...(config.endElbow ? SIDES.map((side) => angleWithin(body, `elbow_${side}.flex`, config.endElbow![0], config.endElbow![1], 60)) : []),
          ],
        },
        stiffness: { default: 0.3, root: 0.3 },
        progress: (frame) => -anchorPoint(body, frame, "grip_L").z,
        ground: "pelvisBottom",
        grasps,
        ...(plates ? { props: plates.props, propState: plates.states } : {}),
        loads: grasps.map((g) =>
          config.load === "plates"
            ? hornLoad(g, 0.5, pivots[g.side], hornAt(g.side), bindHandles[g.side])
            : leverLoad(g, config.load as number, pivots[g.side], config.falls ?? 1),
        ),
        support: {
          kind: "seated",
          contacts: [
            { kind: "rest", anchors: ["chestFront", "sternum"], normal: [pad.normal[0], pad.normal[1], pad.normal[2]] },
            ...(config.thighPad ? [{ kind: "rest" as const, anchors: ["thighFront_L", "thighFront_R"], normal: [0, -1, 0] as Vec3 }] : []),
          ],
          passive: ["hip", "knee", "ankle"],
        },
        required: [
          { label: "Seat", anchor: "pelvisBottom", part: `${id}.seat_pad` },
          { label: "Chest", anchor: "chestFront", part: `${id}.chest_pad` },
          ...SIDES.flatMap((side) =>
            (["heel", "ballIn", "ballOut", "toe"] as const).map((part) => ({
              label: `${side === "L" ? "Left" : "Right"} ${part}`,
              anchor: `${part}_${side}`,
              surfaceY: 0,
            })),
          ),
        ],
        tempo: PULL_TEMPO,
        phaseLabels: PULL_PHASES,
        checks,
        cameraHint: { view: "Back", azimuthDeg: -145, elevationDeg: 15, zoom: 0.92 },
      };
    },
  });
}
