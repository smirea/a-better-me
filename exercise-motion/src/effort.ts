import { statics, type Setup } from "./biomech";
import { angles, clavicleRhythm, hipLine, limbTurn, SIDES, worldPoint, type Angles, type Body, type PoseHints } from "./body";
import { Euler, Quaternion, Vector3 } from "three";
import type { LoadAttachment } from "./exercise";
import { leverForce, type Lever } from "./lever-force";
import { pullForce, stopFactor } from "./load-force";
import { deg, quatFromRotVec, rad } from "./math";
import { NEUTRAL_POSTURE, NEUTRAL_SYMMETRY, NEUTRAL_WORKED } from "./postures";
import { limbSweep, onSweep } from "./limb-path";
import { jointRanges, limbAlongForce, type Goal, type PathCourse } from "./solver";

/** What a muscle group working flat out costs a pose, against a centimetre of miss on a contact or a grasp. */
const EFFORT = 3;
/** What a joint torque the muscles cannot meet costs, against the effort of a muscle that could. */
const SHORTFALL = 10;
/** A joint is comfortable through this share of its range either side of the middle, and costs more from there to its end. */
const COMFORTABLE = 0.85;
/** What a joint held at the very end of its range costs, against a muscle working flat out. */
const END_OF_RANGE = 1;
/** Straight is where these joints rest, so the straight end of their range is not a strain. */
const RESTS_STRAIGHT = /^(elbow|knee)_[LR]\.flex$/;

/** What a hand held a radian off the line of what hangs from it costs. */
const HANG = 8;
const DOWN = new Vector3(0, -1, 0);

/** Which way a lever load pushes a hand at `at`: along the handle's arc, the way the arm falls back there. */
function leverPush(lever: Lever, at: Vector3, out: Vector3) {
  leverForce(lever, at, 1, 1, out);
  // Plates straight over the axle push nowhere; the hand still lines up with the arc there.
  if (out.lengthSq() < 1e-10) leverForce({ pivot: lever.pivot, axis: lever.axis }, at, 1, 1, out);
  return out.normalize();
}

/**
 * A hand that hangs from a bar or carries a weight turns at the wrist until it lines up with the pull, the way a
 * hook does. Effort alone finds that only from nearby, because a wrist a long way off is a muscle already flat out
 * with nothing left to tell the solve which way is better.
 */
export function handsAlongLoads(body: Body, loads: LoadAttachment[]): Goal[] {
  return loads.flatMap((load) => {
    if (load.grip !== "hang" || load.toward) return [];
    const pulley = load.pulley && new Vector3(...load.pulley);
    const fixed = load.direction ? new Vector3(...load.direction) : DOWN;
    const pull = new Vector3();
    const lever = load.lever;
    return [load.anchor, load.with].flatMap((anchor) => {
      const side = anchor && /^grip_([LR])$/.exec(anchor)?.[1];
      if (!anchor || !side) return [];
      // Two hands on one bar each hang parallel to the cable, not toward the pulley from where they are.
      const toward = (hand: Vector3) => pull.subVectors(pulley!, hand).setX(load.with ? 0 : pull.x);
      const along = pulley ? toward : lever ? (hand: Vector3) => leverPush(lever, hand, pull) : fixed;
      return [limbAlongForce(body, `wrist_${side}`, anchor, along, HANG)];
    });
  });
}

/** How far from the middle of the feet a standing lifter's weight may sit, in metres, and what further costs. */
const OVER_FEET = 0.02;
const BALANCED = 300;
const FOOT_POINTS = ["heel_L", "toe_L", "heel_R", "toe_R"];
/**
 * A staggered stance is taken to brace a pull from in front or behind: the lifter presses through whichever foot
 * braces it, so along the stance the pressure may sit anywhere in this share of the stagger either side of centre.
 */
const STAGGER_ROOM = 0.1;
/** A foot's point counts as planted this close to the floor, in metres. */
const PLANTED = 0.03;
/**
 * The same under a cable's pull. Its tipping moment changes through the rep as its angle does, by more than a still
 * body can follow, so the push rolls along the foot the way it does under a lifter's straight-arm pulldown, inside
 * the foot's middle with a few centimetres to spare at either end.
 */
const OVER_FEET_PULLED = 0.1;
const CENTRED = 100;

/**
 * A standing lifter keeps his weight, and the weight he carries, over the middle of his feet: the bar over the
 * midfoot of every coaching cue. Least effort alone would rock back over the ankles, where the calves rest, and
 * take the whole lift on the knees; the middle of the base is where balance has the most room both ways.
 *
 * A spec that says what carries the lifter (`support.contacts`: the balls of the feet in a calf raise, a front foot
 * and a rear foot up on a bench in a split squat) is held inside the base those contacts make instead, a margin in
 * from its edges, and leaves where in it to the spec's own cues. Each contact's points count as planted against that
 * contact's lowest point, as the contact forces do, so a foot on a bench is part of the base. The middle of an uneven
 * base is no answer there: it decides how the weight is shared between the feet, which is the instructions' call.
 *
 * Strictly it is where the floor pushes back, the centre of pressure, that sits there. With only weight on the body
 * that is under the centre of mass. A cable also pulls the body forward or up at the height it acts, which moves the
 * centre of pressure, so the lifter leans against it: a straight-arm pulldown's arms pull him toward the stack.
 */
export function overMidfoot(body: Body, setup: Setup, loadKg: number): Goal[] {
  // A lifter leaning on a bar's rails has them take the horizontal push the weight's balance would otherwise need.
  // Holding the weight over the midfoot anyway bent a Smith squat out of shape, and made the solve lift the toes to
  // move the middle of the planted feet back under it.
  if (setup.support.kind !== "standing" || setup.support.leanOnRails) return [];
  const contacts = setup.support.contacts?.filter((contact) => contact.kind === "rest").map((contact) => contact.anchors);
  // A band between two anchors pulls the body on itself, which moves no weight and needs no balance.
  const carried = setup.loads.filter((load) => !load.pulley && !load.direction && !load.lever && !load.toward);
  const pulled = setup.loads.filter((load) => (load.pulley || load.direction || load.lever) && !load.toward);
  const target = new Vector3();
  const staggered = setup.support.stance === "staggered";
  const pull = new Vector3();
  let weight = 0;
  const part = new Vector3();
  const far = new Vector3();
  const centre = new Vector3();
  const feet = new Vector3();
  const centreOfMass = (frame: Parameters<Goal>[0]["frame"]) => {
    centre.set(0, 0, 0);
    let mass = 0;
    for (const segment of body.segments) {
      centre.addScaledVector(worldPoint(frame, segment.joint, segment.com, part), segment.mass);
      mass += segment.mass;
    }
    for (const load of carried) {
      const anchor = body.anchors[load.anchor];
      worldPoint(frame, anchor.joint, anchor.local, part);
      // A bar in two hands hangs from its middle.
      if (load.with !== undefined) {
        const other = body.anchors[load.with];
        part.add(worldPoint(frame, other.joint, other.local, far)).multiplyScalar(0.5);
      }
      const kg = (load.share * loadKg + (load.kg ?? 0)) * (load.stop ? stopFactor(load.stop, part) : 1);
      centre.addScaledVector(part, kg);
      mass += kg;
    }
    weight = mass;
    return centre.multiplyScalar(1 / mass);
  };
  /** Moves `centre` from under the centre of mass to the centre of pressure, counting each cable's pull. */
  const underPulls = (frame: Parameters<Goal>[0]["frame"]) => {
    // Moments about the floor of the weight and each pull, over what the floor pushes up with, in units of g.
    let up = weight;
    let momentX = centre.x * weight;
    let momentZ = centre.z * weight;
    for (const load of pulled) {
      const anchor = body.anchors[load.anchor];
      worldPoint(frame, anchor.joint, anchor.local, part);
      if (load.with !== undefined) {
        const other = body.anchors[load.with];
        part.add(worldPoint(frame, other.joint, other.local, far)).multiplyScalar(0.5);
      }
      if (load.lever) leverForce(load.lever, part, load.share * loadKg + (load.kg ?? 0), 1, pull);
      else if (load.band && load.pulley) pullForce(load, part, target.set(...load.pulley), load.share * loadKg + (load.kg ?? 0), 1, pull);
      else {
        if (load.pulley) pull.set(load.pulley[0], load.pulley[1], load.pulley[2]).sub(part).normalize();
        else pull.set(load.direction![0], load.direction![1], load.direction![2]).normalize();
        if (load.pulley && load.eye) part.addScaledVector(pull, load.eye);
        pull.multiplyScalar(load.share * loadKg + (load.kg ?? 0));
      }
      if (load.stop) pull.multiplyScalar(stopFactor(load.stop, part));
      up -= pull.y;
      momentX += part.y * pull.x - part.x * pull.y;
      momentZ += part.y * pull.z - part.z * pull.y;
    }
    if (up > 1e-6) centre.set(momentX / up, 0, momentZ / up);
  };
  const planted = (height: number) => Math.min(1, Math.max(0, (2 * PLANTED - height) / PLANTED));
  if (contacts) {
    const points = contacts.map((anchors) => anchors.map(() => new Vector3()));
    return [
      ({ frame, push }) => {
        centreOfMass(frame);
        let lo = [Infinity, Infinity];
        let hi = [-Infinity, -Infinity];
        contacts.forEach((anchors, c) => {
          let lowest = Infinity;
          anchors.forEach((name, i) => {
            const anchor = body.anchors[name];
            worldPoint(frame, anchor.joint, anchor.local, points[c][i]);
            lowest = Math.min(lowest, points[c][i].y);
          });
          for (const p of points[c]) {
            if (planted(p.y - lowest) < 0.5) continue;
            lo = [Math.min(lo[0], p.x), Math.min(lo[1], p.z)];
            hi = [Math.max(hi[0], p.x), Math.max(hi[1], p.z)];
          }
        });
        [centre.x, centre.z].forEach((at, axis) =>
          push(BALANCED * (Math.max(0, lo[axis] + OVER_FEET - at) + Math.max(0, at - (hi[axis] - OVER_FEET)))),
        );
      },
    ];
  }
  return [
    ({ frame, push }) => {
      centreOfMass(frame);
      if (pulled.length) underPulls(frame);
      feet.set(0, 0, 0);
      let down = 0;
      for (const name of FOOT_POINTS) {
        const anchor = body.anchors[name];
        worldPoint(frame, anchor.joint, anchor.local, part);
        const share = planted(part.y);
        feet.addScaledVector(part, share);
        down += share;
      }
      if (down < 1e-6) {
        for (let i = pulled.length ? 4 : 2; i > 0; i--) push(0);
        return;
      }
      feet.multiplyScalar(1 / down);
      const band = pulled.length ? OVER_FEET_PULLED : OVER_FEET;
      let along = band;
      if (staggered) {
        const toeL = body.anchors.toe_L;
        const toeR = body.anchors.toe_R;
        const ahead = worldPoint(frame, toeL.joint, toeL.local, part).z - worldPoint(frame, toeR.joint, toeR.local, far).z;
        along += STAGGER_ROOM * Math.abs(ahead);
      }
      [
        [centre.x - feet.x, band],
        [centre.z - feet.z, along],
      ].forEach(([off, room]) => {
        push(BALANCED * (Math.max(0, off - room) + Math.min(0, off + room)));
        // Inside the wider band the push still drifts to the middle of the feet when that costs little.
        if (pulled.length) push(CENTRED * off);
      });
    },
  ];
}

/** How far past its resting length a loaded cable is kept, in metres: the stack clear of its pin with room to spare. */
const OFF_THE_PIN = 0.05;
const TAUT = 300;

/**
 * A rep keeps its weight stack off the pin. Least effort would otherwise find the one posture that costs nothing:
 * the cable gone slack.
 */
export function cablesTaut(body: Body, loads: LoadAttachment[]): Goal[] {
  return loads.flatMap((load) => {
    if (!load.pulley || load.rest === undefined) return [];
    const pulley = new Vector3(...load.pulley);
    const first = body.anchors[load.anchor];
    const second = load.with ? body.anchors[load.with] : null;
    const eye = new Vector3();
    const other = new Vector3();
    const pull = new Vector3();
    const goal: Goal = ({ frame, push }) => {
      worldPoint(frame, first.joint, first.local, eye);
      if (second) eye.add(worldPoint(frame, second.joint, second.local, other)).multiplyScalar(0.5);
      if (load.eye) eye.addScaledVector(pull.subVectors(pulley, eye).normalize(), load.eye);
      push(TAUT * Math.min(0, eye.distanceTo(pulley) - load.rest! - OFF_THE_PIN));
    };
    return [goal];
  });
}

const LEG_JOINT = /^(hip|knee|ankle|toes)_/;
const SPINE = /^(lumbar|thoracic)$/;

/**
 * Where the joints an exercise doesn't work sit: the collarbone riding with its arm by scapulohumeral rhythm, wrists,
 * neck and spine straight, and a two-sided lift alike on both sides (`NEUTRAL_POSTURE`, `src/postures.ts`). Least
 * effort can't place them: a joint nothing loads costs nothing anywhere in the middle of its range, so it lands
 * wherever the solve leaves it and wanders from one pose of the rep to the next. A preference with one bottom
 * settles it, while anything the exercise asks of the joint outweighs it.
 */
export function neutralPosture(
  body: Body,
  options: {
    bilateral: boolean;
    staggered: boolean;
    /** The rep's keys: a joint they hold far apart, both as an angle and off neutral, is one the exercise works. */
    ends: Float64Array[];
  },
): Goal {
  const terms: { key: string; weight: number; arm?: string }[] = [];
  const endAngles = options.ends.map((pose) => angles(body, pose));
  for (const [motion, weight] of Object.entries(NEUTRAL_POSTURE)) {
    const [joint, dof] = motion.split(".");
    // A one-sided lift turns and bends the trunk toward its working side.
    if (!options.bilateral && SPINE.test(joint)) continue;
    const keys = body.index[joint] !== undefined ? [motion] : [`${joint}_L.${dof}`, `${joint}_R.${dof}`];
    for (const key of keys) {
      if (body.index[key.split(".")[0]] === undefined) throw new Error(`NEUTRAL_POSTURE: unknown motion ${motion}`);
      const arm = motion === "clavicle.elev" ? key.replace("clavicle", "shoulder") : undefined;
      // Both, or the collarbone of a pulldown, which follows the arm by rhythm, would count as worked.
      const [raw, off] = [0, 1].map((neutral) => {
        const at = endAngles.map((a) => a[key] - (neutral && arm ? rad(clavicleRhythm(deg(a[arm]))) : 0));
        return Math.max(...at) - Math.min(...at);
      });
      if (raw > rad(NEUTRAL_WORKED) && off > rad(NEUTRAL_WORKED)) continue;
      terms.push({ key, weight: EFFORT * weight, arm });
    }
  }
  const pairs: [number, number, number][] = [];
  if (options.bilateral) {
    const limbPairs = new Map<boolean, [number, number, number][]>([
      [true, []],
      [false, []],
    ]);
    for (const joint of body.joints) {
      if (joint.side !== "L" || (options.staggered && LEG_JOINT.test(joint.name))) continue;
      const twin = body.joints[body.index[`${joint.name.slice(0, -2)}_R`]];
      const into = limbPairs.get(LEG_JOINT.test(joint.name))!;
      if (joint.kind === "ball") into.push([joint.dofStart, twin.dofStart, 1], [joint.dofStart + 1, twin.dofStart + 1, -1], [joint.dofStart + 2, twin.dofStart + 2, -1]);
      else joint.dofs.forEach((_, n) => into.push([joint.dofStart + n, twin.dofStart + n, 1]));
    }
    // A pair of limbs the spec sets apart at either end (one hand on a wall, the other hanging) is no pair: pulling
    // them alike mid-rep swung a calf raise's free arm 59° toward the braced one and back.
    for (const limb of limbPairs.values()) {
      const apart = options.ends.some((pose) => limb.some(([left, right, sign]) => Math.abs(pose[left] - sign * pose[right]) > rad(NEUTRAL_WORKED)));
      if (!apart) pairs.push(...limb);
    }
  }
  const symmetry = EFFORT * NEUTRAL_SYMMETRY;
  const facing = hipLine(options.ends[0], new Vector3()).setY(0);
  if (facing.length() < 0.5) facing.set(1, 0, 0);
  facing.normalize();
  const hips = new Vector3();
  return ({ q, angles, push }) => {
    for (const { key, weight, arm } of terms) {
      if (!arm) {
        push(weight * angles[key]);
        continue;
      }
      // The rhythm is a ceiling, not a target: a lifter sets the shoulders down for a row or a press, and holding
      // the collarbone up to the rhythm there pulled the hands off their handles.
      push(weight * Math.max(0, angles[key] - rad(clavicleRhythm(deg(angles[arm])))));
    }
    for (const [left, right, sign] of pairs) push(symmetry * (q[left] - sign * q[right]));
    // Square to the way the rep starts facing: the hip line level and turned neither way off the start key's.
    if (options.bilateral) {
      hipLine(q, hips);
      push(symmetry * (hips.x * facing.z - hips.z * facing.x));
      push(symmetry * hips.y);
    }
  };
}

/**
 * Makes a pose cost what it takes the muscles to hold it under the exercise's load, so the pose solve settles on
 * the posture a lifter would: forearms under the cable, a bar over the feet, a torso hung where nothing has to hold
 * it up. The forces are the same ones the muscle readout shows, so what looks right and what reads right are one
 * thing. A joint near the end of its range costs too, or least effort would hang every pose on its ligaments.
 * `motion` is a moment of a rep whose weight moves: each mass's acceleration there, which the muscles pay for too.
 */
export function leastEffort(body: Body, setup: Setup, loadKg: number, motion?: { accel: Vector3[]; spin: Vector3[] }): Goal {
  const solve = statics(body, setup, loadKg);
  return ({ q, frame, angles, push }) => {
    const solved = solve(frame, angles, motion, { cocontract: false });
    for (let i = 0; i < solved.levels.length; i++) push(EFFORT * solved.levels[i]);
    for (let i = 0; i < solved.shortfall.length; i++) push(EFFORT * SHORTFALL * solved.shortfall[i]);
    jointRanges(body, q, angles, (key, value, lo, hi) => {
      if (!Number.isFinite(lo) || lo <= -Math.PI) lo = hi - 2 * Math.PI;
      const middle = (lo + hi) / 2;
      const half = (hi - lo) / 2;
      const out = (value - middle) / half;
      const strain =
        out < 0 && (RESTS_STRAIGHT.test(key) || lo <= -Math.PI + 1e-6)
          ? 0
          : Math.max(0, (Math.abs(out) - COMFORTABLE) / (1 - COMFORTABLE));
      push(EFFORT * END_OF_RANGE * strain);
    });
  };
}

const LIMB_JOINT = /^(clavicle|shoulder|elbow|forearm|wrist|hip|knee|ankle|toes)$/;
/** Degrees a hint must change between the keys, or metres for the pelvis's place, to say the author meant it to move. */
const HINT_MOVES = 5;
const HINT_TRAVELS = 0.03;

/**
 * The motions a spec's key hints (its two ends and any waypoints) move: `joint_L.motion` keys for limbs (a hint
 * without a side moves both), plain keys for the spine and neck, `root.pitch`, `root.yaw`, `root.roll`, and `root.pos`
 * for the pelvis's place. They say what the author meant the rep to move, which the motion rules and the path solve
 * both read.
 */
export function hintedMotions(hints: { start: PoseHints; end: PoseHints; waypoints?: PoseHints[] }) {
  const moved = new Set<string>();
  const keyHints = [hints.start, hints.end, ...(hints.waypoints ?? [])];
  for (const key of new Set(keyHints.flatMap((each) => Object.keys(each)))) {
    const values = keyHints.map((each) => each[key] ?? 0);
    const change = Math.max(...values) - Math.min(...values);
    if (/^root\.[xyz]$/.test(key)) {
      if (change > HINT_TRAVELS) moved.add("root.pos");
      continue;
    }
    if (change <= HINT_MOVES) continue;
    if (key.startsWith("root.")) moved.add(key);
    else if (/_[LR]\./.test(key)) moved.add(key);
    else if (LIMB_JOINT.test(key.split(".")[0])) for (const side of SIDES) moved.add(key.replace(".", `_${side}.`));
    else moved.add(key);
  }
  return moved;
}

/** What a radian of travel costs, as its square root: against the way a moving reading goes, and at all for one held. */
const COURSE_MOVING = 10;
const COURSE_HELD = 8;
/** A reading whose ends lie closer than this, in radians, has no way to go and is held. */
const COURSE_NET = rad(2);
/**
 * A step between knots may carry this many times its even share of a reading's travel through a part before the rest
 * costs: a cable row that retracted its shoulder blades first and then bent its elbows 120° in three knots of twelve
 * moved them 12° a frame where the knots are timed fastest.
 */
const COURSE_PACE = 1.5;
/** A metre of the pelvis's travel weighs as this many radians: 3 cm as about 5°, the motion rules' two limits. */
const COURSE_METRE = 3;
/** An elbow this close to straight leaves the arm's twist to the shoulder and the forearm together. */
const STRAIGHT_ELBOW = rad(25);
const LEG_KEY = /^(hip|knee|ankle|toes)_([LR])\./;
/** The forearm and wrist follow the hand round its handle, so they keep their way but are never held. */
const FOLLOWS_HAND = /^(forearm|wrist)_/;
/** A ball joint's own angles, which a moving limb's readings along its sweep replace. */
const BALL_ANGLE = /^(shoulder_[LR]\.(elev|plane|flex|abd|twist)|hip_[LR]\.(flex|abd|rot))$/;

const courseEuler = new Euler();
const courseQuat = new Quaternion();
const courseStart = new Quaternion();

const LIMBS = SIDES.flatMap((side) => [
  { name: `upperArm_${side}`, joint: "shoulder" as const, side },
  { name: `thigh_${side}`, joint: "hip" as const, side },
]);

/**
 * How an effort-posed rep's readings may travel from knot to knot (`PathCourse`, `src/solver.ts`): every joint angle
 * the motion rules read, the pelvis's turn against the first knot and its place, and each moving upper arm and thigh
 * as a viewer sees it, along its sweep (`src/limb-path.ts`). Inside each part of the rep (`parts`, runs of knots from
 * one key to the next) a reading keeps the way it goes between the part's ends, so nothing turns back. A reading the
 * hints don't move (a motion the author didn't ask for) is held as well, against every step: an unworked joint stays
 * where the rep starts it. Least effort has no reason to keep either: a joint whose load barely changes with its
 * angle swings wherever the effort of the moment is a little lower, and a redundant pair (the shoulder's twist and the
 * forearm's turn with the elbow straight) trades its motion back and forth.
 */
export function pathCourse(
  body: Body,
  knots: Float64Array[],
  hints: { start: PoseHints; end: PoseHints; waypoints?: PoseHints[] },
  parts: number[][] = [knots.map((_, k) => k)],
): PathCourse & { heldDofs: number[] } {
  const scratch: Angles = {};
  const keys = Object.keys(angles(body, knots[0], scratch)).filter((key) => !/^shoulder_[LR]\.(elev|plane|flex|abd)$/.test(key));
  const limbNames = (p: number) => LIMBS.flatMap(({ name }) => [`${name}.swing@${p}`, `${name}.off@${p}`, `${name}.roll@${p}`]);
  const names = [
    ...keys,
    ...SIDES.map((side) => `clavicle_${side}.rhythm`),
    ...SIDES.flatMap((side) => [`upperArm_${side}.x`, `upperArm_${side}.y`, `upperArm_${side}.z`]),
    "root.pitch",
    "root.yaw",
    "root.roll",
    "root.x",
    "root.y",
    "root.z",
    ...parts.flatMap((_, p) => limbNames(p)),
  ];
  const limbStart = names.length - parts.length * LIMBS.length * 3;
  quatFromRotVec(knots[0][3], knots[0][4], knots[0][5], courseStart).invert();
  const turn = new Quaternion();
  const sweeps = parts.map((part) =>
    LIMBS.map(({ joint, side }) => limbSweep(part.map((k) => limbTurn(body, knots[k], joint, side, new Quaternion())))),
  );
  const along = { swing: 0, off: 0, roll: 0 };
  const arm = new Vector3();
  const read = (q: Float64Array, out: Float64Array) => {
    const a = angles(body, q, scratch);
    let j = 0;
    for (const key of keys) out[j++] = a[key];
    for (const side of SIDES) out[j++] = a[`clavicle_${side}.elev`] - rad(clavicleRhythm(deg(a[`shoulder_${side}.elev`])));
    for (const side of SIDES) {
      arm.copy(DOWN).applyQuaternion(limbTurn(body, q, "shoulder", side, turn));
      out[j++] = arm.x;
      out[j++] = arm.y;
      out[j++] = arm.z;
    }
    quatFromRotVec(q[3], q[4], q[5], courseQuat).premultiply(courseStart);
    courseEuler.setFromQuaternion(courseQuat, "YXZ");
    out[j++] = courseEuler.x;
    out[j++] = courseEuler.y;
    out[j++] = courseEuler.z;
    for (let i = 0; i < 3; i++) out[j++] = COURSE_METRE * q[i];
    for (const part of sweeps)
      LIMBS.forEach(({ joint, side }, i) => {
        onSweep(part[i], limbTurn(body, q, joint, side, turn), along);
        out[j++] = along.swing;
        out[j++] = along.off;
        out[j++] = along.roll;
      });
  };
  const count = names.length;
  const readings = knots.map((knot) => {
    const out = new Float64Array(count);
    read(knot, out);
    return out;
  });
  const wraps = names.map((name) => /\.(twist|yaw|roll|pitch)$|\.(swing|roll)@/.test(name));
  const hinted = hintedMotions(hints);
  const legMoves = new Set([...hinted].flatMap((key) => LEG_KEY.exec(key)?.[2] ?? []));
  const anyLeg = legMoves.size > 0;
  const armMoves = (side: string) => ["elev", "plane", "twist"].some((motion) => hinted.has(`shoulder_${side}.${motion}`));
  const limbMoves = (name: string) => {
    const limb = /^(upperArm|thigh)_([LR])/.exec(name)!;
    return limb[1] === "thigh" ? legMoves.has(limb[2]) : armMoves(limb[2]);
  };
  // What is held through the whole rep, at COURSE_HELD against every step.
  const held = names.map((name, j) => {
    if (j >= limbStart) return false;
    if (FOLLOWS_HAND.test(name)) return false;
    const ball = BALL_ANGLE.exec(name);
    if (ball) return !limbMoves(name.startsWith("shoulder") ? `upperArm_${name[9]}` : `thigh_${name[4]}`);
    const leg = LEG_KEY.exec(name);
    if (leg) return !legMoves.has(leg[2]);
    // A held arm is held by where it points, which means something at any angle.
    const upper = /^upperArm_([LR])\.[xyz]$/.exec(name);
    if (upper) return !armMoves(upper[1]);
    // The collarbone rides with its arm by rhythm: what is held is how far it sits off that.
    if (/^clavicle_[LR]\.elev$/.test(name)) return false;
    const rhythm = /^clavicle_([LR])\.rhythm$/.exec(name);
    if (rhythm) return !hinted.has(`clavicle_${rhythm[1]}.elev`);
    if (name === "root.pitch") return !hinted.has(name) && !anyLeg;
    if (/^root\.[xyz]$/.test(name)) return !hinted.has("root.pos") && !anyLeg;
    return !hinted.has(name);
  });
  const left = (name: string, j: number) =>
    !held[j] &&
    j < limbStart &&
    (BALL_ANGLE.test(name) || /^upperArm_[LR]\.[xyz]$/.test(name) || name.endsWith(".rhythm"));
  const direction = knots.slice(1).map(() => new Float64Array(count));
  const weight = knots.slice(1).map(() => new Float64Array(count));
  const pace = knots.slice(1).map(() => new Float64Array(count));
  parts.forEach((part, p) => {
    const [first, last] = [part[0], part[part.length - 1]];
    const steps = part.slice(0, -1).filter((k, i) => part[i + 1] === k + 1);
    names.forEach((name, j) => {
      let net = readings[last][j] - readings[first][j];
      if (wraps[j]) net -= 2 * Math.PI * Math.round(net / (2 * Math.PI));
      let way = Math.abs(net) < COURSE_NET ? 0 : Math.sign(net);
      let cost = COURSE_MOVING;
      if (j >= limbStart) {
        const at = (j - limbStart) % (LIMBS.length * 3);
        if (Math.floor((j - limbStart) / (LIMBS.length * 3)) !== p || !limbMoves(name)) return;
        const swept = sweeps[p][Math.floor(at / 3)].swept;
        // A limb sweeping keeps to its circle and on along it; one that barely moves through this part stays put.
        if (name.includes(".off@")) [way, cost] = [0, swept ? COURSE_HELD : COURSE_MOVING];
        else if (name.includes(".swing@") && !swept) way = 0;
      } else if (held[j]) [way, cost] = [0, COURSE_HELD];
      else if (left(name, j)) return;
      // A hand's joints keep the handle's pace, whatever it is.
      const share = way && !FOLLOWS_HAND.test(name) ? (COURSE_PACE * Math.abs(net)) / steps.length : 0;
      for (const k of steps) {
        direction[k][j] = way;
        weight[k][j] = cost;
        pace[k][j] = share;
      }
    });
  });
  // The unknowns behind readings that are all held: the path solve holds the rep's keys there only loosely, so a
  // key that settled somewhere else (a chest fly's end key with the knees bent 45°) comes back to the rest of the rep.
  const isHeld = (name: string) => held[names.indexOf(name)];
  const heldDofs: number[] = [];
  for (const joint of body.joints) {
    const start = joint.dofStart;
    if (joint.kind === "root") {
      // A pelvis that tips with the legs but is held square loosens too: its turn is one unknown.
      if (["root.yaw", "root.roll"].every(isHeld)) heldDofs.push(start + 3, start + 4, start + 5);
      if (["root.x", "root.y", "root.z"].every(isHeld)) heldDofs.push(start, start + 1, start + 2);
      continue;
    }
    const own = keys.filter((key) => key.startsWith(`${joint.name}.`));
    if (joint.kind === "ball") {
      const side = joint.name.slice(-1);
      const arm = joint.name.startsWith("shoulder") ? [`shoulder_${side}.twist`, `upperArm_${side}.x`] : own;
      if (arm.every(isHeld)) heldDofs.push(start, start + 1, start + 2);
      continue;
    }
    joint.dofs.forEach((dof, n) => {
      const name = `${joint.name}.${dof.name}`;
      if (isHeld(name === `${joint.name}.elev` && joint.name.startsWith("clavicle") ? name.replace(".elev", ".rhythm") : name)) heldDofs.push(start + n);
    });
  }
  // With the elbow nearly straight the upper arm's twist and the forearm's turn do one job, and a key solved alone
  // splits it anywhere: a triceps dip's lockout turned the forearm 48° back against the rest of the rep and the
  // shoulder 20° on past it. Held loosely there too, the path solve splits it the way the rest of the rep does.
  for (const k of new Set(parts.flatMap((part) => [part[0], part[part.length - 1]]))) {
    const a = angles(body, knots[k], scratch);
    for (const side of SIDES) {
      if (a[`elbow_${side}.flex`] > STRAIGHT_ELBOW) continue;
      const shoulder = body.joints[body.index[`shoulder_${side}`]].dofStart;
      heldDofs.push(shoulder, shoulder + 1, shoulder + 2, body.joints[body.index[`forearm_${side}`]].dofStart);
    }
  }
  return { count, read, direction, weight, pace, wraps, heldDofs: [...new Set(heldDofs)] };
}
