import { Quaternion, Vector3 } from "three";
import { anchorPoint, clavicleRhythm, SIDES, type Body, type Frame, type PoseHints, type Side } from "../body";
import { everyFrame } from "../checks";
import type { ExerciseSpec, FormCheck } from "../exercise";
import { holdGrasp, type Grasp } from "../grasp";
import { handOnLever, hornLoad, leverLoad } from "../levers";
import { deg, rad, type Vec3 } from "../math";
import { hornPlates, machineSpec, type MachineInstance } from "../machines";
import { plantBothFeet, sitOnSeat } from "../postures";
import { composeExercise } from "../scene";
import { keepApart, lockAngle, mirrored, restOnPlane, within, type Goal } from "../solver";
import { chestOnPad, controlledReturn, offPad, PULL_PHASES, PULL_TEMPO } from "./_rows";

interface ArmsState {
  pullDeg: number;
  pullDegL?: number;
  pullDegR?: number;
  thighPadOffset: number;
  seatOffset: number;
}
type Pulldown = (options: Partial<ArmsState> & { drive?: (frame: Frame) => Partial<ArmsState> }) => MachineInstance<ArmsState>;

const torsoUp = new Vector3();
/** How far the torso leans back from upright, in degrees. */
function lean(body: Body, frame: Frame) {
  torsoUp.set(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(Math.atan2(-torsoUp.z, torsoUp.y));
}

/** How far an elbow finishes below its shoulder, in metres. */
const elbowBelow = (body: Body, frame: Frame, side: Side) =>
  frame.pos[body.index[`shoulder_${side}`]].y - frame.pos[body.index[`elbow_${side}`]].y;

/** How far behind the shoulder (and so the torso's side) an elbow sits, in metres. */
const elbowBehind = (body: Body, frame: Frame, side: Side) =>
  frame.pos[body.index[`shoulder_${side}`]].z - frame.pos[body.index[`elbow_${side}`]].z;

const LEANING_UP = {
  "root.pitch": -11,
  "hip.flex": 100,
  "hip.abd": 6,
  "knee.flex": 80,
  "lumbar.flex": -3,
  "thoracic.flex": -2,
  "clavicle.prot": -4,
  "shoulder.elev": 150,
  "shoulder.plane": 50,
  "shoulder.twist": 8,
  "elbow.flex": 6,
  "forearm.pron": 70,
};

/** Seeds for the lever pulldown with an overhand grip, leaning back: arms overhead, then handles beside the ears. */
export const LEANING_OVERHAND = {
  up: LEANING_UP,
  down: { ...LEANING_UP, "clavicle.elev": 2, "shoulder.elev": 45, "shoulder.plane": 35, "shoulder.twist": 10, "elbow.flex": 105, "forearm.pron": 80 },
};

const upper = new Vector3();
const fore = new Vector3();
const down = new Vector3();
const hand = new Vector3();
const relative = new Quaternion();
/**
 * How far the left arm has travelled through the pull, as its elbow's bend, its upper arm's drop from overhead and its
 * wrist's turn from extended to flexed, in radians. The front pulldown's handles first come back toward the face, so
 * the lever's turn is nearly all elbow at the start and nearly all shoulder and wrist at the end; spacing the rep by the
 * arm's own travel keeps each of them from snapping through its share.
 */
function armTravel(body: Body, frame: Frame) {
  const shoulder = frame.pos[body.index.shoulder_L];
  const elbow = frame.pos[body.index.elbow_L];
  upper.subVectors(elbow, shoulder).normalize();
  fore.subVectors(frame.pos[body.index.wrist_L], elbow).normalize();
  down.set(0, -1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  relative.copy(frame.rot[body.index.forearm_L]).invert().multiply(frame.rot[body.index.wrist_L]);
  hand.set(0, -1, 0).applyQuaternion(relative);
  return upper.angleTo(fore) + Math.PI - upper.angleTo(down) - Math.atan2(hand.x, -hand.y);
}

export interface LeverPulldownConfig {
  id: string;
  catalogId: string;
  name: string;
  defaultLoadKg: number;
  machine: Pulldown;
  /** A pin-loaded stack's share of the logged weight on each handle, or plates on each arm's horn. */
  load: { stackShare: number; unit: "total" | "perSide" } | { plates: true };
  /** Which handle pair the hands hold, by its anchor name without the side. */
  handle: string;
  style: "overhand" | "underhand" | "neutral";
  /** The lever pulldown leans back on a free seat; the front pulldown sits upright against its chest pad. */
  kind: "lean" | "chest";
  thighPadOffset: number;
  seatOffset: number;
  hints: { up: PoseHints; down: PoseHints };
  cues: {
    setup: string;
    armsUp: string;
    pull: string;
    bottom: string;
    torso: string;
    /** Only where the catalog says to pull the shoulder blades down. */
    scapulae?: string;
    lower: string;
  };
}

/**
 * A seated pulldown on a lever machine whose arms turn about axles in front of the lifter: the hands ride the
 * handles' arcs down from overhead, and each arm's angle is read off its hand.
 */
export function leverPulldown(config: LeverPulldownConfig): ExerciseSpec {
  const still = config.machine({ seatOffset: config.seatOffset, thighPadOffset: config.thighPadOffset });
  const pivots = { L: still.pivots!.arm_L, R: still.pivots!.arm_R };
  const key = (side: Side) => `${config.handle}_${side}`;
  const bindHandles = { L: still.handles![key("L")].pos, R: still.handles![key("R")].pos };
  // The arms pull the handles down by turning positively about their axles.
  const pulled = (body: Body, grasp: Grasp) => {
    const turn = handOnLever(body, grasp, pivots[grasp.side], bindHandles[grasp.side]);
    return (frame: Frame) => deg(turn(frame));
  };
  const plated = "plates" in config.load;
  const chest = config.kind === "chest";
  return composeExercise({
    id: config.id,
    catalogId: config.catalogId,
    name: config.name,
    defaultLoadKg: config.defaultLoadKg,
    loadUnit: "plates" in config.load ? "perSide" : config.load.unit,
    machines: (body) => {
      const left = pulled(body, still.grasp("L", key("L")));
      const right = pulled(body, still.grasp("R", key("R")));
      return config.machine({
        seatOffset: config.seatOffset,
        thighPadOffset: config.thighPadOffset,
        drive: (frame) => ({ pullDegL: left(frame), pullDegR: right(frame) }),
      });
    },
    setup(body, ctx) {
      const machine = ctx.machine!;
      const id = machine.id;
      const seat = machine.surfaces!.seat;
      const pads = SIDES.map((side) => machine.surfaces![`thigh_pad_${side}`]);
      const pad = chest ? machine.surfaces!.chest : null;
      const padOrigin = pad ? new Vector3(...pad.origin) : null;
      const padNormal = pad ? new Vector3(...pad.normal) : null;
      // The front pulldown's arms turn 90° while the forearms barely change pitch: the hands roll on the handles, which
      // sit within 20° of the arms' axis, instead of bending the wrists through 100°.
      const grasps = SIDES.map((side) => ({ ...machine.grasp(side, key(side)), ...(chest ? { orient: false } : {}) }));
      const pull = pulled(body, grasps[0]);
      const plates = plated ? hornPlates(machine as MachineInstance<ArmsState>, config.defaultLoadKg) : null;
      const points = machineSpec(id).anchors.points ?? {};
      const hornAt = (side: Side) => still.pointAt(points[`horn_${side}`].pos as Vec3, points[`horn_${side}`].node);
      const seatZ = seat.origin[2] + (chest ? 0.0 : 0.02);
      const torso: Goal[] = chest
        ? [within(({ frame }) => offPad(body, frame, "chestFront", padOrigin!, padNormal!) / 100, -0.015, 0.003, 2000)]
        : [({ frame, push }) => push(300 * rad(Math.max(0, 7 - lean(body, frame)) + Math.max(0, lean(body, frame) - 17)))];
      const checks: FormCheck[] = [
        chest
          ? chestOnPad(config.cues.torso, padOrigin!, padNormal!)
          : {
              id: "lean",
              label: "Slight backward lean, held",
              cue: config.cues.torso,
              evaluate: (context) => everyFrame(context, (frame) => Math.max(0, 6 - lean(body, frame), lean(body, frame) - 18), 0, "° outside a slight backward lean"),
            },
        {
          id: "arms-up",
          label: "Arms overhead, elbows straight",
          cue: config.cues.armsUp,
          evaluate: ({ angles, top }) => {
            const elbow = Math.max(deg(angles[top]["elbow_L.flex"]), deg(angles[top]["elbow_R.flex"]));
            return { pass: elbow <= 15, measured: `elbows ${elbow.toFixed(0)}° at the top` };
          },
        },
        chest
          ? {
              id: "elbows-behind",
              label: "Elbows finish slightly behind the torso",
              cue: config.cues.bottom,
              evaluate: ({ frames, bottom }) => {
                const behind = Math.min(...SIDES.map((s) => elbowBehind(body, frames[bottom], s))) * 100;
                return { pass: behind >= -2 && behind <= 12, measured: `elbows ${behind.toFixed(1)} cm behind the shoulders at the bottom` };
              },
            }
          : {
              id: "handles-height",
              label: "Handles finish between the ears and the shoulders",
              cue: config.cues.bottom,
              evaluate: ({ frames, bottom }) => {
                const over = Math.max(
                  ...SIDES.map((s) => anchorPoint(body, frames[bottom], `grip_${s}`).y - anchorPoint(body, frames[bottom], `shoulderTop_${s}`).y),
                );
                return { pass: over >= -0.02 && over <= 0.14, measured: `handles ${(over * 100).toFixed(1)} cm above the tops of the shoulders` };
              },
            },
        {
          id: "elbows-down",
          label: "Elbows drive down",
          cue: config.cues.pull,
          evaluate: ({ frames, bottom }) => {
            const below = Math.min(...SIDES.map((s) => elbowBelow(body, frames[bottom], s))) * 100;
            return { pass: below >= 2, measured: `elbows finish ${below.toFixed(0)} cm below the shoulders` };
          },
        },
        ...(config.cues.scapulae === undefined
          ? []
          : ([
        {
          id: "scapulae-down",
          label: "Shoulder blades pull down",
          cue: config.cues.scapulae!,
          evaluate: ({ angles, top, bottom }) => {
            const start = Math.max(deg(angles[top]["clavicle_L.elev"]), deg(angles[top]["clavicle_R.elev"]));
            const end = Math.max(deg(angles[bottom]["clavicle_L.elev"]), deg(angles[bottom]["clavicle_R.elev"]));
            return { pass: end <= start - 8, measured: `shoulder blades finish ${(start - end).toFixed(0)}° lower than at the top` };
          },
        },
            ] satisfies FormCheck[])),
        {
          id: "feet-flat",
          label: "Feet stay flat",
          cue: config.cues.setup,
          evaluate: (context) =>
            everyFrame(
              context,
              (frame) => Math.max(...SIDES.flatMap((s) => ["heel", "ballIn", "ballOut", "toe"].map((p) => Math.abs(anchorPoint(body, frame, `${p}_${s}`).y)))) * 1000,
              12,
              " mm off the floor",
            ),
        },
        controlledReturn(config.cues.lower),
      ];
      const sitting = { "root.y": seat.origin[1] + 0.09, "root.z": seatZ };
      return {
        hints: { start: { ...config.hints.up, ...sitting }, end: { ...config.hints.down, ...sitting } },
        goals: [
          ...plantBothFeet(body, 0.16, seatZ + 0.36, 0.1, 0, 80),
          ...sitOnSeat(body, seat.origin[1], seatZ, 0.006, 400),
          ...pads.map((p, i) => restOnPlane(body, `thighFront_${SIDES[i]}`, new Vector3(...p.origin), new Vector3(...p.normal), 50, 0.004)),
          ...torso,
          mirrored(body, 40),
          ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { style: config.style === "neutral" ? "neutral" : config.style, weight: 250, align: 16, wrist: 1 })),
          ({ angles: a, push }) => {
            for (const side of SIDES) push(36 * (a[`clavicle_${side}.elev`] - rad(clavicleRhythm(deg(a[`shoulder_${side}.elev`])))));
          },
          keepApart(
            body,
            SIDES.flatMap((side): [string, string][] => [
              [`forearm_${side}`, "chest"],
              [`upperarm_${side}`, "chest"],
              [`forearm_${side}`, "head"],
            ]),
          ),
          lockAngle(body, "lumbar.flex", chest ? 2 : -3, 20),
          lockAngle(body, "thoracic.flex", chest ? 2 : -3, 20),
          lockAngle(body, "neck.flex", 0, 6),
          ...SIDES.map((s) => lockAngle(body, `knee_${s}.flex`, 80, 10)),
        ],
        effort: true,
        steady: [(frame) => lean(body, frame)],
        keyGoals: {
          start: SIDES.map((s) => lockAngle(body, `elbow_${s}.flex`, 5, 40)),
          end: chest
            ? SIDES.map((s) => within(({ frame }) => elbowBehind(body, frame, s), 0.0, 0.08, 300))
            : SIDES.map((s) => within(({ frame }) => anchorPoint(body, frame, `grip_${s}`).y - anchorPoint(body, frame, `shoulderTop_${s}`).y, 0.0, 0.1, 400)),
        },
        stiffness: { default: 0.3, root: 0.3 },
        progress: chest ? (frame) => armTravel(body, frame) : (frame) => pull(frame) / 57.3,
        ground: "pelvisBottom",
        grasps,
        ...(plates ? { props: plates.props, propState: plates.states } : {}),
        loads: grasps.map((g) =>
          "plates" in config.load
            ? hornLoad(g, 1, pivots[g.side], hornAt(g.side), bindHandles[g.side], "hang")
            : leverLoad(g, config.load.stackShare, pivots[g.side], -1, "hang"),
        ),
        support: {
          kind: "seated",
          passive: ["hip", "knee", "ankle"],
          ...(pad ? { contacts: [{ kind: "rest" as const, anchors: ["chestFront", "sternum"], normal: [pad.normal[0], pad.normal[1], pad.normal[2]] as Vec3 }] } : {}),
        },
        required: [
          { label: "Seat", anchor: "pelvisBottom", part: `${id}.seat_pad` },
          { label: "Left thigh", anchor: "thighFront_L", part: `${id}.thigh_pad` },
          { label: "Right thigh", anchor: "thighFront_R", part: `${id}.thigh_pad` },
          ...(chest ? [{ label: "Chest pad", anchor: "chestFront", part: `${id}.chest_pad` }] : []),
          ...SIDES.flatMap((side) =>
            (["heel", "ballIn"] as const).map((part) => ({ label: `${side === "L" ? "Left" : "Right"} ${part}`, anchor: `${part}_${side}`, surfaceY: 0 })),
          ),
        ],
        checks,
        // The front pulldown's levers bring the handles back to the face before they drop, so the arm bends its elbow
        // and then lowers from the shoulder instead of doing both at once: that much travel needs the longer pull.
        tempo: chest ? { ...PULL_TEMPO, lower: 2, raise: 2.5 } : PULL_TEMPO,
        phaseLabels: PULL_PHASES,
        cameraHint: { view: "Angle", azimuthDeg: -35, elevationDeg: 12 },
      };
    },
  });
}
