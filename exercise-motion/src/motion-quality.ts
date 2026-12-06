import { Euler, Quaternion, Vector3 } from "three";
import { anchorPoint, clavicleRhythm, makePose, sideSign, SIDES, type Body, type Frame, type Side } from "./body";
import { compileParts, signedDistance } from "./equipment";
import type { Kinematics, RuleWaiver, Sequence } from "./exercise";
import { isReleased } from "./release";
import { CYLINDER_GRIPS, graspHandleAt, gripCenter } from "./grasp";
import { hintedMotions } from "./effort";
import { limbSweep, onSweep } from "./limb-path";
import { deg, quatFromRotVec } from "./math";
import { limbOf, requiredAt } from "./schedule";
import { sceneReadings } from "./scene-quality";
import type { Issue } from "./validate";

/**
 * How a rep moves and holds itself, beyond what clips: a joint that turns back inside a phase, a part that should
 * stay still and drifts, a one-frame twitch, a load that wanders, two sides that take different paths, and the
 * postures nobody would hold under load (a shrug, a cocked wrist, a tilted head, a twisted trunk). Every default
 * here was measured against the six audits in `docs/audit/`: each rule flags what they call a defect and passes
 * what they call fine. An exercise that breaks one on purpose waives it by name, with the reason (`Built.waivers`).
 */

export const QUALITY_RULES = [
  "reversal",
  "drift",
  "spike",
  "load-path",
  "asymmetric-path",
  "shrug",
  "wrist-bent",
  "neck-off",
  "trunk-twist",
  "elbow-flare",
  "knee-line",
  "toe-out",
  "heel-lift",
  "grip-slide",
  "grip-place",
  "equipment-overlap",
  "prop-floor",
  "seat-place",
  "stance-width",
  "cable-short",
  "framing",
] as const;
export type QualityRule = (typeof QUALITY_RULES)[number];

/** What the validator needs to know about the exercise beyond the rep itself. */
export interface QualityContext {
  /** The catalog entry's primary and secondary joint actions: the motions the exercise is for. */
  actions: string[];
  /** The catalog's instructions, read for the cues some rules apply only under (tucked elbows, a stance width). */
  instructions: string;
  /** The spec's key-pose hints, whose differences say what the author meant to move. */
  hints: { start: Record<string, number>; end: Record<string, number>; waypoints?: Record<string, number>[] };
  waivers?: RuleWaiver[];
}

/** Thresholds, each set between what the audits measured on reps they call fine and on the ones they call defects. */
export const QUALITY_LIMITS = {
  /** Degrees a joint may turn back against its phase's direction, and the share of its travel in the phase. */
  reversal: 5,
  reversalShare: 0.25,
  /** The same for the forearm and wrist, which follow the hand round its handle and wobble more before it shows. */
  reversalHand: 8,
  /** Metres the pelvis's path may turn back inside a phase. */
  reversalPath: 0.03,
  /** Degrees an upper arm or thigh may leave the plane of its own sweep inside a phase. */
  sweep: 15,
  /** Degrees the head and the pelvis may turn, and a limb joint the exercise doesn't work may wander, over the rep. */
  drift: 8,
  driftLimb: 10,
  /** Degrees a collarbone the exercise doesn't work may glide forward and back, or ride above its rhythm. */
  driftGirdle: 15,
  /** Metres the pelvis or the head may travel when nothing the exercise works moves them. */
  driftPath: 0.03,
  /** A frame this far off the line through its neighbours, in degrees, and this many times the phase's own wobble. */
  spike: 1.5,
  spikeRatio: 6,
  /** Metres a load may turn back along its travel inside a phase. */
  loadPath: 0.015,
  /** Metres the two sides of a two-sided lift may differ, mirrored. */
  asymmetry: 0.04,
  /** Degrees a collarbone may sit above where scapulohumeral rhythm puts it for its arm. */
  shrug: 12,
  /** Degrees a wrist may bend and deviate while its hand carries the load, and while it only braces or hangs. */
  wristFlex: 25,
  wristDev: 15,
  freeWristFlex: 45,
  freeWristDev: 30,
  /** Degrees the head may bow, tip back, tilt and turn against the thorax. */
  neckFlex: 20,
  neckExtension: 12,
  neckBend: 8,
  neckTwist: 8,
  /** Degrees a two-sided lift may twist and side-bend the trunk, and turn the pelvis away from square. */
  trunkTwist: 10,
  trunkBend: 5,
  pelvisYaw: 10,
  /** The same with one foot ahead of the other, which turns the hips with it. */
  pelvisYawStaggered: 20,
  /** Degrees either spinal segment may side-bend, which an S-bend hides from the sum. */
  segmentBend: 10,
  /** Degrees an upper arm may flare from the trunk, seen from in front, where the instructions tuck the elbows. */
  elbowFlare: 45,
  /** Metres a bent knee may sit inside or outside the plane of its hip, ankle and foot. */
  kneeCave: 0.03,
  kneeBow: 0.06,
  /** Degrees a foot may turn out from the pelvis's forward line. */
  toeOut: 30,
  /** Metres a flat-planted foot's sole may tilt off its surface, heel against toes. */
  footTilt: 0.01,
  /** Metres a hand may slide along its handle, and sit from where the spec asked. */
  gripSlide: 0.012,
  gripPlace: 0.02,
  /** Share of a seat's length and width, about its centre, the pelvis has to sit within. */
  seatCentre: 0.6,
  /** Metres of cable a station needs between its pulley and the attachment's eye. */
  cableLength: 0.15,
};

type Limits = typeof QUALITY_LIMITS;

/** What each catalog joint action works, as `joint.motion` keys without a side; `root.*` is the pelvis. */
const ACTION_KEYS: Record<string, string[]> = {
  "Hip Extension": ["hip.flex"],
  "Hip Flexion": ["hip.flex"],
  "Hip Abduction": ["hip.abd"],
  "Hip Adduction": ["hip.abd"],
  "Hip External Rotation": ["hip.rot"],
  "Hip Internal Rotation": ["hip.rot"],
  "Knee Extension": ["knee.flex"],
  "Knee Flexion": ["knee.flex"],
  "Ankle Plantarflexion": ["ankle.dorsi", "toes.ext"],
  "Ankle Dorsiflexion": ["ankle.dorsi", "toes.ext"],
  "Ankle Eversion": ["ankle.inv"],
  "Elbow Extension": ["elbow.flex"],
  "Elbow Flexion": ["elbow.flex"],
  "Shoulder Flexion": ["shoulder.elev", "shoulder.plane"],
  "Shoulder Extension": ["shoulder.elev", "shoulder.plane"],
  "Shoulder Abduction": ["shoulder.elev", "shoulder.plane"],
  "Shoulder Adduction": ["shoulder.elev", "shoulder.plane"],
  // The blades glide round the ribs as the arm sweeps across the body, and a downward rotation draws them down and back.
  "Shoulder Horizontal Flexion": ["shoulder.elev", "shoulder.plane", "clavicle.prot"],
  "Shoulder Horizontal Extension": ["shoulder.elev", "shoulder.plane", "clavicle.prot"],
  "Shoulder External Rotation": ["shoulder.twist"],
  "Shoulder Internal Rotation": ["shoulder.twist"],
  "Shoulder Girdle Retraction (AKA Scapular Retraction)": ["clavicle.prot"],
  "Scapular Protraction": ["clavicle.prot"],
  "Shoulder Girdle Elevation": ["clavicle.elev"],
  "Shoulder Girdle Depression": ["clavicle.elev"],
  "Scapular Upward Rotation": [],
  "Scapular Downward Rotation": ["clavicle.prot", "clavicle.elev"],
  "Trunk Extension": ["lumbar.flex", "thoracic.flex", "root.pitch"],
  "Trunk Flexion": ["lumbar.flex", "thoracic.flex", "root.pitch"],
  "Trunk Rotation": ["lumbar.twist", "thoracic.twist", "root.yaw"],
  "Trunk Side Bending (AKA Lateral Flexion)": ["lumbar.bend", "thoracic.bend", "root.roll"],
  "Wrist Flexion": ["wrist.flex"],
  "Wrist Extension": ["wrist.flex"],
  "Wrist Adduction (Ulnar Deviation)": ["wrist.dev"],
  "Wrist Abduction (Radial Deviation)": ["wrist.dev"],
  "Forearm (Radioulnar) Pronation": ["forearm.pron"],
  "Forearm (Radioulnar) Supination": ["forearm.pron"],
  "Neck Flexion": ["neck.flex"],
  "Neck Extension": ["neck.flex"],
  "Neck Side Bending (AKA Lateral Flexion)": ["neck.bend"],
  Gripping: [],
  "Shoulder Stabilization": [],
  "Intraabdominal Compression": [],
};

const LIMB = /^(clavicle|shoulder|elbow|forearm|wrist|hip|knee|ankle|toes)$/;
const LEG = /^(hip|knee|ankle|toes)_/;
const sideOf = (key: string): Side | null => (/_L\./.test(key) ? "L" : /_R\./.test(key) ? "R" : null);

/** One measured thing, at its worst over the rep, and the frames past its limit. */
export interface QualityFinding {
  rule: QualityRule;
  key: string;
  value: number;
  limit: number;
  frames: number[];
  title: string;
  detail: string;
}

class Findings {
  private readonly byKey = new Map<
    string,
    QualityFinding & { excess: number; make: (value: number) => { title: string; detail: string } }
  >();

  /** One reading against its limit; the finding keeps the reading furthest past its limit, and every frame past it. */
  note(
    rule: QualityRule,
    key: string,
    frame: number | number[],
    value: number,
    limit: number,
    make: (value: number) => { title: string; detail: string },
  ) {
    const id = `${rule}|${key}`;
    let entry = this.byKey.get(id);
    if (!entry)
      this.byKey.set(id, (entry = { rule, key, value, limit, excess: -Infinity, frames: [], title: "", detail: "", make }));
    if (value - limit > entry.excess) {
      entry.excess = value - limit;
      entry.value = value;
      entry.limit = limit;
    }
    if (value > limit) for (const f of Array.isArray(frame) ? frame : [frame]) entry.frames.push(f);
  }

  all(): QualityFinding[] {
    return [...this.byKey.values()].map(({ make, excess: _excess, ...entry }) => ({
      ...entry,
      frames: [...new Set(entry.frames)].sort((a, b) => a - b),
      ...make(entry.value),
    }));
  }
}

const pretty = (id: string) =>
  id
    .replace(/_L\b/, " (left)")
    .replace(/_R\b/, " (right)")
    .replace(/_L\./, " (left) ")
    .replace(/_R\./, " (right) ")
    .replace(/([a-z])([A-Z])/g, "$1 $2");
const cm = (metres: number) => `${(metres * 100).toFixed(1)} cm`;
const dg = (degrees: number) => `${degrees.toFixed(0)}°`;

/** The smaller of the largest rise and the largest fall along a series: how far it turns back, whichever way it goes. */
export function turnBack(series: ArrayLike<number>, from = 0, to = series.length - 1) {
  let low = series[from];
  let high = series[from];
  let rise = 0;
  let fall = 0;
  for (let i = from + 1; i <= to; i++) {
    const v = series[i];
    rise = Math.max(rise, v - low);
    fall = Math.max(fall, high - v);
    low = Math.min(low, v);
    high = Math.max(high, v);
  }
  return { back: Math.min(rise, fall), range: high - low };
}

/** Keeps an angle series in degrees continuous across ±180°. */
function unwrap(series: number[]) {
  for (let i = 1; i < series.length; i++) {
    while (series[i] - series[i - 1] > 180) series[i] -= 360;
    while (series[i] - series[i - 1] < -180) series[i] += 360;
  }
  return series;
}

function median(values: number[]) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[sorted.length >> 1];
}

const euler = new Euler();
const quat = new Quaternion();

/**
 * The pelvis's lean forward, turn left and roll right since the first frame, in its own axes and in degrees. Taken
 * against the start, so a lifter face down (pitched 90°, where yaw and roll are one axis) still reads cleanly.
 */
function rootTurns(poses: ArrayLike<number>[]) {
  const first = quatFromRotVec(poses[0][3], poses[0][4], poses[0][5], new Quaternion()).invert();
  return poses.map((pose) => {
    quatFromRotVec(pose[3], pose[4], pose[5], quat).premultiply(first);
    euler.setFromQuaternion(quat, "YXZ");
    return { pitch: deg(euler.x), yaw: deg(euler.y), roll: deg(euler.z) };
  });
}

const across = new Vector3();
/**
 * The way the pelvis faces in the room, in degrees: the heading of the line through its hips, which pitching about
 * that line never tilts, so a lifter hinged face down past vertical reads as square as one standing. Null when the
 * pelvis has rolled onto its side, where the line stands too upright to have a heading.
 */
function pelvisHeading(pose: ArrayLike<number>) {
  across.set(1, 0, 0).applyQuaternion(quatFromRotVec(pose[3], pose[4], pose[5], quat));
  return Math.hypot(across.x, across.z) < 0.5 ? null : deg(Math.atan2(-across.z, across.x));
}

/** A vector in a joint's own frame. */
const local = (frame: Frame, joint: number, world: Vector3, out = new Vector3()) =>
  out.copy(world).applyQuaternion(quat.copy(frame.rot[joint]).invert());

interface Rep {
  body: Body;
  sequence: Sequence;
  kin: Kinematics;
  count: number;
  /** Each angle key's series, in degrees. */
  angle: Map<string, number[]>;
  root: { pitch: number[]; yaw: number[]; roll: number[] };
  moving: { from: number; to: number; name: string }[];
  /** Exercise-worked keys (`hip_L.flex`, `lumbar.flex`, `root.pitch`), and keys the spec's hints move. */
  worked: Set<string>;
  hinted: Set<string>;
  /** Sides whose limbs the exercise works: one for a one-armed or one-legged lift. */
  sides: Side[];
  actions: Set<string>;
  bilateral: boolean;
}

function prepare(body: Body, sequence: Sequence, kin: Kinematics, context: QualityContext): Rep {
  const count = sequence.poses.length;
  const angle = new Map<string, number[]>();
  for (const key of Object.keys(kin.angles[0])) {
    const series = kin.angles.map((a) => deg(a[key]));
    angle.set(key, /\.(plane|twist)$/.test(key) ? unwrap(series) : series);
  }
  const turns = rootTurns(sequence.poses);
  const root = {
    pitch: unwrap(turns.map((t) => t.pitch)),
    yaw: unwrap(turns.map((t) => t.yaw)),
    roll: unwrap(turns.map((t) => t.roll)),
  };

  for (const action of context.actions)
    if (!(action in ACTION_KEYS)) throw new Error(`${sequence.id}: catalog joint action "${action}" has no entry in ACTION_KEYS`);
  const laterality = sequence.laterality ?? "bilateral";
  // The pelvis's place is hinted in metres, so it moves once it changes by more than the 3 cm it may drift: read
  // against the 5° the angles use, no hint ever moved it, and a pull-up's body counted as travelling 75 cm unasked.
  const hinted = hintedMotions(context.hints);
  const hintedSides = new Set([...hinted].map(sideOf).filter((side): side is Side => side !== null));
  const sides: Side[] = laterality === "unilateral" && hintedSides.size === 1 ? [...hintedSides] : [...SIDES];
  const worked = new Set<string>();
  for (const action of context.actions)
    for (const key of ACTION_KEYS[action]) {
      const joint = key.split(".")[0];
      if (LIMB.test(joint)) for (const side of sides) worked.add(key.replace(".", `_${side}.`));
      else worked.add(key);
    }
  return {
    body,
    sequence,
    kin,
    count,
    angle,
    root,
    moving: sequence.phases.filter((phase) => phase.name === "lower" || phase.name === "raise"),
    worked,
    hinted,
    sides,
    actions: new Set(context.actions),
    bilateral: laterality === "bilateral",
  };
}

/** True when a leg moves as part of the exercise: anything it works or the hints move, from the hip down. */
const legMoves = (rep: Rep, side: Side) =>
  [...rep.worked, ...rep.hinted].some((key) => LEG.test(key) && sideOf(key) === side);
const anyLegMoves = (rep: Rep) => SIDES.some((side) => legMoves(rep, side));
const trunkWorked = (rep: Rep) => rep.worked.has("lumbar.flex") || rep.hinted.has("root.pitch");

/** The shoulder's elevation and plane are ill-defined where the arm hangs, and its other angles where it points along an axis. */
const SHOULDER_DERIVED = /^shoulder_[LR]\.(flex|abd)$/;
/** A ball joint's own angles, read for turning back as the limb's sweep instead. */
const BALL_ANGLE = /^(shoulder_[LR]\.(elev|plane|flex|abd|twist)|hip_[LR]\.(flex|abd|rot))$/;

/**
 * The joints of each limb that is off the ground at some frame of `from`..`to`: a leg stepping through or an arm
 * reaching for its next hold folds and unfolds to clear the floor, which is no joint changing its mind. A limb is its
 * touches' anchors' joints up to the trunk, and it is off the ground while none of its touches is down.
 */
function swingingJoints(body: Body, sequence: Sequence, from: number, to: number): Set<string> {
  const limbs = new Map<string, { joints: Set<string>; touches: [number, number][][] }>();
  for (const touch of sequence.touches ?? []) {
    for (const contact of touch.required) {
      const joints = limbOf(body, contact.anchor);
      const top = joints.at(-1);
      if (!top) continue;
      const limb = limbs.get(top) ?? { joints: new Set<string>(), touches: [] };
      joints.forEach((joint) => limb.joints.add(joint));
      if (!limb.touches.includes(touch.down)) limb.touches.push(touch.down);
      limbs.set(top, limb);
    }
  }
  const out = new Set<string>();
  for (const { joints, touches } of limbs.values())
    for (let f = from; f <= to; f++)
      if (!touches.some((down) => down.some(([a, b]) => f >= a && f <= b))) {
        joints.forEach((joint) => out.add(joint));
        break;
      }
  return out;
}

function motionShape(rep: Rep, out: Findings, limits: Limits) {
  const { body, kin, sequence } = rep;
  // A joint turning back inside a phase.
  for (const phase of rep.moving) {
    const frames = [phase.from, phase.to];
    const swinging = swingingJoints(body, sequence, phase.from, phase.to);
    for (const [key, series] of rep.angle) {
      if (BALL_ANGLE.test(key) || swinging.has(key.split(".")[0])) continue;
      const { back, range } = turnBack(series, phase.from, phase.to);
      const floor = /^(forearm|wrist)_/.test(key) ? limits.reversalHand : limits.reversal;
      out.note("reversal", key, frames, back, Math.max(floor, limits.reversalShare * range), (worst) => ({
        title: `${pretty(key.split(".")[0])} turns back mid-${phase.name}`,
        detail: `${key.split(".")[1]} reverses ${dg(worst)} inside one phase of the rep (${phase.name}, frames ${phase.from}-${phase.to})`,
      }));
    }
    for (const axis of ["pitch", "yaw", "roll"] as const) {
      const { back, range } = turnBack(rep.root[axis], phase.from, phase.to);
      out.note("reversal", `root.${axis}`, frames, back, Math.max(limits.reversal, limits.reversalShare * range), (worst) => ({
        title: `Pelvis ${axis === "pitch" ? "rocks" : axis === "yaw" ? "turns" : "rolls"} back and forth mid-${phase.name}`,
        detail: `its ${axis} reverses ${dg(worst)} inside one phase`,
      }));
    }
    // The pelvis's path in the room, in cm.
    const pelvis = Array.from({ length: phase.to - phase.from + 1 }, (_, i) => kin.frames[phase.from + i].pos[0]);
    for (const axis of ["x", "y", "z"] as const) {
      const { back } = turnBack(pelvis.map((p) => p[axis]));
      out.note("reversal", `pelvis.${axis}`, frames, back, limits.reversalPath, (worst) => ({
        title: `Pelvis doubles back mid-${phase.name}`,
        detail: `its path turns back ${cm(worst)} ${axis === "x" ? "side to side" : axis === "y" ? "up and down" : "front to back"} inside one phase`,
      }));
    }
    // An upper arm against the trunk and a thigh against the pelvis, read as a viewer sees them (`limbSweep`): how far
    // along the great circle through its start and end it has swung, how far it has rolled about its own length
    // beyond what swinging turns it, and how far off the circle it sits. A ball joint's own angles mix as the limb
    // travels: a seated chest press's elevation dips 13° mid-lower while the elbow stays 13 cm below the shoulder.
    // A joint turning about one axis keeps the limb on its circle, whatever arc it draws; the elbows flaring wide
    // mid-press, or an arm sweeping behind the body on the way up, leave it.
    for (const side of SIDES)
      for (const [limb, joint, frameOf] of [
        ["upper arm", "shoulder", body.index.thoracic],
        ["thigh", "hip", 0],
      ] as const) {
        const ball = `${joint}_${side}`;
        if (swinging.has(ball)) continue;
        const turns = Array.from({ length: phase.to - phase.from + 1 }, (_, i) => {
          const frame = kin.frames[phase.from + i];
          return quat.copy(frame.rot[frameOf]).invert().multiply(frame.rot[body.index[ball]]).clone();
        });
        const sweep = limbSweep(turns);
        const read = turns.map((turn) => onSweep(sweep, turn, { swing: 0, off: 0, roll: 0 }));
        const name = `${pretty(`${limb.replace(" ", "_")}_${side}`).replace("_", " ")}`;
        for (const [motion, verb] of [
          ["swing", "swings back"],
          ["roll", "rolls back"],
        ] as const) {
          const { back, range } = turnBack(unwrap(read.map((r) => deg(r[motion]))));
          out.note("reversal", `${ball}.${motion}`, frames, back, Math.max(limits.reversal, limits.reversalShare * range), (worst) => ({
            title: `${name} turns back mid-${phase.name}`,
            detail: `it ${verb} ${dg(worst)} ${motion === "swing" ? "along its own path" : "about its own length"} inside one phase`,
          }));
        }
        if (!sweep.swept) continue;
        const off = Math.max(...read.map((r) => Math.abs(deg(r.off))));
        out.note("reversal", `${joint === "shoulder" ? "elbow" : "knee"}_${side}.sweep`, frames, off, limits.sweep, (worst) => ({
          title: `${name} swings out of its sweep mid-${phase.name}`,
          detail: `it leaves the plane it moves in by ${dg(worst)} and comes back inside one phase`,
        }));
      }
  }

  // A one-frame twitch: a frame off the line through its neighbours, against how much the phase itself wobbles.
  for (const phase of sequence.phases) {
    if (phase.to - phase.from < 4) continue;
    for (const [key, series] of [...rep.angle, ["root.pitch", rep.root.pitch] as const, ["root.yaw", rep.root.yaw] as const]) {
      if (SHOULDER_DERIVED.test(key) || key.endsWith(".plane")) continue;
      const off: number[] = [];
      for (let f = phase.from + 1; f < phase.to; f++) off.push(Math.abs(series[f] - (series[f - 1] + series[f + 1]) / 2));
      const scale = median(off);
      const limit = Math.max(limits.spike, limits.spikeRatio * scale);
      off.forEach((value, i) => {
        out.note("spike", key, phase.from + 1 + i, value, limit, (worst) => ({
          title: `${pretty(key.split(".")[0])} twitches for a frame`,
          detail: `${key.split(".")[1]} jumps ${worst.toFixed(1)}° off its own path for one frame`,
        }));
      });
    }
  }

  // Parts that should stay still: every motion the exercise neither works nor the hints move.
  const still = (key: string) => {
    if (rep.worked.has(key) || rep.hinted.has(key)) return false;
    const side = sideOf(key);
    if (side && LEG.test(key) && legMoves(rep, side)) return false;
    return true;
  };
  // The wrist and forearm follow the hand on its handle, so they answer to wrist-bent and reversal rather than here.
  for (const [key, series] of rep.angle) {
    if (/^(shoulder|wrist|forearm)_/.test(key) || !still(key)) continue;
    let values = series;
    if (key.startsWith("clavicle_") && key.endsWith(".elev")) {
      const arm = rep.angle.get(`shoulder_${sideOf(key)}.elev`)!;
      values = series.map((value, f) => value - clavicleRhythm(arm[f]));
    }
    const range = Math.max(...values) - Math.min(...values);
    const limit = key.startsWith("clavicle_") ? limits.driftGirdle : sideOf(key) ? limits.driftLimb : limits.drift;
    out.note("drift", key, [0, rep.count - 1], range, limit, (worst) => ({
      title: `${pretty(key.split(".")[0])} moves in an exercise that doesn't work it`,
      detail: `${key.split(".")[1]} wanders ${dg(worst)} over the rep`,
    }));
  }
  // An arm the exercise doesn't move, by its direction (its angles are singular where it hangs), against the trunk
  // or plumb in the room, whichever holds it stiller: a weight hanging from a leaning lifter stays plumb.
  for (const side of SIDES) {
    if (["elev", "plane", "twist"].some((motion) => !still(`shoulder_${side}.${motion}`))) continue;
    const thorax = body.index.thoracic;
    const world = kin.frames.map((frame) =>
      frame.pos[body.index[`elbow_${side}`]].clone().sub(frame.pos[body.index[`shoulder_${side}`]]).normalize(),
    );
    const spreadOf = (dirs: Vector3[]) => {
      let spread = 0;
      for (let a = 0; a < dirs.length; a += 2)
        for (let b = a + 2; b < dirs.length; b += 2) spread = Math.max(spread, dirs[a].angleTo(dirs[b]));
      return spread;
    };
    const spread = Math.min(spreadOf(world), spreadOf(world.map((dir, f) => local(kin.frames[f], thorax, dir))));
    out.note("drift", `shoulder_${side}`, [0, rep.count - 1], deg(spread), limits.driftLimb, (worst) => ({
      title: `${side === "L" ? "Left" : "Right"} upper arm moves in an exercise that doesn't work it`,
      detail: `it swings through ${dg(worst)} over the rep`,
    }));
  }
  for (const axis of ["pitch", "yaw", "roll"] as const) {
    const key = `root.${axis}`;
    if (!still(key) || (axis === "pitch" && (trunkWorked(rep) || anyLegMoves(rep))) || (axis !== "pitch" && anyLegMoves(rep) && !rep.bilateral))
      continue;
    const series = rep.root[axis];
    out.note("drift", key, [0, rep.count - 1], Math.max(...series) - Math.min(...series), limits.drift, (worst) => ({
      title: `Pelvis ${axis === "pitch" ? "tips" : axis === "yaw" ? "turns" : "rolls"} in an exercise that doesn't move it`,
      detail: `${dg(worst)} over the rep`,
    }));
  }
  const travel = (points: Vector3[]) => {
    let most = 0;
    for (let a = 0; a < points.length; a += 2) for (let b = a + 2; b < points.length; b += 2) most = Math.max(most, points[a].distanceTo(points[b]));
    return most;
  };
  if (!anyLegMoves(rep) && !rep.hinted.has("root.pos")) {
    out.note("drift", "pelvis", [0, rep.count - 1], travel(kin.frames.map((frame) => frame.pos[0])), limits.driftPath, (worst) => ({
      title: "Pelvis travels in an exercise that doesn't move it",
      detail: `${cm(worst)} over the rep`,
    }));
    if (!trunkWorked(rep))
      out.note("drift", "head", [0, rep.count - 1], travel(kin.frames.map((frame) => frame.pos[body.index.neck])), limits.driftPath, (worst) => ({
        title: "Head travels in an exercise that doesn't move it",
        detail: `the base of the neck moves ${cm(worst)} over the rep`,
      }));
  }

  // The load's path: each prop along the line of its travel in a phase.
  sequence.props.forEach((prop, p) => {
    for (const phase of rep.moving) {
      const start = new Vector3(...sequence.propStates[phase.from][p].pos);
      const chord = new Vector3(...sequence.propStates[phase.to][p].pos).sub(start);
      if (chord.length() < 0.05) continue;
      chord.normalize();
      const along: number[] = [];
      for (let f = phase.from; f <= phase.to; f++) along.push(new Vector3(...sequence.propStates[f][p].pos).sub(start).dot(chord));
      out.note("load-path", prop.id, [phase.from, phase.to], turnBack(along).back, limits.loadPath, (worst) => ({
        title: `${pretty(prop.id)} doubles back mid-${phase.name}`,
        detail: `it turns back ${cm(worst)} along its path inside one phase`,
      }));
    }
  });

  // Two sides of a two-sided lift on different paths, mirrored across the trunk (arms) and the pelvis (legs).
  if (rep.bilateral) {
    const pairs: [string, number][] = [
      ["elbow", body.index.thoracic],
      ["wrist", body.index.thoracic],
    ];
    if (sequence.support.stance !== "staggered") pairs.push(["knee", 0], ["ankle", 0]);
    for (const [joint, frameOf] of pairs) {
      kin.frames.forEach((frame, f) => {
        const centre = frame.pos[frameOf];
        const left = local(frame, frameOf, frame.pos[body.index[`${joint}_L`]].clone().sub(centre));
        const right = local(frame, frameOf, frame.pos[body.index[`${joint}_R`]].clone().sub(centre));
        left.x = -left.x;
        out.note("asymmetric-path", joint, f, left.distanceTo(right), limits.asymmetry, (worst) => ({
          title: `Left and right ${joint}s take different paths`,
          detail: `mirrored, they sit ${cm(worst)} apart in a two-sided lift`,
        }));
      });
    }
  }
}

const TUCKED = /elbows?[^.]{0,25}tucked|tuck(ed)?[^.]{0,10}elbows?|upper arms? (positioned )?by your sides|elbows? (close to|by) your sides/i;
/** A sentence about racking or finishing the set describes getting the weights down, not the rep. */
const SETUP = /last rep|finish(ed)? the set|starting position|when seated|re-?rack|unrack/i;
const FLARE = /(?<!rather than |than )(flare|flaring)[^.]{0,20}(elbows?|them)[^.]{0,15}(out|away|moderately)|(elbows?|them)[^.]{0,10}(to )?flare (out|naturally|moderately)|degree of elbow flare during/i;

/** Whether the instructions ask for the elbows tucked through the rep, and never for them flared. */
export function elbowsTucked(instructions: string) {
  const sentences = instructions.split(/(?<=[.!?])\s+|\n+/);
  return sentences.some((s) => TUCKED.test(s) && !SETUP.test(s)) && !sentences.some((s) => FLARE.test(s) && !/excessively|rather than flaring/i.test(s));
}

function posture(rep: Rep, out: Findings, limits: Limits, context: QualityContext) {
  const { body, kin, sequence, angle } = rep;
  const frames = Array.from({ length: rep.count }, (_, f) => f);
  // A hand carries the load when what it holds moves; one on a fixed handle only braces.
  const loaded = new Set(
    (sequence.grasps ?? [])
      .filter((grasp) => {
        const at = (f: number) => graspHandleAt(grasp, sequence.props, sequence.propStates[f]).pos;
        const first = at(0);
        return Array.from({ length: rep.count }, (_, f) => f).some((f) => f % 4 === 0 && at(f).distanceTo(first) > 0.03);
      })
      .map((grasp) => grasp.side),
  );
  // A palm pushing down on the floor or a bench carries the body; one pressed against an upright only braces.
  const weightBearing = new Set(
    (sequence.support.contacts ?? [])
      .filter((contact) => (contact.normal?.[1] ?? 1) > 0.7)
      .flatMap((contact) => contact.anchors.filter((anchor) => anchor.startsWith("palm")).map((anchor) => anchor.slice(-1) as Side)),
  );

  for (const side of SIDES) {
    if (!rep.actions.has("Shoulder Girdle Elevation")) {
      const elev = angle.get(`clavicle_${side}.elev`)!;
      const arm = angle.get(`shoulder_${side}.elev`)!;
      for (const f of frames)
        out.note("shrug", `clavicle_${side}`, f, elev[f] - clavicleRhythm(arm[f]), limits.shrug, (worst) => ({
          title: `${side === "L" ? "Left" : "Right"} shoulder shrugged`,
          detail: `the collarbone sits ${dg(worst)} above where its arm's elevation puts it`,
        }));
    }
    // A palm the body's weight rests on (a push-up) bends the wrist as far as the surface asks.
    if (!weightBearing.has(side)) {
      const carries = loaded.has(side);
      for (const motion of ["flex", "dev"] as const) {
        const key = `wrist_${side}.${motion}`;
        if (rep.worked.has(key)) continue;
        const series = angle.get(key)!;
        const limit = carries
          ? motion === "flex" ? limits.wristFlex : limits.wristDev
          : motion === "flex" ? limits.freeWristFlex : limits.freeWristDev;
        for (const f of frames)
          out.note("wrist-bent", key, f, Math.abs(series[f]), limit, (worst) => ({
            title: `${side === "L" ? "Left" : "Right"} wrist ${motion === "flex" ? "bent" : "cocked sideways"}${carries ? " under the load" : ""}`,
            detail: `${motion === "flex" ? "flexion" : "deviation"} reaches ${dg(worst)}`,
          }));
      }
    }
  }

  if (!rep.worked.has("neck.flex"))
    for (const f of frames) {
      const flex = angle.get("neck.flex")![f];
      out.note("neck-off", "neck.flex", f, flex, limits.neckFlex, (worst) => ({
        title: "Head bowed toward the chest",
        detail: `the neck flexes ${dg(worst)} against the trunk`,
      }));
      out.note("neck-off", "neck.extension", f, -flex, limits.neckExtension, (worst) => ({
        title: "Head tipped back",
        detail: `the neck extends ${dg(worst)} against the trunk`,
      }));
    }
  for (const motion of ["bend", "twist"] as const) {
    if (rep.worked.has(`neck.${motion}`)) continue;
    const series = angle.get(`neck.${motion}`)!;
    for (const f of frames)
      out.note("neck-off", `neck.${motion}`, f, Math.abs(series[f]), motion === "bend" ? limits.neckBend : limits.neckTwist, (worst) => ({
        title: motion === "bend" ? "Head tilted to one side" : "Head turned to one side",
        detail: `${dg(worst)} against the trunk`,
      }));
  }

  const lumbar = (motion: string) => angle.get(`lumbar.${motion}`)!;
  const thoracic = (motion: string) => angle.get(`thoracic.${motion}`)!;
  if (!rep.worked.has("lumbar.bend"))
    for (const segment of ["lumbar", "thoracic"])
      for (const f of frames)
        out.note("trunk-twist", `${segment}.bend`, f, Math.abs(angle.get(`${segment}.bend`)![f]), limits.segmentBend, (worst) => ({
          title: `${segment === "lumbar" ? "Lower" : "Upper"} back bent to one side`,
          detail: `${dg(worst)} of side bend`,
        }));
  if (rep.bilateral) {
    const facing = pelvisHeading(makePose(body, context.hints.start)) ?? 0;
    const yaw = sequence.poses.map((pose) => {
      const heading = pelvisHeading(pose);
      return heading === null ? null : heading - facing - 360 * Math.round((heading - facing) / 360);
    });
    for (const f of frames) {
      if (!rep.worked.has("lumbar.twist"))
        out.note("trunk-twist", "twist", f, Math.abs(lumbar("twist")[f] + thoracic("twist")[f]), limits.trunkTwist, (worst) => ({
          title: "Trunk twisted in a two-sided lift",
          detail: `the spine turns ${dg(worst)}`,
        }));
      if (!rep.worked.has("lumbar.bend"))
        out.note("trunk-twist", "bend", f, Math.abs(lumbar("bend")[f] + thoracic("bend")[f]), limits.trunkBend, (worst) => ({
          title: "Trunk leans to one side in a two-sided lift",
          detail: `the spine side-bends ${dg(worst)}`,
        }));
      if (!rep.worked.has("root.yaw") && yaw[f] !== null)
        out.note("trunk-twist", "pelvis", f, Math.abs(yaw[f]!), sequence.support.stance === "staggered" ? limits.pelvisYawStaggered : limits.pelvisYaw, (worst) => ({
          title: "Pelvis turned away from square in a two-sided lift",
          detail: `${dg(worst)} off the way the lifter faces`,
        }));
    }
  }

  if (elbowsTucked(context.instructions)) {
    for (const side of rep.sides) {
      const elev = angle.get(`shoulder_${side}.elev`)!;
      const plane = angle.get(`shoulder_${side}.plane`)!;
      for (const f of frames) {
        const lateral = Math.sin((elev[f] * Math.PI) / 180) * Math.cos((plane[f] * Math.PI) / 180);
        const down = Math.cos((elev[f] * Math.PI) / 180);
        // Seen from in front, an arm pointing straight ahead or behind has no flare to read.
        if (Math.hypot(lateral, down) < 0.3) continue;
        out.note("elbow-flare", `shoulder_${side}`, f, deg(Math.atan2(lateral, down)), limits.elbowFlare, (worst) => ({
          title: `${side === "L" ? "Left" : "Right"} elbow flares where the instructions tuck it`,
          detail: `the upper arm stands ${dg(worst)} out from the trunk, seen from in front`,
        }));
      }
    }
  }

  // Feet: a planted foot keeps its knee over it, points roughly forward and stays flat.
  const fixed = compileParts(sequence.equipment);
  for (const side of SIDES) {
    const soleOf = new RegExp(`^(heel|ballIn|ballOut|forefoot|toe)_${side}$`);
    const s = sideSign(side);
    for (const f of frames) {
      // A foot is judged while it is planted: all through the rep, or while its touch is down.
      const sole = requiredAt(sequence, f).map(({ contact }) => contact).filter((contact) => soleOf.test(contact.anchor));
      if (!sole.length) continue;
      const heel = sole.find((contact) => contact.anchor === `heel_${side}`);
      const frame = kin.frames[f];
      const hip = frame.pos[body.index[`hip_${side}`]];
      const knee = frame.pos[body.index[`knee_${side}`]];
      const ankle = frame.pos[body.index[`ankle_${side}`]];
      const toe = anchorPoint(body, frame, `toe_${side}`);
      const heelPoint = anchorPoint(body, frame, `heel_${side}`);
      const foot = toe.clone().sub(heelPoint).normalize();
      if (angle.get(`knee_${side}.flex`)![f] > 25) {
        const normal = ankle.clone().sub(hip).cross(foot).normalize();
        if (normal.x * s < 0) normal.negate();
        const offset = knee.clone().sub(hip).dot(normal);
        out.note("knee-line", `knee_${side}.in`, f, -offset, limits.kneeCave, (worst) => ({
          title: `${side === "L" ? "Left" : "Right"} knee caves in`,
          detail: `${cm(worst)} inside the line from hip to foot`,
        }));
        out.note("knee-line", `knee_${side}.out`, f, offset, limits.kneeBow, (worst) => ({
          title: `${side === "L" ? "Left" : "Right"} knee bows out`,
          detail: `${cm(worst)} outside the line from hip to foot`,
        }));
      }
      // Turn-out reads on a foot flat on the floor, against where the pelvis faces; on a tilted footplate it has no
      // single forward to read against.
      if (!rep.worked.has(`hip_${side}.rot`) && heel?.surfaceY === 0) {
        const forward = new Vector3(0, 0, 1).applyQuaternion(frame.rot[0]).setY(0).normalize();
        const flat = foot.clone().setY(0).normalize();
        const outward = Math.atan2(s * flat.dot(new Vector3(forward.z, 0, -forward.x)), flat.dot(forward));
        out.note("toe-out", `foot_${side}`, f, deg(outward), limits.toeOut, (worst) => ({
          title: `${side === "L" ? "Left" : "Right"} foot turned out`,
          detail: `${dg(worst)} out from straight ahead`,
        }));
      }
      if (heel) {
        const gap = (anchor: string) => {
          const point = anchorPoint(body, frame, anchor);
          if (heel.surfaceY !== undefined) return point.y - heel.surfaceY;
          const shape = fixed.find((candidate) => candidate.part.id === heel.part);
          return shape ? signedDistance(shape, point) : 0;
        };
        const heights = ["heel", "ballIn", "ballOut", "toe"].map((point) => gap(`${point}_${side}`));
        out.note("heel-lift", `foot_${side}`, f, Math.max(...heights) - Math.min(...heights), limits.footTilt, (worst) => ({
          title: `${side === "L" ? "Left" : "Right"} foot rocks off flat`,
          detail: `its sole tilts ${cm(worst)} off the surface it is planted on`,
        }));
      }
    }
  }
}

function grips(rep: Rep, out: Findings, limits: Limits) {
  const { body, kin, sequence } = rep;
  for (const grasp of sequence.grasps ?? []) {
    if (!CYLINDER_GRIPS.has(grasp.grip)) continue;
    const along: number[] = [];
    for (let f = 0; f < rep.count; f++) {
      if (grasp.prop && isReleased(sequence, grasp.prop, f)) continue;
      const handle = graspHandleAt(grasp, sequence.props, sequence.propStates[f]);
      along.push(gripCenter(body, kin.frames[f], grasp.side, grasp.grip, grasp.handle.radius).sub(handle.pos).dot(handle.axis));
    }
    const hand = grasp.side === "L" ? "Left hand" : "Right hand";
    out.note("grip-slide", `hand_${grasp.side}`, [0, rep.count - 1], Math.max(...along) - Math.min(...along), limits.gripSlide, (worst) => ({
      title: `${hand} slides along its handle`,
      detail: `it moves ${cm(worst)} along the handle during the rep`,
    }));
    if (grasp.at !== undefined) {
      const mean = along.reduce((sum, value) => sum + value, 0) / along.length;
      out.note("grip-place", `hand_${grasp.side}`, [0, rep.count - 1], Math.abs(mean - grasp.at), limits.gripPlace, (worst) => ({
        title: `${hand} isn't where the spec puts it on the handle`,
        detail: `it sits ${cm(worst)} from the ${cm(Math.abs(grasp.at!))} mark the spec asks for`,
      }));
    }
  }
}

const STANCE = /(shoulder|hip)[- ]width[^.]{0,40}(stance|feet|apart)|(stance|feet)[^.]{0,40}(shoulder|hip)[- ]width/gi;

function setup(rep: Rep, out: Findings, limits: Limits, context: QualityContext) {
  const { body, kin, sequence } = rep;
  const frames = [0, rep.count - 1];

  if (sequence.support.kind === "seated") {
    const seat = sequence.required.find((contact) => contact.part && /seat/i.test(contact.part));
    const shape = seat && compileParts(sequence.equipment).find((candidate) => candidate.part.id === seat.part);
    if (shape?.part.shape === "box") {
      const [sx, , sz] = shape.part.size;
      let worst = 0;
      for (let f = 0; f < rep.count; f += 4) {
        const p = anchorPoint(body, kin.frames[f], "pelvisBottom").sub(shape.pos).applyQuaternion(shape.inverse);
        worst = Math.max(worst, Math.abs(p.x) / (sx / 2), Math.abs(p.z) / (sz / 2));
      }
      out.note("seat-place", seat!.part!, frames, worst, limits.seatCentre, (value) => ({
        title: "Lifter sits off the middle of the seat",
        detail: `the pelvis sits ${Math.round(value * 100)}% of the way from the seat's centre to its edge`,
      }));
    }
  }

  const cues = [...context.instructions.matchAll(STANCE)].map((match) => (match[1] ?? match[4]).toLowerCase());
  const onFloor = SIDES.every((side) => sequence.required.some((contact) => contact.anchor === `heel_${side}` && contact.surfaceY === 0));
  if (cues.length && onFloor && sequence.support.stance !== "staggered" && (sequence.laterality ?? "bilateral") === "bilateral") {
    const frame = kin.frames[0];
    const across = new Vector3(1, 0, 0).applyQuaternion(frame.rot[0]);
    const feet = Math.abs(anchorPoint(body, frame, "heel_L").sub(anchorPoint(body, frame, "heel_R")).dot(across));
    const shoulders = frame.pos[body.index.shoulder_L].distanceTo(frame.pos[body.index.shoulder_R]);
    const hips = frame.pos[body.index.hip_L].distanceTo(frame.pos[body.index.hip_R]);
    const widest = cues.includes("shoulder") ? 1.3 * shoulders : 1.6 * hips;
    const narrowest = cues.includes("hip") ? 0.9 * hips : 0.7 * shoulders;
    out.note("stance-width", "wide", frames, feet - widest, 0, (worst) => ({
      title: "Feet wider than the instructions' stance",
      detail: `heels ${cm(feet)} apart, ${cm(worst)} past a ${cues.includes("shoulder") ? "shoulder" : "hip"}-width stance`,
    }));
    out.note("stance-width", "narrow", frames, narrowest - feet, 0, (worst) => ({
      title: "Feet narrower than the instructions' stance",
      detail: `heels ${cm(feet)} apart, ${cm(worst)} inside a ${cues.includes("hip") ? "hip" : "shoulder"}-width stance`,
    }));
  }

  sequence.tethers?.forEach((tether, t) => {
    if (tether.kind !== "cable") return;
    for (let f = 0; f < rep.count; f++) {
      const points = sequence.tetherStates![f][t].points;
      let length = 0;
      for (let i = 0; i + 1 < points.length; i++) length += Math.hypot(...points[i].map((value, a) => value - points[i + 1][a]));
      out.note("cable-short", tether.id, f, limits.cableLength - length, 0, () => ({
        title: `${pretty(tether.id)} runs almost no cable`,
        detail: `the attachment comes within ${cm(limits.cableLength)} of its pulley; the lifter stands too close to the station`,
      }));
    }
  });
}

export interface QualityOptions {
  limits?: Partial<Limits>;
}

/** Every measured quantity at its worst, past its limit or not: what the validator reports from and calibration reads. */
export async function qualityFindings(
  body: Body,
  sequence: Sequence,
  kin: Kinematics,
  context: QualityContext,
  options: QualityOptions = {},
): Promise<QualityFinding[]> {
  const limits = { ...QUALITY_LIMITS, ...options.limits };
  const rep = prepare(body, sequence, kin, context);
  const out = new Findings();
  motionShape(rep, out, limits);
  posture(rep, out, limits, context);
  grips(rep, out, limits);
  setup(rep, out, limits, context);
  const scene = await sceneReadings(body, sequence, kin, [...rep.worked]);
  return [...out.all(), ...scene];
}

function checkWaivers(sequence: Sequence, waivers: RuleWaiver[]) {
  for (const waiver of waivers) {
    if (!QUALITY_RULES.includes(waiver.rule)) throw new Error(`${sequence.id}: waives unknown rule "${waiver.rule}"`);
    if (!/["“][^"”]{8,}["”]/.test(waiver.reason))
      throw new Error(`${sequence.id}: waiving "${waiver.rule}" needs a quote of the instruction or reference that says so`);
  }
}

/** The rep's motion, posture, grips and setup against the defaults, less what the spec waives. */
export async function validateQuality(
  body: Body,
  sequence: Sequence,
  kin: Kinematics,
  context: QualityContext,
  options: QualityOptions = {},
): Promise<Issue[]> {
  const waivers = context.waivers ?? [];
  checkWaivers(sequence, waivers);
  const waived = new Set(waivers.map((waiver) => waiver.rule));
  return (await qualityFindings(body, sequence, kin, context, options))
    .filter((finding) => finding.value > finding.limit && finding.frames.length > 0 && !waived.has(finding.rule))
    .map((finding) => ({
      code: finding.rule,
      severity: "error" as const,
      title: finding.title,
      detail: finding.detail,
      frames: ranges(finding.frames),
    }));
}

function ranges(frames: number[]): [number, number][] {
  const out: [number, number][] = [];
  for (const f of frames) {
    const last = out[out.length - 1];
    if (last && last[1] >= f - 1) last[1] = Math.max(last[1], f);
    else out.push([f, f]);
  }
  return out;
}
