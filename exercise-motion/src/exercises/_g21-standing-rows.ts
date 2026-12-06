import { Vector3 } from "three";
import { anchorPoint, sideSign, SIDES, type Body, type Frame, type Side } from "../body";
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

/** How far an elbow sits out from its shoulder, in metres, seen from above: negative is inside it. */
function elbowOut(body: Body, frame: Frame, side: Side) {
  return sideSign(side) * (frame.pos[body.index[`elbow_${side}`]].x - frame.pos[body.index[`shoulder_${side}`]].x);
}

/** How far the trunk rises above level, in degrees: 0 flat, 90 upright. */
function trunkRise(body: Body, frame: Frame) {
  spine.set(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(Math.asin(Math.max(-1, Math.min(1, spine.y))));
}

/**
 * The trunk's rise above level the hinge holds, in degrees: the catalog's "meaningfully inclined closer to horizontal
 * than vertical". Lower than about 36° the lever, which finishes the pull about 32° up, rises past the trunk's line and
 * its bar beyond the handles comes up into the chest and face.
 */
const TRUNK_RISE: [number, number] = [41, 44];

/** A 20 kg plate's radius: the largest disc a T-bar's sleeve carries in front of the face. */
const PLATE_RADIUS = 0.225;
const FACE = ["mouth", "forehead", "headTop"];
const local = new Vector3();

/**
 * The face's clearance from a yoke lever's bar and the plates on its sleeve, in metres, with the lever lifted `liftDeg`:
 * the face read back into the lever's rest frame, against the bar's line and the plate discs square to it.
 */
function faceClearance(body: Body, frame: Frame, liftDeg: number, pivot: Vector3, along: Vector3, sleeve: number) {
  const turn = (liftDeg * Math.PI) / 180;
  let least = Infinity;
  for (const name of FACE) {
    local.copy(anchorPoint(body, frame, name)).sub(pivot);
    const y = local.y * Math.cos(turn) - local.z * Math.sin(turn);
    const z = local.y * Math.sin(turn) + local.z * Math.cos(turn);
    local.set(local.x, y, z);
    const a = local.dot(along);
    const off = Math.sqrt(Math.max(0, local.lengthSq() - a * a));
    const toPlates = Math.hypot(Math.max(0, sleeve - a), Math.max(0, off - PLATE_RADIUS));
    least = Math.min(least, off - 0.03, toPlates);
  }
  return least;
}

/**
 * An unsupported standing row on a plate-loaded floor lever (`standing-t-bar-row`, `lever-row-bent-over`): the lifter
 * stands on the machine's plates in a held hip hinge and only the arms and shoulder blades move. The lever angle is an
 * extra the solve moves with the hands.
 */
export interface StandingRowConfig<S> {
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
  /** Elbow flare at the top, in degrees (0 tucked .. 90 a T): the cue's range, held at the end key and checked. */
  flare: [number, number];
  /** Where in the flare range the top settles, when the cue's range leaves the elbows on the ribs. */
  flareGoal?: [number, number];
  /** How far each elbow stays out from its shoulder through the whole pull, in metres, seen from above. */
  elbowOut?: number;
  /** The least upper-arm elevation through the pull, in degrees: a flared row sweeps its arms out at shoulder height. */
  elevFloor?: number;
  /** The face's least clearance from the yoke lever's bar and plates, in metres. */
  faceClear?: number;
  /** Collarbone protraction at the top, in degrees, where the path otherwise draws the blades past it and back. */
  endProt?: [number, number];
  /** The lever's lift off its stops at full reach, in degrees, where the default 5–18° leaves the bar in the thighs. */
  startLift?: [number, number];
  /** How far behind the shoulders the elbows finish, in metres: where the lever's bar reaches the face it ends the pull. */
  finish?: [number, number];
  checks?: FormCheck[];
  cue: { feet: string; hinge: string; back: string; reach: string; flare: string; apart: string; together: string; finish: string; lower: string };
}

export const T_BAR_CUES = {
  feet: "You will be most stable when the entirety of the soles of your feet are in contact with the foot plates.",
  hinge:
    "Keep your torso in a fixed hinged position as you maintain the same angle of bend in your hips and knees throughout your set while keeping your core braced and your lower back near a neutral position.",
  back: "With your arms pointing down toward the handles, sit your hips backward while bending your knees until your hands are level with the handles. Keep your lower back flat and chest up rather than rounding your back.",
  reach:
    "The objective is to use your hip and thigh muscles to lift the bar just high enough that you can experience resistance from the weight when your elbows are fully straight in the starting position of each rep.",
  apart: "During the lowering phase, your shoulder blades will naturally move apart from one another.",
  together:
    "As a cue for training your upper back muscles, you can think about squeezing your shoulder blades together at the top of the pull as if you were trying to pinch a pencil with your shoulder blades.",
  finish:
    "Pull through your available range of motion, which will typically result in your elbows being level with your torso or slightly behind your torso at the end of the lifting phase.",
  lower:
    "Reverse the movement by lowering the bar in a controlled manner by allowing your elbows to move downward and forward until your elbows have finished extending and the bar has returned to the starting position.",
};

/**
 * The catalog has no instructions for the bent-over lever rows: their cues are the standard bent-over row's, worded as
 * the catalog words its standing T-bar row, the same body on a lever of the same kind.
 */
export const BENT_OVER_LEVER_CUES = {
  ...T_BAR_CUES,
  feet: "Stand on the platform with the entirety of the soles of your feet in contact with it.",
  back: "Hinge forward by sitting your hips backward while bending your knees, keeping your lower back flat and chest up rather than rounding your back.",
  reach: "Start each rep with your elbows fully straight and the weight lifted just off its stops.",
  lower: "Lower the handles in a controlled manner until your elbows have finished extending, rather than letting them drop.",
};

export function standingRow<S>(config: StandingRowConfig<S>) {
  const still = config.machine();
  const id = still.id;
  const points = machineSpec(id).anchors.points ?? {};
  const pivotOf = (side: Side) => still.pivots![config.yoke ? "lever" : `lever_${side}`];
  const hornOf = (side: Side) => {
    const horn = points[`horn_${config.yoke ? "T" : side}`];
    return still.pointAt(horn.pos as Vec3, horn.node);
  };
  const bindHandle = (side: Side) => still.handles![`${config.handle}_${side}`].pos as Vec3;
  const leverPivot = new Vector3(...(pivotOf("L").origin as Vec3));
  const sleeve = new Vector3(...hornOf("L")).sub(leverPivot);
  const leverAlong = sleeve.clone().normalize();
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
      id: "hinge-angle",
      label: "Trunk closer to horizontal than vertical",
      cue: "In this position, your torso should still be meaningfully inclined closer to horizontal than vertical, with your hips mostly bent.",
      evaluate: (context) => {
        const rise = trunkRise(context.body, context.frames[0]);
        return { pass: rise >= 20 && rise <= 45, measured: `trunk ${rise.toFixed(0)}° above level at the start` };
      },
    },
    {
      id: "held-hinge",
      label: "Hips and knees hold their bend",
      cue: config.cue.hinge,
      evaluate: ({ angles }) => {
        const change = (key: string) => {
          const v = angles.map((a) => deg(a[key]));
          return Math.max(...v) - Math.min(...v);
        };
        const worst = Math.max(change("hip_L.flex"), change("hip_R.flex"), change("knee_L.flex"), change("knee_R.flex"));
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
          pass: flare.every((f) => f >= config.flare[0] - 0.5 && f <= config.flare[1]),
          measured: `elbows flare ${flare.map((f) => f.toFixed(0)).join("° and ")}° at the top`,
        };
      },
    },
    ...(config.checks ?? []),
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
        ...POSTURE_HINTS.standing,
        "root.y": 0.86 + feet.y,
        "root.z": feet.heelZ - 0.1,
        "root.pitch": 52,
        "hip.flex": 76,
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
          within(({ frame }) => trunkRise(body, frame), TRUNK_RISE[0], TRUNK_RISE[1], 300),
          mirrored(body, 40),
          lockAngle(body, "lumbar.flex", 0, 22),
          lockAngle(body, "thoracic.flex", 3, 20),
          lockAngle(body, "neck.flex", -5, 10),
          angleWithin(body, "neck.flex", -10, 15, 80),
          keepApart(
            body,
            SIDES.flatMap((side): [string, string][] => [
              [`forearm_${side}`, "abdomen"],
              [`forearm_${side}`, `thigh_${side}`],
              [`hand_${side}`, `thigh_${side}`],
              [`upperarm_${side}`, "chest"],
            ]),
          ),
          // The bar and its plates rise toward the face as the pull lifts the lever; the face stays clear of both.
          ...(config.yoke
            ? [within(({ frame, q }) => faceClearance(body, frame, q[body.dofCount], leverPivot, leverAlong, sleeve.length()), config.faceClear ?? 0.04, 10, 400)]
            : []),
          ...SIDES.flatMap((side) => [
            ...(config.elbowOut === undefined ? [] : [within(({ frame }) => elbowOut(body, frame, side), config.elbowOut, 1, 300)]),
            ...(config.elevFloor === undefined ? [] : [angleWithin(body, `shoulder_${side}.elev`, config.elevFloor, 180, 40)]),
          ]),
          ...SIDES.flatMap((side, i) => [
            // "Firmly grasp the handles": a loaded fist holds a straight wrist.
            ...holdGrasp(body, grasps[i], ctx.live, { style: config.style, weight: 400, align: 16, wrist: 4 }),
            angleWithin(body, `knee_${side}.flex`, 15, 35, 60),
            angleWithin(body, `hip_${side}.flex`, 75, 90, 60),
          ]),
        ],
        effort: true,
        // The hinge is held: the pelvis and the legs stay where the setup put them. Scaled up, as a few millimetres of
        // knee or pelvis drift is already degrees of hip and knee bend.
        steady: [
          (frame) => trunkRise(body, frame),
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
            ...SIDES.map((side) => angleWithin(body, `clavicle_${side}.prot`, 14, 24, 60)),
            // Reaching long, the blades ride up and forward with the arms; they settle back down as they draw together.
            ...SIDES.map((side) => angleWithin(body, `clavicle_${side}.elev`, -2, 10, 30)),
            // The lever lifted just off its stops, as the setup deadlift leaves it (the extra is in degrees).
            ({ q, push }) => {
              push(30 * Math.min(0, q[body.dofCount] - (config.startLift?.[0] ?? 5)));
              push(30 * Math.max(0, q[body.dofCount] - (config.startLift?.[1] ?? 18)));
            },
          ],
          end: [
            ...SIDES.map((side) => within(({ frame }) => elbowBehind(body, frame, side), ...(config.finish ?? [0, 0.05]), 300)),
            ...SIDES.map((side) => angleWithin(body, `clavicle_${side}.prot`, ...(config.endProt ?? [-22, -10]), 60)),
            // The pull draws the blades together, not up: a shrug at the top lifts the lever's bar into the face.
            ...SIDES.map((side) => angleWithin(body, `clavicle_${side}.elev`, -8, 6, 30)),
            ...SIDES.map((side) => within(({ frame }) => flareDeg(body, frame, side), ...(config.flareGoal ?? [config.flare[0] + 3, config.flare[1] - 3]), 30)),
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
