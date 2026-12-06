import { Vector3 } from "three";
import { anchorPoint, sideSign, SIDES, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck, LoadAttachment } from "../exercise";
import { holdGrasp, type Grasp } from "../grasp";
import { hornLoad, leverLoad } from "../levers";
import { hornPlates, machineSpec, type Drive, type MachineInstance } from "../machines";
import { deg, type Vec3 } from "../math";
import { plantBothFeet, POSTURE_HINTS, sitOnSeat } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, keepApart, lockAngle, mirrored, within, type Goal } from "../solver";
import { controlledReturn, elbowBehind, flareDeg, offPad, PULL_PHASES, PULL_TEMPO } from "./_rows";

type Hints = Record<string, number>;
/** A row machine with two levers (`pullDeg`, `pullDegL/R`) and the seat, thigh pad and chest pad settings it has. */
type RowSettings = { pullDeg: number; pullDegL?: number; pullDegR?: number; seatOffset: number; thighPadOffset?: number; chestPadOffset?: number };
type RowMachine = (options?: Partial<RowSettings> & { drive?: Drive<RowSettings> }) => MachineInstance<RowSettings>;

const sideName = (side: Side) => (side === "L" ? "left" : "right");
const ARM = /^(clavicle|shoulder|elbow|forearm|wrist)\./;

/** Arm hints given without a side, written for one side. */
function sided(hints: Hints, side: Side): Hints {
  return Object.fromEntries(Object.entries(hints).map(([key, value]) => [ARM.test(key) ? key.replace(".", `_${side}.`) : key, value]));
}

/** The free arm of a one-arm row, holding the centre handle with the elbow bent. */
const FREE_HOLD: Hints = { "clavicle.prot": 0, "shoulder.elev": 40, "shoulder.plane": 70, "shoulder.twist": 20, "elbow.flex": 100, "forearm.pron": 80 };

/** The legs of a seated one-arm row stay as square as a two-arm row's while the arms differ. */
function legsMirrored(body: Body, weight: number): Goal {
  const pairs: [number, number, number][] = [];
  for (const joint of body.joints) {
    if (joint.side !== "L" || !/^(hip|knee|ankle|toes)_/.test(joint.name)) continue;
    const twin = body.joints[body.index[`${joint.name.slice(0, -2)}_R`]];
    if (joint.kind === "ball")
      pairs.push([joint.dofStart, twin.dofStart, 1], [joint.dofStart + 1, twin.dofStart + 1, -1], [joint.dofStart + 2, twin.dofStart + 2, -1]);
    else joint.dofs.forEach((_, n) => pairs.push([joint.dofStart + n, twin.dofStart + n, 1]));
  }
  return ({ q, push }) => {
    for (const [left, right, sign] of pairs) push(weight * (q[left] - sign * q[right]));
  };
}

/**
 * A seated, chest-supported row on two independent levers (`lever-row-low`, `-dy`, `-high`, `pin-row-high`): the trunk
 * rests on the chest pad and only the arms and shoulder blades move. The lever angle is an extra the solve moves with
 * the hand(s). A one-arm row works the right arm; the left hand holds the fixed centre handle and its lever rests on
 * its stop.
 */
export interface SeatedRowConfig {
  id: string;
  catalogId: string;
  name: string;
  defaultLoadKg: number;
  loadUnit: "total" | "perSide";
  machine: RowMachine;
  /** The handle each working hand holds, without its side suffix. */
  handle: string;
  style?: "overhand" | "underhand" | "neutral";
  /** `plates` hangs the load on the horns; a number is each hand's share of its stack through `leverLoad`. */
  load: "plates" | number;
  /** +1 when a lever falls back toward full reach by turning positively about its pivot's axis (stack loading only). */
  falls?: 1 | -1;
  /** Where the sitting bones rest, along Z. */
  seatZ: number;
  seatOffset?: number;
  thighPad?: boolean;
  thighPadOffset?: number;
  chestPadOffset?: number;
  /** The one working arm of a one-arm row. */
  single?: Side;
  start: Hints;
  end: Hints;
  /** Shoulder elevation the start key holds, in degrees. */
  startElev?: [number, number];
  /** Elbow bend the end key holds. */
  endElbow?: [number, number];
  /** How far behind the shoulders the elbows finish, in metres. */
  endBehind?: [number, number];
  /** Collarbone protraction at full reach, in degrees. */
  startProt?: [number, number];
  /** Collarbone elevation at each key, where the exercise moves the blades up and down (the high row). */
  startClavicle?: [number, number];
  endClavicle?: [number, number];
  /** Elbow flare at the finish, in degrees. */
  endFlare?: [number, number];
  /** Shoulder elevation at the finish, in degrees: the elbows down by the trunk rather than out to the sides. */
  endElev?: [number, number];
  /** The trunk holds its lean through the rep (the high row's "upright" cue). */
  upright?: boolean;
  /** The most an elbow may sit out from its shoulder every frame, in metres, where the cue tucks the elbows. */
  elbowOut?: number;
  /** The lever's pull at the finish, in degrees off its stop: where the machine's handle path puts the finish. */
  endPull?: [number, number];
  checks?: FormCheck[];
  cue: { chest: string; feet: string; reach: string; apart: string; together: string; finish: string; back: string };
}

/** The checks every seated row shares, read on the working side(s) only. */
function rowChecks(config: SeatedRowConfig, sides: Side[], padOrigin: Vector3, padNormal: Vector3): FormCheck[] {
  const prot = (angles: Record<string, number>, side: Side) => deg(angles[`clavicle_${side}.prot`]);
  return [
    {
      id: "chest-on-pad",
      label: "Chest stays on the pad",
      cue: config.cue.chest,
      evaluate: (context) => everyFrame(context, (frame) => offPad(context.body, frame, "chestFront", padOrigin, padNormal), 1.5, " cm off the pad"),
    },
    {
      id: "feet-flat",
      label: "Feet flat on the floor",
      cue: config.cue.feet,
      evaluate: (context) =>
        everyFrame(
          context,
          (frame) =>
            Math.max(
              ...SIDES.flatMap((side) => ["heel", "ballIn", "ballOut", "toe"].map((part) => Math.abs(anchorPoint(context.body, frame, `${part}_${side}`).y))),
            ) * 1000,
          12,
          " mm off the floor",
        ),
    },
    {
      id: "arms-straight",
      label: "Elbows straight at full reach",
      cue: config.cue.reach,
      evaluate: ({ angles, top }) => {
        const elbow = Math.max(...sides.map((side) => deg(angles[top][`elbow_${side}.flex`])));
        return { pass: elbow <= 15, measured: `elbow bent ${elbow.toFixed(0)}° at full reach` };
      },
    },
    {
      id: "blades-apart",
      label: "Weight pulls the shoulder blades apart",
      cue: config.cue.apart,
      evaluate: ({ angles, top }) => {
        const apart = Math.min(...sides.map((side) => prot(angles[top], side)));
        return { pass: apart >= 5, measured: `shoulder blade protracted ${apart.toFixed(0)}° at full reach` };
      },
    },
    {
      id: "blades-together",
      label: "Shoulder blades draw back",
      cue: config.cue.together,
      evaluate: ({ angles, top, bottom }) => {
        const drawn = Math.min(...sides.map((side) => prot(angles[top], side) - prot(angles[bottom], side)));
        return { pass: drawn >= 12, measured: `shoulder blade draws back ${drawn.toFixed(0)}°` };
      },
    },
    {
      id: "elbows-level",
      label: "Elbows reach the torso",
      cue: config.cue.finish,
      evaluate: ({ body, frames, bottom }) => {
        const behind = Math.min(...sides.map((side) => elbowBehind(body, frames[bottom], side))) * 100;
        const least = (config.endBehind?.[0] ?? 0) >= 0.01 ? 1 : -2;
        return { pass: behind >= least, measured: `elbow finishes ${behind.toFixed(1)} cm behind the shoulder` };
      },
    },
    controlledReturn(config.cue.back),
    ...(config.checks ?? []),
  ];
}

/** Arm-share of what one hand carries, and the load on it. */
function handLoad(config: SeatedRowConfig, still: MachineInstance<unknown>, g: Grasp, share: number): LoadAttachment {
  const pivot = still.pivots![`lever_${g.side}`];
  if (config.load !== "plates") return leverLoad(g, config.load, pivot, config.falls ?? 1);
  const points = machineSpec(still.id).anchors.points ?? {};
  const horn = points[`horn_${g.side}`];
  return hornLoad(g, share, pivot, still.pointAt(horn.pos as Vec3, horn.node), still.handles![`${config.handle}_${g.side}`].pos as Vec3);
}

/** The trunk's lean from upright, in degrees: positive forward. */
const spine = new Vector3();
export function trunkLean(body: Body, frame: Frame) {
  spine.set(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(Math.atan2(spine.z, spine.y));
}

export function seatedRow(config: SeatedRowConfig) {
  const settings = { seatOffset: config.seatOffset ?? 0, thighPadOffset: config.thighPadOffset ?? 0, chestPadOffset: config.chestPadOffset ?? 0 };
  const still = config.machine(settings);
  const id = still.id;
  const pad = still.surfaces!.chest;
  const padOrigin = new Vector3(...pad.origin);
  const padNormal = new Vector3(...pad.normal);
  const padUp = new Vector3(...pad.up);
  const sides: Side[] = config.single ? [config.single] : [...SIDES];
  const free: Side | null = config.single ? (config.single === "L" ? "R" : "L") : null;
  const checks = rowChecks(config, sides, padOrigin, padNormal);
  // A one-arm row's logged weight is the one lever; a two-arm row's per-side load is each hand's own lever.
  const plateShare = config.loadUnit === "perSide" || config.single ? 1 : 0.5;

  return composeExercise({
    id: config.id,
    catalogId: config.catalogId,
    name: config.name,
    defaultLoadKg: config.defaultLoadKg,
    loadUnit: config.loadUnit,
    ...(config.single ? { laterality: "unilateral" as const } : {}),
    machines: () =>
      config.machine({
        ...settings,
        drive: (_frame, extras) => (config.single ? { pullDeg: 0, [`pullDeg${config.single}`]: extras[0], [`pullDeg${free}`]: 0 } : { pullDeg: extras[0] }),
      }),
    setup(body, ctx) {
      const m = ctx.machine!;
      const seat = m.surfaces!.seat;
      const seatY = seat.origin[1];
      const work = sides.map((side) => m.grasp(side, `${config.handle}_${side}`));
      const hold = free ? m.grasp(free, `centre_${free}`) : null;
      const grasps = hold ? [...work, hold] : work;
      const perHorn = config.loadUnit === "perSide" || config.single ? config.defaultLoadKg : config.defaultLoadKg / 2;
      const plates = config.load === "plates" ? hornPlates(m as MachineInstance<unknown>, perHorn) : null;
      const sit = {
        ...POSTURE_HINTS.seated,
        "root.y": seatY + 0.09,
        "root.z": config.seatZ,
        "root.pitch": 3,
        "hip.flex": 85,
        "knee.flex": 80,
        "lumbar.flex": 0,
        "thoracic.flex": 0,
        "neck.flex": 0,
        "wrist.flex": 0,
        "wrist.dev": 0,
      };
      const pose = (hints: Hints): Hints => (free ? { ...sit, ...sided(hints, config.single!), ...sided(FREE_HOLD, free) } : { ...sit, ...hints });
      const [elevLo, elevHi] = config.startElev ?? [0, 180];
      const onSides = (make: (side: Side) => Goal) => sides.map(make);
      const freeHold: Goal[] = hold
        ? [
            ...holdGrasp(body, hold, ctx.live, { style: "overhand", weight: 400, align: 16, wrist: 4 }),
            // "Keep your torso in contact with the chest pad": a one-arm pull doesn't turn the trunk off it.
            angleWithin(body, "lumbar.twist", -4, 4, 60),
            angleWithin(body, "thoracic.twist", -4, 4, 60),
            angleWithin(body, "lumbar.bend", -3, 3, 80),
            angleWithin(body, "thoracic.bend", -3, 3, 80),
            // The chest stays square on the pad while one arm pulls.
            within(({ frame }) => anchorPoint(body, frame, "chestFront").x, -0.01, 0.01, 500),
            // The free elbow comes forward past the pad's front so its forearm reaches round to the centre handle.
            within(({ frame }) => frame.pos[body.index[`elbow_${free}`]].z - padOrigin.z, 0.08, 1, 200),
            lockAngle(body, "neck.bend", 0, 15),
            lockAngle(body, "neck.twist", 0, 15),
            legsMirrored(body, 40),
          ]
        : [mirrored(body, 40)];
      return {
        hints: { start: pose(config.start), end: pose({ ...config.start, ...config.end }) },
        extras: 1,
        extraStart: [3],
        goals: [
          ...sitOnSeat(body, seatY, config.seatZ, 0.006, 400),
          ...plantBothFeet(body, 0.15, config.seatZ + 0.25, 0.1, 0, 80),
          within(({ frame }) => offPad(body, frame, "chestFront", padOrigin, padNormal) / 100, -0.01, 0.003, 2000),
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
          ...freeHold,
          ...(config.elbowOut === undefined
            ? []
            : sides.map((side) =>
                within(({ frame }) => sideSign(side) * (frame.pos[body.index[`elbow_${side}`]].x - frame.pos[body.index[`shoulder_${side}`]].x), -1, config.elbowOut!, 100),
              )),
          ...work.flatMap((g) => holdGrasp(body, g, ctx.live, { style: config.style, weight: 500, align: 16, wrist: 4 })),
        ],
        effort: true,
        // Seated on the pad, the pelvis and the chest's place on the pad are still.
        steady: [
          (frame) => frame.pos[0].z,
          (frame) => frame.pos[0].x,
          (frame) => 5 * frame.rot[0].x,
          (frame) => 5 * frame.rot[0].y,
          (frame) => 5 * frame.rot[0].z,
          (frame) => anchorPoint(body, frame, "chestFront").sub(padOrigin).dot(padUp),
          ...(config.upright ? [(frame: Frame) => trunkLean(body, frame)] : []),
        ],
        keyGoals: {
          start: [
            ...onSides((side) => angleWithin(body, `elbow_${side}.flex`, 0, 8, 60)),
            ...onSides((side) => angleWithin(body, `clavicle_${side}.prot`, ...(config.startProt ?? [10, 25]), 60)),
            ...onSides((side) => angleWithin(body, `shoulder_${side}.elev`, elevLo, elevHi, 30)),
            ...(config.startClavicle ? onSides((side) => angleWithin(body, `clavicle_${side}.elev`, config.startClavicle![0], config.startClavicle![1], 100)) : []),
          ],
          end: [
            ...onSides((side) => within(({ frame }) => elbowBehind(body, frame, side), ...(config.endBehind ?? [0.005, 0.06]), 300)),
            ...onSides((side) => angleWithin(body, `clavicle_${side}.prot`, -25, -17, 60)),
            ...(config.endElbow ? onSides((side) => angleWithin(body, `elbow_${side}.flex`, config.endElbow![0], config.endElbow![1], 60)) : []),
            ...(config.endClavicle ? onSides((side) => angleWithin(body, `clavicle_${side}.elev`, config.endClavicle![0], config.endClavicle![1], 100)) : []),
            ...(config.endElev ? onSides((side) => angleWithin(body, `shoulder_${side}.elev`, config.endElev![0], config.endElev![1], 60)) : []),
            ...(config.endPull
              ? [
                  ({ q, push }: { q: Float64Array; push: (residual: number) => void }) => {
                    push(30 * Math.min(0, q[body.dofCount] - config.endPull![0]));
                    push(30 * Math.max(0, q[body.dofCount] - config.endPull![1]));
                  },
                ]
              : []),
            ...(config.endFlare ? onSides((side) => within(({ frame }) => flareDeg(body, frame, side), config.endFlare![0], config.endFlare![1], 30)) : []),
          ],
        },
        stiffness: { default: 0.3, root: 0.3 },
        progress: (frame) => -anchorPoint(body, frame, `grip_${sides[0]}`).z,
        ground: "pelvisBottom",
        grasps,
        ...(plates ? { props: plates.props, propState: plates.states } : {}),
        loads: work.map((g) => handLoad(config, still, g, plateShare)),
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
            (["heel", "ballIn", "ballOut", "toe"] as const).map((part) => ({ label: `${sideName(side)} ${part}`, anchor: `${part}_${side}`, surfaceY: 0 })),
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

/** The grip rises this many centimetres from full reach to the finish. */
export function gripRise(body: Body, frames: Frame[], top: number, bottom: number, side: Side) {
  return (anchorPoint(body, frames[bottom], `grip_${side}`).y - anchorPoint(body, frames[top], `grip_${side}`).y) * 100;
}
