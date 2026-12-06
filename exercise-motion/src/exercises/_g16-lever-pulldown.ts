import { Quaternion, Vector3 } from "three";
import { anchorPoint, clavicleRhythm, SIDES, type Body, type Frame, type PoseHints, type Side } from "../body";
import { everyFrame } from "../checks";
import type { Contact, ExerciseSpec, FormCheck } from "../exercise";
import { holdGrasp, type Grasp } from "../grasp";
import { handOnLever, hornLoad, leverLoad } from "../levers";
import { deg, rad, type Vec3 } from "../math";
import { hornPlates, machineSpec, type MachineInstance } from "../machines";
import { plantBothFeet, sitOnSeat } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, braceHandOnSurface, keepApart, lockAngle, mirrored, restOnPlane, within, type Goal } from "../solver";
import { elbowOutsideWrist, pelvisTilt, torsoLean } from "./_g16-pulldown-shared";
import { chestOnPad, controlledReturn, offPad, PULL_PHASES, PULL_TEMPO } from "./_rows";

interface ArmsState {
  pullDeg: number;
  pullDegL?: number;
  pullDegR?: number;
  thighPadOffset: number;
  seatOffset: number;
}
type Pulldown = (options: Partial<ArmsState> & { drive?: (frame: Frame) => Partial<ArmsState> }) => MachineInstance<ArmsState>;

/** How far an elbow finishes below its shoulder, in metres. */
/** The front pulldown's chest pad, from its face to its middle and from the midline to its side face. */
const PAD_HALF_DEPTH = 0.035;
const PAD_HALF_WIDTH = 0.14;

const elbowBelow = (body: Body, frame: Frame, side: Side) =>
  frame.pos[body.index[`shoulder_${side}`]].y - frame.pos[body.index[`elbow_${side}`]].y;

/** How far behind the shoulder (and so the torso's side) an elbow sits, in metres. */
const elbowBehind = (body: Body, frame: Frame, side: Side) =>
  frame.pos[body.index[`shoulder_${side}`]].z - frame.pos[body.index[`elbow_${side}`]].z;

/** How far an upper arm stands out from the torso's side seen from the front, in degrees. */
function flare(body: Body, frame: Frame, side: Side) {
  const shoulder = frame.pos[body.index[`shoulder_${side}`]];
  const elbow = frame.pos[body.index[`elbow_${side}`]];
  return deg(Math.atan2((side === "L" ? 1 : -1) * (elbow.x - shoulder.x), Math.hypot(shoulder.y - elbow.y, shoulder.z - elbow.z)));
}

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

/** A wide overhand grip: the arms in a "Y" overhead, the elbows out to the sides on the way down. */
export const LEANING_WIDE = {
  up: { ...LEANING_UP, "shoulder.plane": 35, "shoulder.elev": 145 },
  down: { ...LEANING_UP, "clavicle.elev": 2, "shoulder.elev": 50, "shoulder.plane": 20, "shoulder.twist": 5, "elbow.flex": 100, "forearm.pron": 80 },
};

/** The hooked neutral grips: palms in, elbows tucked in front of the body on the way down. */
export const LEANING_NEUTRAL = {
  up: { ...LEANING_UP, "shoulder.plane": 70, "shoulder.twist": 0, "forearm.pron": 10 },
  down: { ...LEANING_UP, "clavicle.elev": 2, "shoulder.elev": 30, "shoulder.plane": 0, "shoulder.twist": 0, "elbow.flex": 115, "forearm.pron": 10 },
};

/** Palms back on the inner ends of the bars: the elbows come down in front, then back past the ribs. */
export const LEANING_UNDERHAND = {
  up: { ...LEANING_UP, "shoulder.plane": 75, "shoulder.twist": -5, "forearm.pron": -70 },
  down: { ...LEANING_UP, "clavicle.elev": 2, "shoulder.elev": 25, "shoulder.plane": -40, "shoulder.twist": -5, "elbow.flex": 120, "forearm.pron": -80 },
};

const upper = new Vector3();
const fore = new Vector3();
const down = new Vector3();
const hand = new Vector3();
const relative = new Quaternion();
/**
 * How far an arm has travelled through the pull, as its elbow's bend, its upper arm's drop from overhead and its
 * wrist's turn from extended to flexed, in radians. The front pulldown's handles first come back toward the face, so
 * the lever's turn is nearly all elbow at the start and nearly all shoulder and wrist at the end; spacing the rep by the
 * arm's own travel keeps each of them from snapping through its share.
 */
function armTravel(body: Body, frame: Frame, side: Side) {
  const shoulder = frame.pos[body.index[`shoulder_${side}`]];
  const elbow = frame.pos[body.index[`elbow_${side}`]];
  upper.subVectors(elbow, shoulder).normalize();
  fore.subVectors(frame.pos[body.index[`wrist_${side}`]], elbow).normalize();
  down.set(0, -1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  relative.copy(frame.rot[body.index[`forearm_${side}`]]).invert().multiply(frame.rot[body.index[`wrist_${side}`]]);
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
  /**
   * `right`: the right arm pulls its lever alone and the left hand holds the machine's centre handle, the torso square
   * to the pad. Only on the chest-supported pulldown, whose centre handle is for this.
   */
  arms?: "both" | "right";
  thighPadOffset: number;
  seatOffset: number;
  hints: { up: PoseHints; down: PoseHints };
  /** Where the elbows finish behind the shoulders, metres, for grips that pull them back past the ribs. */
  elbowsBehind?: [number, number];
  cues: {
    setup: string;
    armsUp: string;
    pull: string;
    bottom: string;
    torso: string;
    /** Only where the catalog says to pull the shoulder blades down. */
    scapulae?: string;
    lower: string;
    /** "Allow your elbows to naturally flare outward ... during the initial portion" (overhand and wide). */
    flare?: string;
    /** "Keep your elbows tucked closer" (neutral). */
    tucked?: string;
    /** "Keep your torso in the same position" (single-arm). */
    square?: string;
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
  const pulled = (body: Body, grasp: Grasp) => {
    const turn = handOnLever(body, grasp, pivots[grasp.side], bindHandles[grasp.side]);
    return (frame: Frame) => deg(turn(frame));
  };
  const plated = "plates" in config.load;
  const chest = config.kind === "chest";
  const one = config.arms === "right";
  if (one && !chest) throw new Error(`${config.id}: a single-arm lever pulldown needs the chest-supported machine's centre handle`);
  const working: Side[] = one ? ["R"] : [...SIDES];
  return composeExercise({
    id: config.id,
    catalogId: config.catalogId,
    name: config.name,
    defaultLoadKg: config.defaultLoadKg,
    loadUnit: "plates" in config.load ? "perSide" : config.load.unit,
    ...(one ? { laterality: "unilateral" as const } : {}),
    machines: (body) => {
      const right = pulled(body, still.grasp("R", key("R")));
      if (one) return config.machine({ seatOffset: config.seatOffset, thighPadOffset: config.thighPadOffset, drive: (frame) => ({ pullDegL: 0, pullDegR: right(frame) }) });
      const left = pulled(body, still.grasp("L", key("L")));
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
      const grasps = working.map((side) => ({ ...machine.grasp(side, key(side)), ...(chest ? { orient: false } : {}) }));
      // "Holding the torso pad": the free palm flat on the pad's left side. The centre handle, the catalog's other
      // example, sits in front of the pad at shoulder height, so the arm reaching it would pass through the pad's top.
      const sidePad = pad
        ? {
            origin: new Vector3(...pad.origin).addScaledVector(padNormal!, -PAD_HALF_DEPTH).add(new Vector3(PAD_HALF_WIDTH, 0, 0)).toArray() as Vec3,
            normal: [1, 0, 0] as Vec3,
            up: pad.up,
          }
        : null;
      const pull = pulled(body, grasps[0]);
      const plates = plated ? hornPlates(machine as MachineInstance<ArmsState>, config.defaultLoadKg) : null;
      const points = machineSpec(id).anchors.points ?? {};
      const hornAt = (side: Side) => still.pointAt(points[`horn_${side}`].pos as Vec3, points[`horn_${side}`].node);
      const seatZ = seat.origin[2] + (chest ? 0.0 : 0.02);
      const torso: Goal[] = chest
        ? [within(({ frame }) => offPad(body, frame, "chestFront", padOrigin!, padNormal!) / 100, -0.015, 0.003, 2000)]
        : [({ frame, push }) => push(300 * rad(Math.max(0, 7 - torsoLean(body, frame)) + Math.max(0, torsoLean(body, frame) - 17)))];
      const checks = leverChecks(config, body, working, chest, padOrigin, padNormal);
      const sitting = { "root.y": seat.origin[1] + 0.09, "root.z": seatZ };
      const goals: Goal[] = [
        ...plantBothFeet(body, 0.16, seatZ + 0.36, 0.1, 0, 80),
        ...sitOnSeat(body, seat.origin[1], seatZ, 0.006, 400),
        ...pads.map((p, i) => restOnPlane(body, `thighFront_${SIDES[i]}`, new Vector3(...p.origin), new Vector3(...p.normal), 50, 0.004)),
        ...torso,
        ...(one ? [] : [mirrored(body, 40)]),
        // The hooked neutral grips run forward and down from the bar: the palm facing in says how the hand sits, not a
        // thumb direction along them. On the straight bars a firm palm goal bends the wrists under the load.
        ...grasps.flatMap((g) =>
          holdGrasp(body, g, ctx.live, { ...(config.style === "neutral" ? { palm: 12 } : { style: config.style, palm: 6 }), weight: 250, align: 16, wrist: 1 }),
        ),
        ...(one ? braceHandOnSurface(body, "L", sidePad!, new Vector3(...sidePad!.origin), new Vector3(0, 0.3, 1), 150) : []),
        ({ angles: a, push }) => {
          for (const side of SIDES) push(36 * (a[`clavicle_${side}.elev`] - rad(clavicleRhythm(deg(a[`shoulder_${side}.elev`])))));
        },
        keepApart(
          body,
          working.flatMap((side): [string, string][] => [
            [`forearm_${side}`, "chest"],
            [`upperarm_${side}`, "chest"],
            [`forearm_${side}`, "head"],
          ]),
        ),
        lockAngle(body, "lumbar.flex", chest ? 2 : -3, 30),
        lockAngle(body, "thoracic.flex", chest ? 2 : -3, 30),
        lockAngle(body, "neck.flex", 0, 6),
        lockAngle(body, "neck.bend", 0, 20),
        lockAngle(body, "neck.twist", 0, 20),
        ...SIDES.map((s) => lockAngle(body, `knee_${s}.flex`, 80, 10)),
        ...(config.cues.tucked ? working.map((side) => within(({ frame }) => elbowOutsideWrist(body, frame, side), -0.04, 0.06, 200)) : []),
        ...(one
          ? [
              ...["lumbar", "thoracic"].flatMap((spine) => [lockAngle(body, `${spine}.bend`, 0, 120), lockAngle(body, `${spine}.twist`, 0, 120)]),
              angleWithin(body, "clavicle_L.prot", -10, 5, 60),
              keepApart(body, [["upperarm_L", "chest"], ["forearm_L", "chest"]]),
            ]
          : []),
      ];
      const endGoals: Goal[] = chest
        ? working.map((s) => within(({ frame }) => elbowBehind(body, frame, s), 0.0, 0.08, 300))
        : [
            ...working.map((s) =>
              within(({ frame }) => anchorPoint(body, frame, `grip_${s}`).y - anchorPoint(body, frame, `shoulderTop_${s}`).y, 0.0, 0.1, 400),
            ),
            ...(config.elbowsBehind ? working.map((s) => within(({ frame }) => elbowBehind(body, frame, s), config.elbowsBehind![0], config.elbowsBehind![1], 300)) : []),
          ];
      const contacts: Contact[] = [];
      if (pad) contacts.push({ kind: "rest", anchors: ["chestFront", "sternum"], normal: [pad.normal[0], pad.normal[1], pad.normal[2]] });
      // The free hand on the pad steadies the trunk against the one-sided pull.
      if (one) contacts.push({ kind: "rest", anchors: ["palm_L"], normal: [1, 0, 0] });
      return {
        hints: { start: { ...config.hints.up, ...sitting }, end: { ...config.hints.down, ...sitting } },
        goals,
        effort: true,
        steady: [
          (frame) => rad(torsoLean(body, frame)),
          (frame) => rad(pelvisTilt(body, frame)),
          // One arm pulling on one side slides the chest across the pad unless it is held where it rests.
          ...(one ? [(frame: Frame) => 3 * anchorPoint(body, frame, "chestFront").x, (frame: Frame) => 3 * anchorPoint(body, frame, "chestFront").y] : []),
        ],
        keyGoals: {
          start: working.map((s) => lockAngle(body, `elbow_${s}.flex`, 5, 40)),
          end: endGoals,
        },
        stiffness: { default: 0.3, root: 0.3 },
        progress: chest ? (frame) => armTravel(body, frame, working[0]) : (frame) => pull(frame) / 57.3,
        ground: "pelvisBottom",
        grasps,
        ...(one ? { grips: { L: "open" as const, R: grasps[0].grip } } : {}),
        ...(plates ? { props: plates.props, propState: plates.states } : {}),
        loads: grasps.map((g) =>
          "plates" in config.load
            ? hornLoad(g, 1, pivots[g.side], hornAt(g.side), bindHandles[g.side], "hang")
            : leverLoad(g, config.load.stackShare, pivots[g.side], -1, "hang"),
        ),
        support: {
          kind: "seated",
          passive: ["hip", "knee", "ankle"],
          ...(contacts.length ? { contacts } : {}),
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

function leverChecks(config: LeverPulldownConfig, body: Body, working: Side[], chest: boolean, padOrigin: Vector3 | null, padNormal: Vector3 | null) {
  const { cues } = config;
  const maxOf = (angles: Record<string, number>, key: string) => Math.max(...working.map((s) => deg(angles[key.replace("#", s)])));
  const checks: FormCheck[] = [
    chest
      ? chestOnPad(cues.torso, padOrigin!, padNormal!)
      : {
          id: "lean",
          label: "Slight backward lean, held",
          cue: cues.torso,
          evaluate: (context) =>
            everyFrame(context, (frame) => Math.max(0, 6 - torsoLean(body, frame), torsoLean(body, frame) - 18), 0, "° outside a slight backward lean"),
        },
    {
      id: "arms-up",
      label: working.length === 1 ? "Arm overhead, elbow straight" : "Arms overhead, elbows straight",
      cue: cues.armsUp,
      evaluate: ({ angles, top }) => {
        const elbow = maxOf(angles[top], "elbow_#.flex");
        return { pass: elbow <= 15, measured: `elbows ${elbow.toFixed(0)}° at the top` };
      },
    },
    chest || config.elbowsBehind
      ? {
          id: "elbows-behind",
          label: "Elbows finish level with or behind the torso",
          cue: cues.bottom,
          evaluate: ({ frames, bottom }) => {
            const behind = Math.min(...working.map((s) => elbowBehind(body, frames[bottom], s))) * 100;
            return { pass: behind >= -2 && behind <= 12, measured: `elbows ${behind.toFixed(1)} cm behind the shoulders at the bottom` };
          },
        }
      : {
          id: "handles-height",
          label: "Handles finish between the ears and the shoulders",
          cue: cues.bottom,
          evaluate: ({ frames, bottom }) => {
            const over = Math.max(
              ...working.map((s) => anchorPoint(body, frames[bottom], `grip_${s}`).y - anchorPoint(body, frames[bottom], `shoulderTop_${s}`).y),
            );
            return { pass: over >= -0.02 && over <= 0.14, measured: `handles ${(over * 100).toFixed(1)} cm above the tops of the shoulders` };
          },
        },
    {
      id: "elbows-down",
      label: "Elbows drive down",
      cue: cues.pull,
      evaluate: ({ frames, bottom }) => {
        const below = Math.min(...working.map((s) => elbowBelow(body, frames[bottom], s))) * 100;
        return { pass: below >= 2, measured: `elbows finish ${below.toFixed(0)} cm below the shoulders` };
      },
    },
    {
      id: "feet-flat",
      label: "Feet stay flat",
      cue: cues.setup,
      evaluate: (context) =>
        everyFrame(
          context,
          (frame) => Math.max(...SIDES.flatMap((s) => ["heel", "ballIn", "ballOut", "toe"].map((p) => Math.abs(anchorPoint(body, frame, `${p}_${s}`).y)))) * 1000,
          12,
          " mm off the floor",
        ),
    },
    controlledReturn(cues.lower),
  ];
  if (cues.scapulae)
    checks.push({
      id: "scapulae-down",
      label: "Shoulder blades pull down",
      cue: cues.scapulae,
      evaluate: ({ angles, top, bottom }) => {
        const start = maxOf(angles[top], "clavicle_#.elev");
        const end = maxOf(angles[bottom], "clavicle_#.elev");
        return { pass: end <= start - 8, measured: `shoulder blades finish ${(start - end).toFixed(0)}° lower than at the top` };
      },
    });
  if (cues.flare)
    checks.push({
      id: "elbows-flare",
      label: "Elbows flare out early in the pull",
      cue: cues.flare,
      evaluate: ({ frames, top, bottom }) => {
        let most = 0;
        for (let i = top; i <= top + Math.round((bottom - top) / 3); i++) most = Math.max(most, Math.min(...working.map((s) => flare(body, frames[i], s))));
        // 20°: on the shoulder-width overhand handles the elbows come 23–24° off the torso's sides early in the pull,
        // the wide handles past 30°.
        return { pass: most >= 20, measured: `elbows flare ${most.toFixed(0)}° in the first third of the pull` };
      },
    });
  if (cues.tucked)
    checks.push({
      id: "elbows-tucked",
      label: "Elbows tucked over the wrists",
      cue: cues.tucked,
      evaluate: (context) =>
        everyFrame(context, (frame) => Math.max(...working.map((side) => elbowOutsideWrist(body, frame, side))) * 100, 8, " cm of elbow outside the wrist"),
    });
  if (cues.square)
    checks.push({
      id: "torso-square",
      label: "Torso doesn't turn with the arm",
      cue: cues.square,
      evaluate: (context) =>
        everyFrame(context, (_frame, angles) => Math.abs(deg(angles["thoracic.twist"] + angles["lumbar.twist"])), 6, "° of trunk twist"),
    });
  return checks;
}
