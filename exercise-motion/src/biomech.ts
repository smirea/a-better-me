import { Quaternion, Vector3 } from "three";
import { SIDES, sideSign, worldPoint, type Anchor, type Angles, type Body, type Frame } from "./body";
import { footContact, type Contact, type Kinematics, type Sequence } from "./exercise";
import { solveBounded, type SparseColumn } from "./least-squares";
import { leverForce } from "./lever-force";
import { pullForce, stopFactor } from "./load-force";
import { accelerations, movingAccelerations, smoothed } from "./dynamics";
import { airborne, contactsDown, loadScales, movesItsWeight, scheduledContacts } from "./schedule";
import { clamp, rotVecFromQuat, type Vec3 } from "./math";
import {
  createActuators,
  MUSCLES,
  passiveForce,
  speedFactor,
  stretchOf,
  TENDON_STRAIN_AT_PEAK,
  type Muscle,
} from "./muscles";

const G = 9.81;
/** Ligaments and the ribcage carry part of a hanging arm's weight before the upper traps have to. */
const PASSIVE_SHOULDER_SUSPENSION = 0.4;
/** What a unit of squared activation costs against a joint torque missed by the whole of a joint's capacity. */
const EFFORT = 0.01;
/**
 * Motions that deep muscles this model leaves out and the joint itself largely hold (the hip's short rotators,
 * the spine's facets). Their torque counts for less, so a small twisting load can't max out a prime mover, unless
 * the exercise names the motion in `support.working`.
 */
const SECONDARY_MOTION = /\.(rot|twist|dev|pron)$/;
const SECONDARY_WEIGHT = 0.15;
/**
 * Muscles don't switch off when their joint's net torque points the other way: the antagonists stiffen the joint
 * with a pull that is a roughly fixed share of the net torque, whatever their own size. Hamstrings give back about
 * 30 N·m of a maximal knee extension (Aagaard et al., 2000), and the abdominal wall of a braced squat runs at a
 * tenth to a quarter of its maximum while the back extensors run near theirs (Aspe & Swinton, 2014).
 */
const COCONTRACTION = 0.1;
/**
 * The share of a surface's push that friction can turn sideways before a shoe or a palm slides on it. Sport shoes
 * on a dry indoor floor hold about 0.8 and more, the figure sports surfacing is built to (shoe and floor tests run
 * 0.6 to 1.2 dry; under 0.5 is what slip research calls slippery). At 0.5 a foot planted behind the hips couldn't
 * push along its own leg, and a split squat's trailing hip flexors ran at 92% where 34% is measured.
 */
const FRICTION = 0.8;
/** A contact point this far off its surface, in metres, carries everything it could; `LIFTED` and beyond, nothing. */
const TOUCHING = 0.01;
const LIFTED = 0.03;
/** How far a braced anchor can slide off the skin point it rests on before it stops carrying, in metres. */
const BRACE_SLIDE = 0.06;
/** The most one contact point pushes, in bodyweights. */
const REACH = 4;
/**
 * What one hand on a fixed handle pulls or pushes sideways to steady a standing lifter, in newtons: about what a
 * forearm holds without the arm working hard.
 */
const HOLD_FORCE = 80;
/** How far inside the feet's outline a steadying hand brings the centre of pressure, in metres. */
const STEADIED = 0.02;
/** What a miss on whole-body balance costs against a miss on a joint's torque. Balance is physics, not a preference. */
const BALANCE = 1e4;
/** The lever, in metres, that puts balance of moments on the same scale as balance of forces. */
const LEVER = 0.3;
/** The cost of a contact force's own square: only enough to pick the gentlest of pushes the muscles don't care between. */
const CONTACT_RIDGE = 1e-4;
/** Activation rises over about 15 ms and decays over about 60 ms (Thelen, 2003; De Groote et al., 2016). */
const ACTIVATION_TIME = { rise: 0.015, fall: 0.06 };
/**
 * A straight elbow or knee rests on its stop: bone and ligament carry a load that would bend it backward, so a
 * locked-out arm or leg needs no muscle to stay straight. The stop takes everything within `LOCKED` of straight and
 * nothing beyond `UNLOCKED`, in radians, up to `STOP_TORQUE` N·m.
 */
const LOCKED = (3 * Math.PI) / 180;
const UNLOCKED = (12 * Math.PI) / 180;
const STOP_TORQUE = 150;
/** How far a cable pays out past its resting length, in metres, before it carries the whole stack. */
const SLACK = 0.02;
/** A fixed handle takes a fifth of a push through the palm to keep hold of, and all of a pull along the fingers. */
const PRESS_GRIP = 0.2;

export interface FrameSupport {
  /** Centre of pressure on the floor, and how far inside the feet's outline it sits (negative when outside). */
  cop: [number, number];
  margin: number;
  /** Horizontal force the rails put on the bar, positive toward the front. */
  rail: number;
  /** The outline the centre of pressure must stay inside to keep a margin: x low, x high, z low, z high. */
  base: [number, number, number, number];
  /**
   * How the centre of pressure moves with the whole body: by `shift` metres for each metre it moves across the floor,
   * and back by `lever` metres for each m/s² it accelerates across it (the height of what moves over what the floor
   * carries).
   */
  shift: number;
  lever: number;
}

export interface Analysis {
  loadKg: number;
  /** Per frame, per muscle in `MUSCLES` order: the left side, then the right. 0 is relaxed, 1 is everything it has. */
  activation: Float32Array[];
  stretch: Float32Array[];
  /** Tendon load as a fraction of the muscle's peak force: active pull plus the passive tension of a stretch. */
  tendon: Float32Array[];
  peak: Record<
    Muscle,
    { activation: number; stretch: number; tendon: number; strainPercent: number }
  >;
  support: (FrameSupport | null)[];
  /** Per frame, the joint motions whose torque the modelled muscles could not meet, as a fraction of their capacity. */
  unmet: { dof: string; fraction: number }[][];
  demands: Record<string, number>[];
  /** Per frame, the rate at which the muscles do work, in watts: positive is the lifting half of the rep. */
  power: number[];
  /** Per frame, what each contact point is pushed with, in newtons. */
  reactions: { anchor: string; force: Vec3 }[][];
}

const ACTUATORS = createActuators();

/** What the forces on a lifter depend on besides the pose: the loads carried and what holds the lifter up. */
export type Setup = Pick<Sequence, "loads" | "support"> & Partial<Pick<Sequence, "touches" | "flight">>;

/** One pose's forces, solved: how hard each muscle works and what every contact pushes with. */
export interface Statics {
  /** Per muscle in `MUSCLES` order, the left side then the right. */
  activation: Float32Array;
  /** Per torque generator, which is what a pose solve minimises. */
  levels: Float64Array;
  /** Per joint motion, the torque the muscles could not meet as a share of that motion's capacity. */
  shortfall: Float64Array;
  unmet: { dof: string; fraction: number }[];
  demands: Record<string, number>;
  /** The rate, in watts, at which the muscles do work: positive while they lift, negative while they lower. */
  power: number;
  reactions: { anchor: string; force: Vec3 }[];
  support: FrameSupport | null;
}

/** One joint motion a muscle can turn: the world direction its torque is read along, and what it turns against. */
interface Motion {
  row: number;
  joint: number;
  /** The joint whose frame carries the axis, and the axis in that frame. */
  frame: number;
  local: Vector3;
  /** The joint this one's turning is measured against. */
  reference: number;
  gain: number;
  /**
   * The joint whose bone's long axis is taken out of this one's axis, so the row reads only the torque that swings
   * the bone and leaves the torque that spins it about its own length to that motion's row.
   */
  shaft?: number;
}

/**
 * The ways a muscle turns the upper arm, as its strengths are given (`muscles.ts`): swinging it forward, out to the
 * side or across the chest, each about one of the ribcage's axes with the part along the upper arm taken out, and
 * turning it inward about its own length. A swing's axis shrinks to nothing as the arm lines up with it (an arm
 * hanging has no "across the chest"), so each muscle's pull is one direction that moves smoothly with the arm.
 */
const TURNS = ["flex", "abd", "hadd", "irot"] as const;
type Turn = (typeof TURNS)[number];
const TURN = /^shoulder_([LR])\.(flex|abd|hadd|irot)$/;
const SHOULDER_AXES = ["x", "y", "z"];

interface Push {
  anchor: string;
  point: Anchor;
  /** The other end of a bar, which is pushed the opposite way: together along the bar, or apart when `apart`. */
  counter?: Anchor;
  apart: boolean;
  /** The limb a held weight rests against, which is pushed back as hard as it pushes: its joint, length and reach. */
  limb?: { joint: number; length: number; within: number };
  /**
   * A body part pressed on another's skin: an edge of the friction cone about the skin's normal (`edge` 0-3), or for a
   * hold one of six fixed world directions (`edge` -1). The part it rests on is pushed back as hard.
   */
  brace?: { on: Anchor; edge: number };
  /** Which edge of its surface's friction cone a surface push is, for a curved surface whose normal turns. */
  edge?: number;
  /** One hand's push from a bar two hands share: which load, along which of the bar's own axes, and its balance rows. */
  held?: { load: number; axis: number; sign: number; row: number };
  /** The rails' push on a bar two hands share, which acts on the bar alone: the first row of its balance. */
  railOnBar?: number;
  column: number;
  /** Direction in the world for a surface, or in the hand's own frame for a handle. */
  direction: Vector3;
  local: boolean;
  /** The contact it belongs to, or -1 for the rails' push on a bar and a push along one. */
  contact: number;
  /** Which of the contact's anchors it acts on. */
  slot: number;
  grip: number;
  /** Where each joint motion this push turns sits in its column, for its own end and for the far end of a bar. */
  turns: { motion: Motion; at: number }[][];
  /** How many joint motions it turns, which is where the rest of its column starts. */
  width: number;
  /** Its push in the world this frame, in newtons at full strength. */
  world: Vector3;
}

/** How many edges a surface contact's friction cone has: four, two when it rolls one way, one when it slips. */
const surfaceEdges = (contact: Contact) => (contact.kind === "hold" ? 0 : contact.slip === "free" ? 1 : contact.slip ? 2 : 4);

/** One edge of a surface's friction cone about `normal`: across and along the surface, each way, or across a roll. */
function surfaceEdge(normal: Vector3, slip: Contact["slip"], edge: number, out: Vector3) {
  out.copy(normal);
  if (slip === "free") return out;
  const tangent = new Vector3();
  if (slip) {
    tangent.set(slip[0], slip[1], slip[2]).cross(normal);
    if (tangent.lengthSq() < 1e-8) throw new Error("a rolling contact's direction runs along its normal");
  } else {
    tangent.set(1, 0, 0);
    if (Math.abs(normal.x) > 0.9) tangent.set(0, 0, 1);
    tangent.addScaledVector(normal, -tangent.dot(normal)).normalize();
    if (edge >= 2) tangent.crossVectors(normal, tangent);
  }
  return out.addScaledVector(tangent.normalize(), (edge % 2 ? -1 : 1) * FRICTION);
}

/** The outward normal of a curved contact surface at a point, and how far the point sits off the surface. */
function curveNormal(curve: NonNullable<Contact["curve"]>, point: Vector3, out: Vector3) {
  out.set(point.x - curve.center[0], point.y - curve.center[1], point.z - curve.center[2]);
  if (curve.axis) {
    const axis = new Vector3(...curve.axis).normalize();
    out.addScaledVector(axis, -out.dot(axis));
  }
  const off = out.length() - curve.radius;
  out.normalize();
  return off;
}

/**
 * What can push on the body: the spec's own contacts, or when it lists none the feet when standing and the hands
 * when hanging, then each touch's that comes and goes (`Sequence.touches`), which push only while it is down. A rep
 * with touches lists only what stays down all through in `support.contacts`.
 */
export function contactsOf(sequence: Setup): Contact[] {
  return scheduledContacts(ownContacts(sequence), sequence);
}

function ownContacts(sequence: Setup): Contact[] {
  const { support } = sequence;
  if (support.contacts) return support.contacts;
  if (sequence.touches?.length) return [];
  if (support.kind === "standing")
    return (support.feet?.length ? support.feet : SIDES).map((side) => footContact(side));
  if (support.kind === "hanging")
    return SIDES.map((side) => ({ kind: "hold" as const, anchors: [`grip_${side}`] }));
  return [];
}

const carriesItself = (sequence: Setup) =>
  sequence.support.kind === "standing" ||
  sequence.support.kind === "hanging" ||
  sequence.support.kind === "planted";

/** Each joint's angular velocity in the world, in rad/s, through the looping rep. */
function spins(kin: Kinematics, fps: number) {
  const frames = kin.frames.length;
  const turn = new Quaternion();
  return smoothed(
    kin.frames.map((_, f) => {
      const before = kin.frames[(f - 1 + frames) % frames];
      const after = kin.frames[(f + 1) % frames];
      return after.rot.map((rot, j) => {
        const [x, y, z] = rotVecFromQuat(turn.copy(before.rot[j]).invert().premultiply(rot));
        return new Vector3(x, y, z).multiplyScalar(fps / 2);
      });
    }),
  );
}

function motionsOf(body: Body, rows: Map<string, number>, isPassive: (name: string) => boolean) {
  const motions: Motion[][] = body.joints.map(() => []);
  for (const joint of body.joints) {
    if (joint.kind === "root" || isPassive(joint.name)) continue;
    const add = (motion: string, frame: number, local: Vec3, reference: number, gain = 1, shaft?: number) => {
      const row = rows.get(`${joint.name}.${motion}`);
      if (row === undefined) return;
      motions[joint.index].push({
        row,
        joint: joint.index,
        frame,
        local: new Vector3(local[0], local[1], local[2]),
        reference,
        gain,
        shaft,
      });
    };
    if (joint.kind === "ball") {
      const s = joint.side ? sideSign(joint.side) : 1;
      if (joint.name.startsWith("hip")) {
        add("flex", joint.index, [-1, 0, 0], joint.parent);
        add("abd", joint.index, [0, 0, s], joint.parent);
        add("rot", joint.index, [0, s, 0], joint.parent);
      } else if (joint.name.startsWith("shoulder")) {
        // The shoulder's torque is held whole, on the ribcage's three axes, read against the ribcage and not the
        // moving collarbone, as the shoulder's angles are. What each muscle adds to it is a direction of its own
        // (`TURNS`), so no row has to mean flexion or abduction: those stop being different things as the arm
        // rises or passes the body, and a row apiece for them asked for the same torque twice in between.
        const thorax = body.index.thoracic;
        add("x", thorax, [1, 0, 0], thorax);
        add("y", thorax, [0, 1, 0], thorax);
        add("z", thorax, [0, 0, 1], thorax);
      } else {
        add("flex", joint.parent, [1, 0, 0], joint.parent);
        add("bend", joint.parent, [0, 0, -1], joint.parent);
        add("twist", joint.parent, [0, 1, 0], joint.parent);
      }
      continue;
    }
    joint.dofs.forEach((dof, n) =>
      add(
        dof.name,
        n === 0 ? joint.parent : joint.index,
        [dof.sign * dof.axis[0], dof.sign * dof.axis[1], dof.sign * dof.axis[2]],
        joint.parent,
        joint.name.startsWith("clavicle") && dof.name === "elev" ? 1 - PASSIVE_SHOULDER_SUSPENSION : 1,
      ),
    );
  }
  return motions;
}

/** Where in a rep's accelerations each load that doesn't swing sits: after the body's masses (`movingAccelerations`). */
export const heldLoads = (body: Body, loads: { momentum?: boolean }[]) =>
  loads.flatMap((load, i) => (load.momentum ? [] : [body.segments.length + i]));

/**
 * The torque every joint has to hold through the rep under a given weight, shared out among the muscle groups
 * that can produce it, with how far each muscle-tendon unit is lengthened.
 *
 * Inverse dynamics gives each joint's torque from gravity, each mass's linear acceleration and the forces on the
 * body from outside. A weight or a cable is a known force. A surface or a handle the body pushes on is not: it
 * pushes back with whatever keeps the whole body in balance, and where balance leaves a choice (how hard the feet
 * press sideways, where under a foot or a palm the pressure sits, how two hands share a bar) the body takes the
 * one that costs its muscles least. So contact forces and muscle activations are solved together, as one least
 * effort problem (Fluit et al., 2014; Skals et al., 2017), with the squared activations of static optimisation
 * (Anderson & Pandy, 2001) as the effort.
 */
export function analyze(
  body: Body,
  sequence: Sequence,
  kin: Kinematics,
  loadKg = sequence.loadKg,
): Analysis {
  const frames = kin.frames.length;
  const anchors = sequence.loads.map((load) => body.anchors[load.anchor]);
  const points = kin.frames.map((frame) => [
    ...body.segments.map((segment) => worldPoint(frame, segment.joint, segment.com)),
    ...anchors.map((anchor) => worldPoint(frame, anchor.joint, anchor.local)),
  ]);
  // A rep whose weight moves while the feet change, or whose load swings, is read at the pace it moves
  // (`pathAcceleration`), as its balance was planned; a slow one smoothed to about 1 Hz.
  const dynamic = movesItsWeight(sequence);
  const accel = dynamic
    ? movingAccelerations(points, sequence.fps, kin.frames.map((_, f) => airborne(sequence, f)), heldLoads(body, sequence.loads))
    : accelerations(points, sequence.fps);
  const spin = spins(kin, sequence.fps);
  const solve = statics(body, sequence, loadKg);
  const own = ownContacts(sequence).length;

  const activation: Float32Array[] = [];
  const stretch: Float32Array[] = [];
  const tendon: Float32Array[] = [];
  const support: (FrameSupport | null)[] = [];
  const unmet: { dof: string; fraction: number }[][] = [];
  const demands: Record<string, number>[] = [];
  const power: number[] = [];
  const reactions: { anchor: string; force: Vec3 }[][] = [];
  const scales = loadScales(sequence, frames, sequence.fps);
  for (let f = 0; f < frames; f++) {
    const solved = solve(kin.frames[f], kin.angles[f], { accel: accel[f], spin: spin[f] }, {
      down: contactsDown(own, sequence, f),
      airborne: airborne(sequence, f),
      scale: scales?.[f],
    });
    activation.push(Float32Array.from(solved.activation));
    unmet.push(solved.unmet);
    demands.push(solved.demands);
    power.push(solved.power);
    reactions.push(solved.reactions);
    support.push(solved.support);
    const str = new Float32Array(MUSCLES.length * 2);
    MUSCLES.forEach((muscle, m) => {
      SIDES.forEach((side, s) => (str[m * 2 + s] = stretchOf(muscle, kin.angles[f], side)));
    });
    stretch.push(str);
  }

  smoothActivation(activation, sequence.fps);
  activation.forEach((act, f) =>
    tendon.push(Float32Array.from(act, (level, k) => level + passiveForce(stretch[f][k]))),
  );

  const peak = {} as Analysis["peak"];
  MUSCLES.forEach((muscle, m) => {
    const top = (rows: Float32Array[]) =>
      Math.max(...rows.map((row) => Math.max(row[m * 2], row[m * 2 + 1])));
    peak[muscle] = {
      activation: top(activation),
      stretch: top(stretch),
      tendon: top(tendon),
      strainPercent: top(tendon) * TENDON_STRAIN_AT_PEAK,
    };
  });
  return { loadKg, activation, stretch, tendon, peak, support, unmet, demands, power, reactions };
}

/**
 * Sets up the forces on a lifter for one exercise and returns the solve for a single pose: its joint torques, the
 * contact forces that balance it and the muscle activations that hold it. `motion` adds what moving costs, each
 * mass's acceleration and each joint's spin; without it the pose is held still. The solve remembers its last
 * answer, so poses close to one another are cheap.
 */
export function statics(body: Body, sequence: Setup, loadKg: number) {
  const weight = body.mass * G;
  const ancestors = body.joints.map((joint) => {
    const chain: number[] = [];
    for (let j = joint.index; j > 0; j = body.joints[j].parent) chain.push(j);
    return chain;
  });
  const loadAnchors = sequence.loads.map((load) => body.anchors[load.anchor]);
  for (const load of sequence.loads)
    if (load.toward && !body.anchors[load.toward]) throw new Error(`load on ${load.anchor}: unknown toward anchor "${load.toward}"`);
  const masses = [
    ...body.segments.map((segment) => segment.mass),
    ...sequence.loads.map((load) => load.share * loadKg + (load.kg ?? 0)),
  ];
  const locals = [
    ...body.segments.map((segment) => segment.com),
    ...loadAnchors.map((anchor) => anchor.local),
  ];
  const joints = [
    ...body.segments.map((segment) => segment.joint),
    ...loadAnchors.map((anchor) => anchor.joint),
  ];
  const passive = new Set(sequence.support.passive ?? []);
  const isPassive = (name: string) => passive.has(name) || passive.has(name.replace(/_[LR]$/, ""));

  const rowIndex = new Map<string, number>();
  // A turn of the upper arm lands on the shoulder's three rows; every other strength has a row of its own.
  const rowsOf = (dof: string) => {
    const turn = TURN.exec(dof);
    return turn ? SHOULDER_AXES.map((axis) => `shoulder_${turn[1]}.${axis}`) : [dof];
  };
  for (const actuator of ACTUATORS)
    for (const entry of actuator.entries)
      for (const dof of rowsOf(entry.dof)) if (!rowIndex.has(dof)) rowIndex.set(dof, rowIndex.size);
  const rowNames = [...rowIndex.keys()];
  const torqueRows = rowNames.length;
  const rowScale = new Float64Array(torqueRows);
  for (const actuator of ACTUATORS)
    for (const entry of actuator.entries)
      for (const dof of rowsOf(entry.dof)) {
        const row = rowIndex.get(dof)!;
        rowScale[row] = Math.max(rowScale[row], Math.abs(entry.capacity));
      }
  const working = new Set(sequence.support.working ?? []);
  for (const name of working)
    if (!rowNames.some((row) => SECONDARY_MOTION.test(row) && (row === name || row.replace(/_[LR]\./, ".") === name)))
      throw new Error(`support.working: "${name}" is not a turning motion the load analysis discounts`);
  const secondary = rowNames.map(
    (name) => SECONDARY_MOTION.test(name) && !working.has(name) && !working.has(name.replace(/_[LR]\./, ".")),
  );
  const motions = motionsOf(body, rowIndex, isPassive);
  const held = new Uint8Array(torqueRows);
  for (const list of motions) for (const motion of list) held[motion.row] = 1;
  for (const side of SIDES) held[rowIndex.get(`grip_${side}`)!] = 1;

  const contacts = contactsOf(sequence);
  /**
   * Whether the floor's push is read against the outline of what is down on it: always standing, and on hands and
   * feet when the weight moves (a plyometric push-up), where everything down rests flat on the floor. A planted pose
   * that holds still, or leans on a bench or a pad, balances by its contact forces alone.
   */
  const onTheFloor =
    sequence.support.kind === "standing" ||
    (sequence.support.kind === "planted" && movesItsWeight(sequence) && contacts.every((c) => c.kind === "rest" && !c.normal && !c.curve));
  const free = carriesItself(sequence);
  const balanceRow = torqueRows;
  let rowCount = torqueRows + (free ? 6 : 0);
  const pressRow = contacts.map((contact) => (contact.share === undefined ? -1 : rowCount++));
  // A bar in two hands has to balance too: the forces on it add up to nothing, and so do their moments.
  const barRow = sequence.loads.map((load) => (load.with === undefined ? -1 : (rowCount += 6) - 6));
  const bars = sequence.loads.map(() => ({
    eye: new Vector3(),
    force: new Vector3(),
    axes: [new Vector3(), new Vector3(), new Vector3()],
  }));

  const pushes: Push[] = [];
  const addPush = (
    anchor: string,
    direction: Vector3,
    contact: number,
    slot: number,
    local = false,
    grip = 0,
    counter?: string,
    apart = false,
  ) =>
    pushes.push({
      anchor,
      point: body.anchors[anchor],
      counter: counter ? body.anchors[counter] : undefined,
      apart,
      column: ACTUATORS.length + pushes.length,
      direction,
      local,
      contact,
      slot,
      grip,
      turns: [],
      width: 0,
      world: new Vector3(),
    }) - 1;
  const normals = contacts.map(
    (contact) => new Vector3(...(contact.normal ?? [0, 1, 0])).normalize(),
  );
  contacts.forEach((contact, c) => {
    contact.anchors.forEach((anchor, slot) => {
      if (contact.kind === "hold") {
        // A handle pushes any way: along the hand toward the fingers, which the grip has to hold, back toward the
        // wrist, across the palm either way, and along the bar either way.
        for (const [x, y, z, grip] of [
          [0, -1, 0, 1],
          [0, 1, 0, PRESS_GRIP],
          [1, 0, 0, PRESS_GRIP],
          [-1, 0, 0, PRESS_GRIP],
          [0, 0, 1, PRESS_GRIP],
          [0, 0, -1, PRESS_GRIP],
        ])
          addPush(anchor, new Vector3(x, y, z), c, slot, true, grip);
        return;
      }
      // A surface pushes along its normal and grips by friction, so its push stays inside a cone about the normal:
      // any mix of the edges of that cone. A curved surface turns its normal with the anchor, so those are per frame.
      for (let edge = 0; edge < surfaceEdges(contact); edge++)
        pushes[addPush(anchor, surfaceEdge(normals[c], contact.slip, edge, new Vector3()), c, slot)].edge = edge;
    });
  });
  // Rails under a bar in two hands push on the bar, which passes to each hand only what its own balance leaves.
  if (sequence.support.rail && barRow[0] >= 0)
    for (const sign of [1, -1]) pushes[addPush(sequence.loads[0].anchor, new Vector3(0, 0, sign), -1, 0)].railOnBar = barRow[0];
  else if (free && sequence.support.rail && sequence.loads.length > 0)
    for (const sign of [1, -1]) addPush(sequence.loads[0].anchor, new Vector3(0, 0, sign), -1, 0);
  for (const lean of sequence.support.leans ?? []) {
    const joint = body.index[lean.on];
    const below = body.joints.find((other) => other.parent === joint);
    pushes[addPush(lean.anchor, new Vector3(), -1, 0)].limb = {
      joint,
      length: below ? below.offset.length() : 0.3,
      within: lean.within,
    };
  }
  sequence.loads.forEach((load, i) => {
    if (load.with === undefined) return;
    const grip = load.grip === "hang" ? 1 : load.grip === "press" ? PRESS_GRIP : 0;
    for (const anchor of [load.anchor, load.with])
      for (let axis = 0; axis < 3; axis++)
        for (const sign of [1, -1])
          pushes[addPush(anchor, new Vector3(), -1, 0, false, grip)].held = { load: i, axis, sign, row: barRow[i] };
  });
  for (const brace of sequence.support.braces ?? []) {
    const on = body.anchors[brace.on];
    if (!body.anchors[brace.anchor]) throw new Error(`brace: unknown anchor "${brace.anchor}"`);
    if (!on?.normal) throw new Error(`brace ${brace.anchor} on ${brace.on}: "${brace.on}" is not a skin anchor with a normal`);
    if (brace.kind === "hold") {
      for (const [x, y, z] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]])
        pushes[addPush(brace.anchor, new Vector3(x, y, z), -1, 0, false, PRESS_GRIP)].brace = { on, edge: -1 };
    } else {
      for (let edge = 0; edge < 4; edge++) pushes[addPush(brace.anchor, new Vector3(), -1, 0)].brace = { on, edge };
    }
  }
  for (const [a, b] of sequence.support.bars ?? []) {
    addPush(a, new Vector3(), -1, 0, false, 0, b);
    addPush(a, new Vector3(), -1, 0, false, 0, b, true);
  }

  const stops = SIDES.flatMap((side) =>
    ["elbow", "knee"].flatMap((joint) => {
      const angle = `${joint}_${side}.flex`;
      const row = rowIndex.get(angle)!;
      return held[row] ? [{ angle, row }] : [];
    }),
  );
  const firstStop = ACTUATORS.length + pushes.length;
  const n = firstStop + stops.length;
  const columns: SparseColumn[] = [];
  // Where each of an actuator's strengths goes in its column: its own slot, or the three its shoulder turns share.
  const shapes = ACTUATORS.map((actuator) => {
    const rows: number[] = [];
    let shoulder = -1;
    const slots = actuator.entries.map((entry) => {
      const turn = TURN.exec(entry.dof);
      if (!turn) return { at: rows.push(rowIndex.get(entry.dof)!) - 1, turn: null };
      if (shoulder < 0) {
        shoulder = rows.length;
        for (const dof of rowsOf(entry.dof)) rows.push(rowIndex.get(dof)!);
      }
      return { at: shoulder, turn: turn[2] as Turn };
    });
    columns.push({ rows: Int32Array.from(rows), values: new Float64Array(rows.length) });
    return slots;
  });
  // Per side, the shoulder's three rows and where each actuator that turns the upper arm keeps its share of them.
  const shoulders = SIDES.map((side) => ({
    rows: SHOULDER_AXES.map((axis) => rowIndex.get(`shoulder_${side}.${axis}`)!),
    turners: shapes.flatMap((slots, i) => {
      const slot = ACTUATORS[i].side === side ? slots.find(({ turn }) => turn) : undefined;
      return slot ? [{ actuator: i, at: slot.at }] : [];
    }),
  }));
  const shoulderRow = new Uint8Array(torqueRows);
  for (const { rows } of shoulders) for (const row of rows) shoulderRow[row] = 1;
  const turnAxes = SIDES.map(() => TURNS.map(() => new Vector3()));
  const turnRate = SIDES.map(() => new Float64Array(TURNS.length));
  const peakCapacity = ACTUATORS.map((actuator) =>
    Math.max(...actuator.entries.map((entry) => Math.abs(entry.capacity))),
  );
  for (const push of pushes) {
    const rows: number[] = [];
    if (push.railOnBar !== undefined) {
      push.turns.push([]);
      for (let i = 0; i < 6; i++) rows.push(push.railOnBar + i);
      columns.push({ rows: Int32Array.from(rows), values: new Float64Array(rows.length) });
      continue;
    }
    const ends = [push.point.joint];
    if (push.counter) ends.push(push.counter.joint);
    if (push.limb) ends.push(push.limb.joint);
    if (push.brace) ends.push(push.brace.on.joint);
    for (const end of ends)
      push.turns.push(
        ancestors[end].flatMap((j) =>
          motions[j].map((motion) => {
            let at = rows.indexOf(motion.row);
            if (at < 0) at = rows.push(motion.row) - 1;
            return { motion, at };
          }),
        ),
      );
    push.width = rows.length;
    // Equal and opposite pushes between two parts of the body add up to nothing on the body as a whole.
    if (free && ends.length === 1) for (let i = 0; i < 6; i++) rows.push(balanceRow + i);
    if (push.contact >= 0 && pressRow[push.contact] >= 0) rows.push(pressRow[push.contact]);
    if (push.held) for (let i = 0; i < 6; i++) rows.push(push.held.row + i);
    if (push.grip > 0) {
      const side = push.anchor.endsWith("_L") ? "L" : push.anchor.endsWith("_R") ? "R" : null;
      if (side) rows.push(rowIndex.get(`grip_${side}`)!);
    }
    columns.push({ rows: Int32Array.from(rows), values: new Float64Array(rows.length) });
  }
  for (const stop of stops)
    columns.push({ rows: Int32Array.of(stop.row), values: Float64Array.of(STOP_TORQUE) });
  const opposers: { actuator: number; entry: number }[][] = rowNames.map(() => []);
  ACTUATORS.forEach((_, i) => columns[i].rows.forEach((row, e) => opposers[row].push({ actuator: i, entry: e })));

  const target = new Float64Array(rowCount);
  const rowWeight = new Float64Array(rowCount);
  for (let row = 0; row < torqueRows; row++)
    rowWeight[row] = held[row] ? (secondary[row] ? SECONDARY_WEIGHT : 1) / rowScale[row] ** 2 : 0;
  for (let row = torqueRows; row < rowCount; row++) rowWeight[row] = BALANCE;
  const ridge = new Float64Array(n).fill(CONTACT_RIDGE);
  ridge.fill(EFFORT, 0, ACTUATORS.length);
  const lo = new Float64Array(n);
  const hi = new Float64Array(n).fill(1);
  const x = new Float64Array(n);
  const state = new Int8Array(n).fill(-1);
  const problem = { columns, target, weight: rowWeight, ridge, lo, hi };

  const axes = rowNames.map(() => new Vector3());
  const shortfall = new Float64Array(torqueRows);
  const still = new Vector3();
  const at = new Vector3();
  const rate = new Float64Array(torqueRows);
  const known = new Float64Array(torqueRows);
  const demand = new Float64Array(torqueRows);
  const arm = new Vector3();
  const moment = new Vector3();
  const force = new Vector3();
  const net = new Vector3();
  const netMoment = new Vector3();
  const point = new Vector3();
  const far = new Vector3();
  const direction = new Vector3();
  const braceNormal = new Vector3();
  const braceAcross = new Vector3();
  const partner = new Vector3();
  const pulley = new Vector3();
  // What each hand carries, in bodyweights: the most its grip can add along a bar, or a limb can push back on a
  // weight resting against it, is a share of that.
  const barLoad = (sequence.loads.reduce((sum, load) => sum + load.share, 0) * loadKg * G) / weight / 2;
  const heights = contacts.map((contact) => new Float64Array(contact.anchors.length));
  const anchorPoints = contacts.map((contact) => contact.anchors.map(() => new Vector3()));

  /** What the floor carries of the weights that fall and speed up with the body: m(g + a) summed, and m·height summed. */
  const carried = { up: 0, height: 0 };

  /** Where the floor has to push to balance a standing lifter in this pose, without solving the muscles. */
  const supportOf = (
    frame: Frame,
    motion: { accel: Vector3[] } | undefined,
    down: boolean[] | undefined,
    scale?: number[],
  ): FrameSupport | null => {
    if (!onTheFloor) return null;
    if (pushes.some((push) => push.railOnBar !== undefined))
      throw new Error("a bar on rails is balanced by what the rails push, which only the full solve finds");
    forcesOn(frame, motion, false, scale);
    placeContacts(frame);
    const total = net.clone();
    const totalMoment = netMoment.clone();
    bars.forEach((bar, i) => {
      if (sequence.loads[i].with === undefined) return;
      total.add(bar.force);
      totalMoment.add(moment.crossVectors(arm.subVectors(bar.eye, frame.pos[0]), bar.force));
    });
    return balance(total, totalMoment, frame.pos[0], contacts, anchorPoints, heights, 0, down, carried);
  };

  /** The known forces on the body and their moments about the root (`net`, `netMoment`), and the torques they ask. */
  const forcesOn = (frame: Frame, motion: { accel: Vector3[] } | undefined, airborneNow = false, scale?: number[]) => {
    const root = frame.pos[0];
    known.fill(0);
    net.set(0, 0, 0);
    netMoment.set(0, 0, 0);
    carried.up = 0;
    carried.height = 0;
    masses.forEach((full, i) => {
      if (airborneNow) return;
      const load = sequence.loads[i - body.segments.length];
      const share = load ? (scale?.[i - body.segments.length] ?? 1) : 1;
      const mass = full * share;
      if (load && share === 0) {
        // A load out of the hands pulls on nothing; a bar's hands then share no force.
        const bar = load.with === undefined ? null : bars[i - body.segments.length];
        if (bar) bar.force.set(0, 0, 0);
        return;
      }
      const moving = motion?.accel[i] ?? still;
      worldPoint(frame, joints[i], locals[i], at);
      const bar = load?.with === undefined ? null : bars[i - body.segments.length];
      if (bar && load) {
        // The load acts on the bar between the hands, or at the cable's eye, which sits toward the pulley.
        const other = body.anchors[load.with!];
        worldPoint(frame, other.joint, other.local, far);
        bar.axes[0].subVectors(far, at).normalize();
        at.add(far).multiplyScalar(0.5);
        if (load.pulley && load.eye) {
          force.set(load.pulley[0], load.pulley[1], load.pulley[2]).sub(at).normalize();
          at.addScaledVector(force, load.eye);
        }
      }
      let taut = 1;
      if (load?.pulley) {
        force.set(load.pulley[0], load.pulley[1], load.pulley[2]).sub(at);
        if (load.rest !== undefined) taut = clamp((force.length() - load.rest) / SLACK, 0, 1);
        if (force.lengthSq() > 1e-8) force.normalize();
        else force.set(0, -1, 0);
        force.multiplyScalar(mass * G * taut);
      } else if (load?.lever) {
        leverForce(load.lever, at, mass, G, force);
      } else if (load?.direction) {
        force.set(load.direction[0], load.direction[1], load.direction[2]);
        if (force.lengthSq() > 1e-8) force.normalize();
        else force.set(0, -1, 0);
        force.multiplyScalar(mass * G);
      } else {
        force.set(-moving.x, -G - moving.y, -moving.z).multiplyScalar(mass);
      }
      if (load?.toward) {
        const other = body.anchors[load.toward];
        pullForce(load, at, worldPoint(frame, other.joint, other.local, partner), mass, G, force);
      } else if (load?.band && load.pulley) {
        pullForce(load, at, pulley.set(load.pulley[0], load.pulley[1], load.pulley[2]), mass, G, force);
      }
      const stopped = load?.stop ? stopFactor(load.stop, at) : 1;
      if (load?.stop) force.multiplyScalar(stopped);
      if (!load || (!load.pulley && !load.lever && !load.direction && !load.toward)) {
        carried.up += stopped * mass * (G + moving.y);
        carried.height += stopped * mass * at.y;
      }
      if (bar) {
        // The hands carry it, each with whatever push along and across the bar balances it. Across is measured
        // from the load's own line, so a bar hanging from its hands is held by one push per hand.
        bar.eye.copy(at);
        bar.force.copy(force);
        const along = bar.axes[0];
        bar.axes[1].copy(force.lengthSq() > 1e-8 ? force : far.set(0, -1, 0));
        bar.axes[1].addScaledVector(along, -bar.axes[1].dot(along)).normalize();
        bar.axes[2].crossVectors(along, bar.axes[1]);
        return;
      }
      for (const j of ancestors[joints[i]]) {
        moment.crossVectors(arm.subVectors(at, frame.pos[j]), force);
        for (const motion of motions[j]) known[motion.row] -= motion.gain * moment.dot(axes[motion.row]);
      }
      net.add(force);
      netMoment.add(moment.crossVectors(arm.subVectors(at, root), force));
      if (load?.toward) {
        // Both ends are on the body: the band pulls its other end back as hard, so the pair moves no weight.
        for (const j of ancestors[body.anchors[load.toward].joint]) {
          moment.crossVectors(arm.subVectors(partner, frame.pos[j]), force);
          for (const motion of motions[j]) known[motion.row] += motion.gain * moment.dot(axes[motion.row]);
        }
        net.sub(force);
        netMoment.sub(moment.crossVectors(arm.subVectors(partner, root), force));
      }
      if (!load || load.grip === "rest") return;
      const side = load.anchor.endsWith("_L") ? "L" : load.anchor.endsWith("_R") ? "R" : null;
      if (side)
        known[rowIndex.get(`grip_${side}`)!] += (load.grip === "hang" ? 1 : PRESS_GRIP) * force.length();
      const held = load.toward && /^(?:grip|press)_([LR])$/.exec(load.toward)?.[1];
      if (held) known[rowIndex.get(`grip_${held}`)!] += (load.grip === "hang" ? 1 : PRESS_GRIP) * force.length();
    });
  };

  /** Each contact's anchors in the world and how far each sits off the contact's lowest point. */
  const placeContacts = (frame: Frame) =>
    contacts.forEach((contact, c) => {
      let lowest = Infinity;
      contact.anchors.forEach((name, slot) => {
        const anchor = body.anchors[name];
        worldPoint(frame, anchor.joint, anchor.local, anchorPoints[c][slot]);
        heights[c][slot] = contact.curve
          ? curveNormal(contact.curve, anchorPoints[c][slot], far)
          : anchorPoints[c][slot].dot(normals[c]);
        lowest = Math.min(lowest, heights[c][slot]);
      });
      for (let slot = 0; slot < contact.anchors.length; slot++) heights[c][slot] -= lowest;
    });

  const solveFrame = (
    frame: Frame,
    angles: Angles,
    motion: { accel: Vector3[]; spin: Vector3[] } | undefined,
    options: { cocontract?: boolean; down?: boolean[]; airborne?: boolean; scale?: number[] },
  ): Statics => {
    const root = frame.pos[0];
    for (const list of motions)
      for (const turned of list) {
        axes[turned.row].copy(turned.local).applyQuaternion(frame.rot[turned.frame]);
        if (turned.shaft !== undefined) {
          arm.set(0, 1, 0).applyQuaternion(frame.rot[turned.shaft]);
          axes[turned.row].addScaledVector(arm, -axes[turned.row].dot(arm));
        }
        rate[turned.row] = motion
          ? arm.subVectors(motion.spin[turned.joint], motion.spin[turned.reference]).dot(axes[turned.row])
          : 0;
      }

    forcesOn(frame, motion, options.airborne, options.scale);

    SIDES.forEach((side, n) => {
      const s = sideSign(side);
      const shoulder = body.index[`shoulder_${side}`];
      const ribs = frame.rot[body.index.thoracic];
      arm.set(0, 1, 0).applyQuaternion(frame.rot[shoulder]);
      const [forward, outward, across, inward] = turnAxes[n];
      forward.set(-1, 0, 0).applyQuaternion(ribs);
      outward.set(0, 0, s).applyQuaternion(ribs);
      across.set(0, -s, 0).applyQuaternion(ribs);
      for (const swing of [forward, outward, across]) swing.addScaledVector(arm, -swing.dot(arm));
      inward.copy(arm).multiplyScalar(-s);
      if (motion) moment.subVectors(motion.spin[shoulder], motion.spin[body.index.thoracic]);
      turnAxes[n].forEach((axis, k) => (turnRate[n][k] = motion ? moment.dot(axis) : 0));
    });
    ACTUATORS.forEach((actuator, i) => {
      const { rows, values } = columns[i];
      const slots = shapes[i];
      const n = actuator.side === "L" ? 0 : 1;
      let speed = 0;
      actuator.entries.forEach((entry, e) => {
        const { at, turn } = slots[e];
        speed += entry.capacity * (turn ? turnRate[n][TURNS.indexOf(turn)] : rate[rows[at]]);
      });
      const factor = speedFactor(speed / peakCapacity[i]);
      values.fill(0);
      actuator.entries.forEach((entry, e) => {
        const { at, turn } = slots[e];
        const torque = entry.capacity * (entry.scale?.(angles) ?? 1) * factor;
        if (!turn) {
          values[at] = torque;
          return;
        }
        const axis = turnAxes[n][TURNS.indexOf(turn)];
        for (let k = 0; k < 3; k++) values[at + k] += torque * axis.dot(axes[rows[at + k]]);
      });
    });

    placeContacts(frame);
    for (const push of pushes) {
      const { rows, values } = columns[push.column];
      if (push.railOnBar !== undefined) {
        // At the bar's middle, so it turns nothing: the bar's force on the hands is the load less this push.
        push.world.copy(push.direction).multiplyScalar(weight);
        values.fill(0);
        values[0] = -push.direction.x;
        values[1] = -push.direction.y;
        values[2] = -push.direction.z;
        hi[push.column] = (0.5 * masses[body.segments.length] * G) / weight;
        continue;
      }
      worldPoint(frame, push.point.joint, push.point.local, point);
      let touching = 1;
      if (push.counter) {
        worldPoint(frame, push.counter.joint, push.counter.local, direction).sub(point).normalize();
        if (push.apart) direction.negate();
      } else if (push.held) {
        direction.copy(bars[push.held.load].axes[push.held.axis]).multiplyScalar(push.held.sign);
      } else if (push.brace) {
        const { on, edge } = push.brace;
        braceNormal.copy(on.normal!).applyQuaternion(frame.rot[on.joint]);
        worldPoint(frame, on.joint, on.local, far);
        arm.subVectors(point, far);
        const gap = arm.dot(braceNormal);
        const slid = arm.addScaledVector(braceNormal, -gap).length();
        touching =
          clamp((LIFTED - gap) / (LIFTED - TOUCHING), 0, 1) * clamp((BRACE_SLIDE - slid) / (BRACE_SLIDE / 2), 0, 1);
        if (edge < 0) direction.copy(push.direction);
        else {
          braceAcross.set(1, 0, 0);
          if (Math.abs(braceNormal.x) > 0.9) braceAcross.set(0, 0, 1);
          braceAcross.addScaledVector(braceNormal, -braceAcross.dot(braceNormal)).normalize();
          if (edge >= 2) braceAcross.cross(braceNormal);
          direction.copy(braceNormal).addScaledVector(braceAcross, (edge % 2 ? -1 : 1) * FRICTION);
        }
      } else if (push.limb) {
        // Square to the limb, from its axis out to the hand, and only while the hand is alongside it and close.
        const { joint, length, within } = push.limb;
        far.set(0, -1, 0).applyQuaternion(frame.rot[joint]);
        direction.subVectors(point, frame.pos[joint]);
        const along = direction.dot(far);
        direction.addScaledVector(far, -along);
        const off = direction.length();
        direction.normalize();
        touching =
          clamp((within + LIFTED - off) / (LIFTED - TOUCHING), 0, 1) *
          clamp(1 + Math.min(along, length - along) / LIFTED, 0, 1);
      } else if (push.contact >= 0 && contacts[push.contact].curve) {
        const contact = contacts[push.contact];
        curveNormal(contact.curve!, point, braceNormal);
        surfaceEdge(braceNormal, contact.slip, push.edge!, direction);
      } else {
        direction.copy(push.direction);
        if (push.local) direction.applyQuaternion(frame.rot[push.point.joint]);
      }
      push.world.copy(direction.multiplyScalar(weight));
      values.fill(0);
      push.turns.forEach((turns, end) => {
        const at =
          end === 0 || !push.counter ? point : worldPoint(frame, push.counter.joint, push.counter.local, far);
        for (const { motion, at: slot } of turns) {
          moment.crossVectors(arm.subVectors(at, frame.pos[motion.joint]), direction);
          values[slot] += (end === 0 ? 1 : -1) * motion.gain * moment.dot(axes[motion.row]);
        }
      });
      let e = push.width;
      if (push.counter) {
        hi[push.column] = FRICTION * barLoad;
        continue;
      }
      if (push.brace) {
        if (e < rows.length) values[e++] = -push.grip * direction.length();
        hi[push.column] = REACH * touching;
        continue;
      }
      if (push.limb) {
        // A hanging weight pressed against a limb is a pendulum held off plumb, which takes a fraction of its weight.
        hi[push.column] = 0.5 * barLoad * touching;
        continue;
      }
      if (free) {
        moment.crossVectors(arm.subVectors(point, root), direction);
        values[e++] = direction.x / weight;
        values[e++] = direction.y / weight;
        values[e++] = direction.z / weight;
        values[e++] = moment.x / (weight * LEVER);
        values[e++] = moment.y / (weight * LEVER);
        values[e++] = moment.z / (weight * LEVER);
      }
      if (push.contact >= 0 && pressRow[push.contact] >= 0)
        values[e++] = direction.dot(normals[push.contact]) / weight;
      if (push.held) {
        const bar = bars[push.held.load];
        moment.crossVectors(arm.subVectors(point, bar.eye), direction);
        values[e++] = direction.x / weight;
        values[e++] = direction.y / weight;
        values[e++] = direction.z / weight;
        values[e++] = moment.x / (weight * LEVER);
        values[e++] = moment.y / (weight * LEVER);
        values[e++] = moment.z / (weight * LEVER);
      }
      if (e < rows.length) values[e++] = -push.grip * direction.length();
      if (push.held) {
        // Along the bar a hand holds by friction, a share of what it carries; across it, as much as the load asks.
        const carried = bars[push.held.load].force.length() / weight;
        hi[push.column] = push.held.axis === 0 ? (FRICTION * carried) / 2 : 2 * carried;
        continue;
      }
      if (push.contact < 0) {
        hi[push.column] = (0.5 * masses[body.segments.length] * G) / weight;
        continue;
      }
      const contact = contacts[push.contact];
      hi[push.column] =
        options.down?.[push.contact] === false
          ? 0
          : contact.kind === "hold"
            ? REACH
            : REACH * clamp((LIFTED - heights[push.contact][push.slot]) / (LIFTED - TOUCHING), 0, 1);
    }

    stops.forEach((stop, s) => {
      hi[firstStop + s] = clamp((UNLOCKED - angles[stop.angle]) / (UNLOCKED - LOCKED), 0, 1);
    });

    target.set(known);
    if (free) {
      target[balanceRow] = -net.x / weight;
      target[balanceRow + 1] = -net.y / weight;
      target[balanceRow + 2] = -net.z / weight;
      target[balanceRow + 3] = -netMoment.x / (weight * LEVER);
      target[balanceRow + 4] = -netMoment.y / (weight * LEVER);
      target[balanceRow + 5] = -netMoment.z / (weight * LEVER);
    }
    contacts.forEach((contact, c) => {
      if (pressRow[c] >= 0) target[pressRow[c]] = ((contact.share ?? 0) * loadKg * G) / weight;
    });
    barRow.forEach((row, i) => {
      if (row < 0) return;
      target[row] = bars[i].force.x / weight;
      target[row + 1] = bars[i].force.y / weight;
      target[row + 2] = bars[i].force.z / weight;
      target[row + 3] = target[row + 4] = target[row + 5] = 0;
    });

    const settle = () => {
      demand.set(known);
      for (const push of pushes) {
        const { rows, values } = columns[push.column];
        for (let e = 0; e < rows.length; e++)
          if (rows[e] < torqueRows) demand[rows[e]] -= values[e] * x[push.column];
      }
      stops.forEach((stop, s) => (demand[stop.row] -= STOP_TORQUE * x[firstStop + s]));
    };
    lo.fill(0, 0, ACTUATORS.length);
    solveBounded(problem, x, state);
    settle();
    // At the shoulder an antagonist is a muscle whose pull opposes the torque as a whole, not one that happens to
    // oppose it on one of the ribcage's axes, and it joins in as far as it squarely opposes: a muscle that crosses
    // from helping to opposing as the arm moves fades in, where a threshold would switch it on.
    for (const { rows, turners } of shoulders) {
      if (!held[rows[0]]) continue;
      const size = Math.hypot(demand[rows[0]], demand[rows[1]], demand[rows[2]]);
      if (size < 1e-6) continue;
      let against = 0;
      const opposing = turners.map(({ actuator, at }) => {
        const { values } = columns[actuator];
        const along = (values[at] * demand[rows[0]] + values[at + 1] * demand[rows[1]] + values[at + 2] * demand[rows[2]]) / size;
        const whole = Math.hypot(values[at], values[at + 1], values[at + 2]);
        const squarely = whole > 1e-9 ? clamp(-along / (0.5 * whole), 0, 1) : 0;
        against += squarely * -Math.min(0, along);
        return squarely;
      });
      if (against === 0) continue;
      const level = Math.min(0.5, (COCONTRACTION * size) / against);
      turners.forEach(({ actuator }, k) => (lo[actuator] = Math.max(lo[actuator], level * opposing[k])));
    }
    for (let row = 0; row < torqueRows; row++) {
      if (!held[row] || secondary[row] || shoulderRow[row] || rowNames[row].startsWith("grip")) continue;
      let against = 0;
      for (const { actuator, entry } of opposers[row]) {
        const capacity = columns[actuator].values[entry];
        if (capacity * demand[row] < 0) against += Math.abs(capacity);
      }
      if (against === 0) continue;
      const level = Math.min(0.5, (COCONTRACTION * Math.abs(demand[row])) / against);
      for (const { actuator, entry } of opposers[row])
        if (columns[actuator].values[entry] * demand[row] < 0) lo[actuator] = Math.max(lo[actuator], level);
    }
    if (options.cocontract !== false) solveBounded(problem, x, state);
    settle();

    const short: { dof: string; fraction: number }[] = [];
    shortfall.fill(0);
    for (let row = 0; row < torqueRows; row++) {
      if (!held[row] || secondary[row]) continue;
      let supplied = 0;
      for (const { actuator, entry } of opposers[row]) supplied += x[actuator] * columns[actuator].values[entry];
      shortfall[row] = (supplied - demand[row]) / rowScale[row];
      const fraction = Math.abs(shortfall[row]);
      if (fraction > 0.06) short.push({ dof: rowNames[row], fraction });
    }

    const pushed = new Map<string, Vector3>();
    let rail = 0;
    // The floor carries a bar in two hands too, and whatever its rails push it with; the balance rows leave both
    // out, as the hands pass them on.
    const total = net.clone();
    const totalMoment = netMoment.clone();
    barRow.forEach((row, i) => {
      if (row < 0) return;
      total.add(bars[i].force);
      totalMoment.add(moment.crossVectors(arm.subVectors(bars[i].eye, root), bars[i].force));
    });
    for (const push of pushes) {
      if (x[push.column] === 0) continue;
      if (push.railOnBar !== undefined) {
        far.copy(push.world).multiplyScalar(x[push.column]);
        total.add(far);
        totalMoment.add(moment.crossVectors(arm.subVectors(bars[0].eye, root), far));
      }
      if (push.contact < 0 && !push.counter && !push.limb && !push.held && !push.brace) rail += push.world.z * x[push.column];
      else
        pushed.set(
          push.anchor,
          (pushed.get(push.anchor) ?? new Vector3()).addScaledVector(push.world, x[push.column]),
        );
      if (push.counter || push.limb || push.brace)
        pushed.set(
          `${push.anchor} across`,
          (pushed.get(`${push.anchor} across`) ?? new Vector3()).addScaledVector(push.world, -x[push.column]),
        );
    }
    const act = new Float32Array(MUSCLES.length * 2);
    ACTUATORS.forEach((actuator, i) => {
      if (actuator.muscle === null) return;
      const slot = MUSCLES.indexOf(actuator.muscle) * 2 + (actuator.side === "L" ? 0 : 1);
      act[slot] = Math.max(act[slot], x[i]);
    });
    return {
      activation: act,
      levels: x.subarray(0, ACTUATORS.length),
      shortfall,
      unmet: short,
      demands: Object.fromEntries(rowNames.map((name, row) => [name, demand[row]])),
      power: demand.reduce((sum, torque, row) => sum + torque * rate[row], 0),
      reactions: [...pushed].map(([anchor, total]) => ({ anchor, force: [total.x, total.y, total.z] as Vec3 })),
      support:
        onTheFloor && !options.airborne
          ? balance(total, totalMoment, root, contacts, anchorPoints, heights, rail, options.down, carried)
          : null,
    };
  };

  return Object.assign(
    (
      frame: Frame,
      angles: Angles,
      motion?: { accel: Vector3[]; spin: Vector3[] },
      options: {
        cocontract?: boolean;
        /** Which contacts are down (`contactsDown`); all of them unless given. */
        down?: boolean[];
        /** In the air, the lifter and what he carries fall together, so nothing outside pushes on any of it. */
        airborne?: boolean;
        /** How much of its share each load acts with (`loadScales`): none for a thrown ball, which pulls on nothing. */
        scale?: number[];
      } = {},
    ): Statics => solveFrame(frame, angles, motion, options),
    { supportOf },
  );
}

/** First-order activation dynamics over the looping rep, so effort ramps the way a muscle can, not frame to frame. */
function smoothActivation(rows: Float32Array[], fps: number) {
  const dt = 1 / fps;
  const state = Float32Array.from(rows[rows.length - 1]);
  // Two laps settle the loop, so the first frame follows on from the last.
  for (let lap = 0; lap < 2; lap++) {
    for (const row of rows) {
      for (let k = 0; k < row.length; k++) {
        const tau = row[k] > state[k] ? ACTIVATION_TIME.rise : ACTIVATION_TIME.fall;
        state[k] += (row[k] - state[k]) * (1 - Math.exp(-dt / tau));
        if (lap === 1) row[k] = state[k];
      }
    }
  }
}

/**
 * Where the floor would have to push for a standing lifter to balance, against the outline of the feet that are
 * down. The contact forces above stay inside the feet whatever the pose, so this is what says a pose would tip.
 */
function balance(
  net: Vector3,
  netMoment: Vector3,
  root: Vector3,
  contacts: Contact[],
  anchorPoints: Vector3[][],
  heights: Float64Array[],
  rail: number,
  down: boolean[] | undefined,
  carried: { up: number; height: number },
): FrameSupport {
  const up = Math.max(1, -net.y);
  const about = new Vector3().crossVectors(root, net).add(netMoment);
  const cop: [number, number] = [-about.z / up, about.x / up];
  let back = Infinity;
  let front = -Infinity;
  let left = -Infinity;
  let right = Infinity;
  let floor = 0;
  let feet = 0;
  contacts.forEach((contact, c) => {
    if (contact.kind !== "rest" || down?.[c] === false) return;
    anchorPoints[c].forEach((at, slot) => {
      if (heights[c][slot] > (TOUCHING + LIFTED) / 2) return;
      floor += at.y;
      feet++;
      back = Math.min(back, at.z);
      front = Math.max(front, at.z);
      left = Math.max(left, at.x);
      right = Math.min(right, at.x);
    });
  });
  const base: [number, number, number, number] = [right - 0.02, left + 0.02, back - 0.02, front];
  if (feet) steady(cop, base, up, contacts, anchorPoints, down, floor / feet);
  const margin = Math.min(cop[0] - base[0], base[1] - cop[0], cop[1] - base[2], base[3] - cop[1]);
  return { cop, margin, rail, base, shift: carried.up / up, lever: carried.height / up };
}

/**
 * Moves `cop` in place by what the hands on fixed handles (`hold` contacts) can take: a hand pulling or pushing
 * sideways at its height moves where the floor has to push by that force times the height over what the floor
 * carries. Each hand gives at most `HOLD_FORCE`, and only as much as brings the centre of pressure `STEADIED` inside
 * the base: a lifter on one foot steadies himself on a bolted handle, but hanging off one isn't standing.
 */
function steady(
  cop: [number, number],
  base: [number, number, number, number],
  up: number,
  contacts: Contact[],
  anchorPoints: Vector3[][],
  down: boolean[] | undefined,
  floor: number,
) {
  let hands = 0;
  let height = 0;
  contacts.forEach((contact, c) => {
    if (contact.kind !== "hold" || down?.[c] === false) return;
    for (const at of anchorPoints[c]) {
      hands++;
      height += at.y;
    }
  });
  if (!hands) return;
  const lever = height / hands - floor;
  if (lever <= 0) return;
  const inside = (lo: number, hi: number, value: number) =>
    hi - lo < 2 * STEADIED ? (lo + hi) / 2 : Math.min(hi - STEADIED, Math.max(lo + STEADIED, value));
  const dx = inside(base[0], base[1], cop[0]) - cop[0];
  const dz = inside(base[2], base[3], cop[1]) - cop[1];
  const wanted = Math.hypot(dx, dz);
  if (wanted === 0) return;
  const reach = Math.min(1, (hands * HOLD_FORCE * lever) / up / wanted);
  cop[0] += dx * reach;
  cop[1] += dz * reach;
}
