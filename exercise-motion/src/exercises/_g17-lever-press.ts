import { Vector3 } from "three";
import { anchorPoint, clavicleRhythm, SIDES, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import { footContact, type CameraHint, type ExerciseSpec, type FormCheck, type RequiredContact, type Support } from "../exercise";
import { graspHandleAt, gripCenter, holdGrasp, type Grasp } from "../grasp";
import { handOnLever, hornLoad, leverLoad } from "../levers";
import { deg, rad, type Vec3 } from "../math";
import { hornPlates, machineSpec, type MachineInstance, type PressArmsState } from "../machines";
import { checkFeetPlanted, checkJointWithinAt, checkNeutralNeck, handOnThigh, plantBothFeet, plantBothFeetOnPlate, restBackOnPad, sitOnSeat } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, keepApart, lockAngle, mirrored, pin, restOnPlane, within, type Goal } from "../solver";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

type Press = (options: Partial<PressArmsState> & { drive?: (frame: Frame) => Partial<PressArmsState> }) => MachineInstance<PressArmsState>;
type Hints = Record<string, number>;

/**
 * Where the lifter is on the machine: upright on a seat (`seated`), lying back on a 40° backrest (`reclined`), on the
 * flat bench with the feet down (`lying`) or the legs held up (`feetUp`), on the declined bench with the knees hooked
 * (`decline`), or standing on the footplate with the back on the pad (`standing`).
 */
export type PressPosture = "seated" | "reclined" | "lying" | "feetUp" | "decline" | "standing";

/** Which of the elbow's offsets from its hand the cue keeps near zero: level with it, or plumb under it. */
export type ForearmLine = "level" | "plumb" | "press";

export interface LeverPressConfig {
  id: string;
  catalogId: string;
  name: string;
  defaultLoadKg: number;
  loadUnit: "total" | "perSide";
  machine: Press;
  /** The X rotation that presses the arms, as the machine's state turns them. */
  sign: 1 | -1;
  /** The press state at which an arm sits on its stop, where the weight rests. */
  stop?: number;
  /** Which handle pair the hands hold (`handle_*` or `neutral_*`) and how. */
  handle?: "handle" | "neutral";
  style: "overhand" | "neutral";
  /** Where the hand sits along its handle, metres from its centre: outward positive on a handle across X, else along its axis. */
  at?: number;
  /** Both arms, or only the right one. */
  arms: "both" | "right";
  /** On a one-arm press, where the free left hand goes: on the idle arm's handle, held on its stop, or on the thigh. */
  idle?: "handle" | "thigh";
  /** Where the idle arm rests, in degrees of press: its stop unless the stop is set short of it. */
  idleAt?: number;
  /** A stack lifting `lift` metres per radian of the arms' mean press, or plates on each arm's horn. */
  load: { lift: number } | { plates: true };
  seatOffset?: number;
  /** How far forward of the backrest's corner the buttocks sit on a reclined seat, metres. */
  seatSlide?: number;
  posture: PressPosture;
  stance?: { x: number; heelZ: number };
  forearm: ForearmLine;
  /** The lifter's body and each arm at the stretch (`start`) and at lockout (`end`). */
  hints: { body: Hints; start: Hints; end: Hints };
  /** Where the arms start: how far off their stop, in degrees of press. */
  startPress?: [number, number];
  /** The elbows' bend at the stretch, degrees. */
  startElbow?: [number, number];
  /** How far the upper arms are raised from the sides at the stretch, degrees of `shoulder.elev`. */
  startElev?: [number, number];
  /** How far the forearms rise above level at the stretch, elbow to wrist seen from the side, degrees. */
  startForearm?: { range: [number, number]; cue: string };
  /** Upper arms behind (-) the chest at the stretch, degrees of `shoulder.plane`. */
  startPlane?: [number, number];
  /** Where the handles sit at the stretch, as a band of the chest in the thorax's frame (y, m) and the cue. */
  handleBand: { lo: number; hi: number; label: string; cue: string; along?: Vec3 };
  cues: {
    press: string;
    lower: string;
    wrists: string;
    blades: string;
    forearm: string;
    feet?: string;
    neck: string;
    torso?: string;
    grip?: { lo: number; hi: number; cue: string };
  };
  extraChecks?: (body: Body, grasps: Grasp[]) => FormCheck[];
  extraGoals?: (body: Body, grasps: Grasp[]) => Goal[];
  cameraHint?: CameraHint;
}

/** The working hands: both, or the right alone. */
const working = (config: LeverPressConfig): Side[] => (config.arms === "both" ? SIDES : ["R"]);

/** How far the elbow sits above (+) the hand it holds with, in metres, or ahead of it (+Z), or across its press line. */
function elbowOff(body: Body, frame: Frame, grasp: Grasp, axis: "y" | "z") {
  const hand = gripCenter(body, frame, grasp.side, grasp.grip, grasp.handle.radius);
  return frame.pos[body.index[`elbow_${grasp.side}`]][axis] - hand[axis];
}

/** How far the forearm rises above level, elbow to wrist, seen from the side, in degrees. */
function forearmRise(body: Body, frame: Frame, side: Side) {
  const elbow = frame.pos[body.index[`elbow_${side}`]];
  const wrist = frame.pos[body.index[`wrist_${side}`]];
  return deg(Math.atan2(wrist.y - elbow.y, wrist.z - elbow.z));
}

/** The angle between the forearm and the line the handle travels on, seen from the side, in degrees. */
function offPressLine(body: Body, frame: Frame, grasp: Grasp, pivot: Vec3) {
  const elbow = frame.pos[body.index[`elbow_${grasp.side}`]];
  const hand = gripCenter(body, frame, grasp.side, grasp.grip, grasp.handle.radius);
  const forearm = Math.atan2(hand.y - elbow.y, hand.z - elbow.z);
  // The handle moves square to its radius from the axle, the way it is pressed.
  const radius = new Vector3(0, hand.y - pivot[1], hand.z - pivot[2]);
  const a = Math.atan2(radius.z, -radius.y);
  const b = Math.atan2(-radius.z, radius.y);
  const diff = (x: number) => Math.abs(deg(Math.atan2(Math.sin(forearm - x), Math.cos(forearm - x))));
  return Math.min(diff(a), diff(b));
}

/** The collarbone's lift above what scapulohumeral rhythm gives its arm, in radians. */
const girdleLift = (angles: Record<string, number>, side: Side) =>
  angles[`clavicle_${side}.elev`] - rad(clavicleRhythm(deg(angles[`shoulder_${side}.elev`])));

/**
 * A one-arm press keeps the body square and still, as two-arm ones do by symmetry: the pelvis centred and facing
 * front, the spine and neck neither bent sideways nor turned, and the legs alike.
 */
function squareBody(body: Body, weight: number): Goal {
  const zero: number[] = [0, 4, 5];
  const pairs: [number, number, number][] = [];
  for (const joint of body.joints) {
    if (joint.side === null && joint.kind === "ball") zero.push(joint.dofStart + 1, joint.dofStart + 2);
    if (joint.side !== "L" || !/^(hip|knee|ankle|toes)_/.test(joint.name)) continue;
    const twin = body.joints[body.index[`${joint.name.slice(0, -2)}_R`]];
    if (joint.kind === "ball") pairs.push([joint.dofStart, twin.dofStart, 1], [joint.dofStart + 1, twin.dofStart + 1, -1], [joint.dofStart + 2, twin.dofStart + 2, -1]);
    else joint.dofs.forEach((_, n) => pairs.push([joint.dofStart + n, twin.dofStart + n, 1]));
  }
  return ({ q, push }) => {
    for (const [left, right, sign] of pairs) push(weight * (q[left] - sign * q[right]));
    for (const index of zero) push(weight * q[index]);
  };
}

/**
 * A press on a machine whose arms turn on axles along X: the seated, reclined, lying, decline and standing chest and
 * incline presses share everything but the machine, the posture, the grip, which arms work and the catalog's cues.
 */
export function leverPress(config: LeverPressConfig): ExerciseSpec {
  const seatOffset = config.seatOffset ?? 0;
  const still = config.machine({ seatOffset });
  const key = config.handle ?? "handle";
  const pivots = { L: still.pivots!.arm_L, R: still.pivots!.arm_R };
  const bindHandles = { L: still.handles![`${key}_L`].pos, R: still.handles![`${key}_R`].pos };
  const radius = Math.hypot(bindHandles.L[1] - pivots.L.origin[1], bindHandles.L[2] - pivots.L.origin[2]);
  const stop = config.stop ?? 0;
  const sides = working(config);
  const press = (body: Body, grasp: Grasp) => {
    const turn = handOnLever(body, grasp, pivots[grasp.side], bindHandles[grasp.side]);
    return (frame: Frame) => config.sign * deg(turn(frame));
  };
  const points = machineSpec(still.id).anchors.points ?? {};
  const hornAt = (side: Side) => still.pointAt(points[`horn_${side}`].pos as Vec3, points[`horn_${side}`].node);
  const across = Math.abs(still.handles![`${key}_L`].axis[0]) > 0.9;
  const atOf = (side: Side) => (config.at === undefined ? undefined : side === "L" || !across ? config.at : -config.at);
  return composeExercise({
    id: config.id,
    catalogId: config.catalogId,
    name: config.name,
    defaultLoadKg: config.defaultLoadKg,
    loadUnit: config.loadUnit,
    laterality: config.arms === "both" ? "bilateral" : "unilateral",
    machines: (body) => {
      const left = press(body, still.grasp("L", `${key}_L`));
      const right = press(body, still.grasp("R", `${key}_R`));
      return config.machine({
        seatOffset,
        drive: (frame) => ({ pressDegL: config.arms === "both" ? left(frame) : (config.idleAt ?? stop), pressDegR: right(frame) }),
      });
    },
    setup(body, ctx) {
      const machine = ctx.machine! as MachineInstance<PressArmsState>;
      const back = machine.surfaces!.back;
      const onThigh = config.arms === "right" && config.idle === "thigh";
      const grasps = SIDES.filter((side) => !onThigh || side === "R").map((side) => machine.grasp(side, `${key}_${side}`));
      const workers = grasps.filter((g) => sides.includes(g.side));
      const thigh = onThigh ? handOnThigh(body, "L") : null;
      const lead = workers[workers.length - 1];
      const pressed = press(body, lead);
      const idle = config.arms === "both" || onThigh ? null : press(body, grasps[0]);
      const plates = "plates" in config.load ? hornPlates(machine, config.arms === "both" && config.loadUnit === "total" ? config.defaultLoadKg / 2 : config.defaultLoadKg) : null;
      const axis = config.forearm === "plumb" ? "z" : "y";
      const offLine = (frame: Frame, g: Grasp) =>
        config.forearm === "press" ? offPressLine(body, frame, g, pivots[g.side].origin) : Math.abs(elbowOff(body, frame, g, axis)) * 100;
      const posture = postureOf(body, machine, config);
      const onBack = ["lying", "feetUp", "decline"].includes(config.posture);
      // The engine's neutral grip points the thumb toward +Z or up, the way an upright lifter faces; lying back, the
      // head is the other way, so the palm goal alone turns the hand.
      const thumbFree = config.style === "neutral" && (onBack || config.posture === "reclined");
      const backOrigin = new Vector3(...back.origin);
      const backNormal = new Vector3(...back.normal);
      const offPad = (frame: Frame, anchor: string) => anchorPoint(body, frame, anchor).sub(backOrigin).dot(backNormal);
      const name = (s: Side) => (s === "L" ? "Left" : "Right");
      const checks: FormCheck[] = [
        {
          id: "handle-height",
          label: config.handleBand.label,
          cue: config.handleBand.cue,
          evaluate: ({ frames, top }) => {
            const frame = frames[top];
            const ys = workers.map((g) => {
              const hand = gripCenter(body, frame, g.side, g.grip, g.handle.radius);
              const toLocal = frame.rot[body.index.thoracic].clone().invert();
              const local = hand.clone().sub(frame.pos[body.index.thoracic]).applyQuaternion(toLocal);
              if (!config.handleBand.along) return local.y;
              // Seen along the press: where its line through the hand meets the chest's frontal plane.
              const dir = new Vector3(...config.handleBand.along).applyQuaternion(toLocal);
              return local.y - (local.z / dir.z) * dir.y;
            });
            const pass = ys.every((y) => y >= config.handleBand.lo && y <= config.handleBand.hi);
            return { pass, measured: `handles ${ys.map((y) => (y * 100).toFixed(0)).join(", ")} cm up the chest (band ${config.handleBand.lo * 100}–${config.handleBand.hi * 100})` };
          },
        },
        {
          id: "forearms-in-line",
          label:
            config.forearm === "plumb" ? "Forearms stay plumb under the handles" : config.forearm === "level" ? "Elbows stay level with the handles" : "Forearms stay in line with the press",
          cue: config.cues.forearm,
          evaluate: (context) =>
            everyFrame(
              context,
              (frame, a) => Math.max(...workers.map((g) => (config.forearm === "press" && a[`elbow_${g.side}.flex`] < rad(30) ? 0 : offLine(frame, g)))),
              config.forearm === "press" ? 15 : 7,
              config.forearm === "press" ? "° between forearm and press path" : " cm between elbow and handle",
            ),
        },
        ...sides.map((s) => checkJointWithinAt(`lockout-${s}`, `${name(s)} elbow straightens`, config.cues.press, `elbow_${s}.flex`, "peak", 0, 12)),
        {
          id: "wrists-straight",
          label: "Wrists mostly straight",
          cue: config.cues.wrists,
          evaluate: (context) => everyFrame(context, (_, a) => Math.max(...sides.map((s) => Math.abs(deg(a[`wrist_${s}.flex`])))), 25, "° of wrist bend"),
        },
        {
          id: "blades-back",
          label: "Shoulder blades stay pulled back",
          cue: config.cues.blades,
          evaluate: (context) => everyFrame(context, (_, a) => Math.max(...SIDES.map((s) => deg(a[`clavicle_${s}.prot`]))), -6, "° of protraction"),
        },
        {
          id: "back-on-pad",
          label: "Back stays on the pad",
          cue: config.cues.blades,
          evaluate: (context) => everyFrame(context, (frame) => offPad(frame, "upperBack") * 100, 1.5, " cm off the pad"),
        },
        ...(config.startPlane
          ? [
              {
                id: "elbows-back",
                label: "Elbows start back",
                cue: config.handleBand.cue,
                evaluate: ({ angles, top }) => {
                  const plane = Math.max(...sides.map((s) => deg(angles[top][`shoulder_${s}.plane`])));
                  return { pass: plane <= config.startPlane![1], measured: `upper arms at ${plane.toFixed(0)}° of plane at the start` };
                },
              } satisfies FormCheck,
            ]
          : []),
        ...(config.cues.grip
          ? [
              {
                id: "grip-width",
                label: "Grip width",
                cue: config.cues.grip.cue,
                evaluate: ({ frames, top }) => {
                  const frame = frames[top];
                  const shoulders = anchorPoint(body, frame, "shoulderSide_L").distanceTo(anchorPoint(body, frame, "shoulderSide_R"));
                  const hands = sides.map((s) => {
                    const g = grasps.find((x) => x.side === s)!;
                    const hand = gripCenter(body, frame, g.side, g.grip, g.handle.radius);
                    return 2 * Math.abs(hand.x - frame.pos[0].x);
                  });
                  const ratio = Math.min(...hands) / shoulders;
                  return { pass: ratio >= config.cues.grip!.lo && ratio <= config.cues.grip!.hi, measured: `${ratio.toFixed(2)} shoulder widths between the grips` };
                },
              } satisfies FormCheck,
            ]
          : []),
        ...(config.cues.torso
          ? [
              {
                id: "torso-square",
                label: "Torso not twisted",
                cue: config.cues.torso,
                evaluate: (context) =>
                  everyFrame(context, (_, a) => Math.abs(deg(a["lumbar.twist"])) + Math.abs(deg(a["thoracic.twist"])), 8, "° of trunk twist"),
              } satisfies FormCheck,
            ]
          : []),
        ...(config.startForearm
          ? [
              {
                id: "forearm-angle",
                label: `Forearms start ${config.startForearm.range[0]}–${config.startForearm.range[1]}° above level`,
                cue: config.startForearm.cue,
                evaluate: ({ frames, top }) => {
                  const rise = sides.map((s) => forearmRise(body, frames[top], s));
                  const [lo, hi] = config.startForearm!.range;
                  return { pass: rise.every((r) => r >= lo - 5 && r <= hi + 5), measured: `forearms ${rise.map((r) => r.toFixed(0)).join(", ")}° above level at the start` };
                },
              } satisfies FormCheck,
            ]
          : []),
        ...(config.cues.feet ? [checkFeetPlanted(config.cues.feet, SIDES, posture.floorY)] : []),
        checkNeutralNeck(config.cues.neck),
        ...(config.extraChecks?.(body, grasps) ?? []),
      ];
      const startPress = config.startPress ?? [stop, stop + 2];
      const pron = config.hints.start["forearm.pron"] ?? config.hints.start["forearm_R.pron"] ?? 0;
      return {
        hints: {
          start: { ...config.hints.body, ...config.hints.start },
          end: { ...config.hints.body, ...config.hints.end },
        },
        goals: [
          ...posture.goals,
          ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { style: thumbFree ? undefined : config.style, weight: onBack || config.posture === "reclined" || config.forearm === "press" ? 400 : 200, align: 16, at: atOf(g.side) })),
          // A short handle held at one place along it: the hand squeezes it there through the rep.
          ...grasps.map((g): Goal => ({ frame, q, push }) => {
            const { props, states } = ctx.live!(frame, q);
            const h = graspHandleAt(g, props, states);
            const along = gripCenter(body, frame, g.side, g.grip, g.handle.radius).sub(h.pos).dot(h.axis);
            push(2000 * (along - (atOf(g.side) ?? 0)));
          }),
          ...(config.arms === "both" ? [mirrored(body, 40)] : idle ? [within(({ frame }) => idle(frame), (config.idleAt ?? stop) - 0.5, (config.idleAt ?? stop) + 0.5, 300 / 57.3)] : []),
          ...(thigh ? [...thigh.goals, keepApart(body, [["upperarm_L", "chest"]])] : []),
          // "Maintain this posture throughout your set": the blades held back and set down, the collarbone riding its arm.
          ...SIDES.map((s) => (onBack || config.posture === "reclined" ? angleWithin(body, `clavicle_${s}.prot`, -14, -11, 60) : angleWithin(body, `clavicle_${s}.prot`, -18, -8, 40))),
          ...SIDES.map((s) => within(({ angles }) => girdleLift(angles, s), rad(-6), rad(-2), 80)),
          ...sides.map((s) => angleWithin(body, `wrist_${s}.flex`, -20, 20, 30)),
          // The grip doesn't turn in the hand: the forearm keeps the roll it took the handle with.
          ...(config.forearm === "press" ? sides.map((s) => angleWithin(body, `forearm_${s}.pron`, pron - 12, pron + 12, 20)) : []),
          ...workers.map((g) =>
            config.forearm === "press"
              ? // Near lockout the forearm lies along the straight arm, wherever the handle's path points.
                within(({ frame, angles }) => (angles[`elbow_${g.side}.flex`] < rad(30) ? 0 : rad(offPressLine(body, frame, g, pivots[g.side].origin))), 0, rad(12), 100)
              : within(({ frame }) => elbowOff(body, frame, g, axis), config.forearm === "level" ? -0.005 : -0.025, config.forearm === "level" ? 0.035 : 0.025, 300),
          ),
          ...(config.arms === "both" ? [] : [squareBody(body, 150)]),
          ...(config.extraGoals?.(body, grasps) ?? []),
        ],
        effort: true,
        steady: posture.steady,
        keyGoals: {
          start: [
            within(({ frame }) => pressed(frame), startPress[0], startPress[1], 200 / 57.3),
            ...(config.startElev ? sides.map((s) => angleWithin(body, `shoulder_${s}.elev`, config.startElev![0], config.startElev![1], 40)) : []),
            ...(config.startElbow ? sides.map((s) => angleWithin(body, `elbow_${s}.flex`, config.startElbow![0], config.startElbow![1], 40)) : []),
            ...(config.startPlane ? sides.map((s) => angleWithin(body, `shoulder_${s}.plane`, config.startPlane![0], config.startPlane![1], 40)) : []),
            ...(config.startForearm ? sides.map((s) => within(({ frame }) => forearmRise(body, frame, s), config.startForearm!.range[0], config.startForearm!.range[1], 2)) : []),
          ],
          end: sides.map((s) => lockAngle(body, `elbow_${s}.flex`, 5, 40)),
        },
        stiffness: { default: 0.3, root: 0.3 },
        progress: (frame) => pressed(frame) / 57.3,
        ground: posture.ground,
        grasps,
        ...(plates ? { props: plates.props, propState: plates.states } : {}),
        loads: workers.map((g) => {
          // A one-arm press logs that arm's weight; a two-arm one logs each side's, or the total split between them.
          const perHand = config.arms === "both" && config.loadUnit === "total" ? 0.5 : 1;
          return "plates" in config.load
            ? hornLoad(g, perHand, pivots[g.side], hornAt(g.side), bindHandles[g.side], "press")
            : leverLoad(g, (perHand * config.load.lift) / radius, pivots[g.side], config.sign === 1 ? -1 : 1, "press");
        }),
        support: { ...posture.support(back.normal as Vec3), ...(thigh ? { braces: [thigh.brace] } : {}) },
        ...(thigh ? { grips: { L: "open" as const, R: lead.grip } } : {}),
        required: posture.required,
        checks: [...checks, checkControlledLowering(config.cues.lower, "toEnd")],
        tempo: hypertrophyTempo("toEnd"),
        phaseLabels: ["Press", "Lockout", "Return", "Stretch"],
        cameraHint: config.cameraHint ?? { view: "Angle", azimuthDeg: -30, elevationDeg: 20 },
      };
    },
  });
}

function postureOf(
  body: Body,
  machine: MachineInstance<PressArmsState>,
  config: LeverPressConfig,
): { goals: Goal[]; ground: string; floorY: number; support: (normal: Vec3) => Support; required: RequiredContact[]; steady?: ((frame: Frame) => number)[] } {
  const id = machine.id;
  const back = machine.surfaces!.back;
  const feetOn = (y: number): RequiredContact[] =>
    SIDES.flatMap((side) => (["heel", "ballIn"] as const).map((part) => ({ label: `${side === "L" ? "Left" : "Right"} ${part}`, anchor: `${part}_${side}`, surfaceY: y })));
  const stance = config.stance ?? { x: 0.16, heelZ: 0.3 };
  const spine = [lockAngle(body, "lumbar.flex", -4, 20), lockAngle(body, "thoracic.flex", -4, 20)];
  if (config.posture === "seated" || config.posture === "reclined") {
    const seat = machine.surfaces!.seat;
    return {
      goals: [
        ...plantBothFeet(body, stance.x, stance.heelZ, 0.1, 0, 80),
        ...(config.posture === "seated"
          ? [restOnPlane(body, "pelvisBottom", new Vector3(...seat.origin), new Vector3(...seat.normal), 300, 0.008)]
          : sitOnSeat(body, seat.origin[1], seat.origin[2] - 0.03 + (config.seatSlide ?? 0), 0.008, 300)),
        ...restBackOnPad(body, back, { sacrumAlong: null, occiputAlong: config.posture === "reclined" ? 0.66 : null, weight: 200 }),
        ...spine,
        lockAngle(body, "neck.flex", 0, 6),
      ],
      ground: "pelvisBottom",
      floorY: 0,
      steady: [
        (frame) => anchorPoint(body, frame, "pelvisBottom").z,
        (frame) => anchorPoint(body, frame, "pelvisBottom").x,
        (frame) => anchorPoint(body, frame, "upperBack").y,
        ...(config.posture === "reclined" ? [(frame: Frame) => anchorPoint(body, frame, "sacrum").y, (frame: Frame) => anchorPoint(body, frame, "upperBack").z] : []),
      ],
      support: (normal) => ({ kind: "seated", passive: ["hip", "knee", "ankle"], contacts: [{ kind: "rest", anchors: ["upperBack"], normal }] }),
      required: [
        { label: "Seat", anchor: "pelvisBottom", part: `${id}.seat_pad` },
        { label: "Back pad", anchor: "upperBack", part: `${id}.back_pad` },
        ...feetOn(0),
      ],
    };
  }
  if (config.posture === "standing") {
    const plate = machine.surfaces!.footplate;
    return {
      goals: [
        ...plantBothFeetOnPlate(body, plate, stance.x, stance.heelZ, 0.1, 80),
        ...SIDES.map((s) => angleWithin(body, `knee_${s}.flex`, 3, 10, 40)),
        restOnPlane(body, "upperBack", new Vector3(...back.origin), new Vector3(...back.normal), 200, 0.008),
        restOnPlane(body, "sacrum", new Vector3(...back.origin), new Vector3(...back.normal), 150, 0.008),
        ...spine,
        lockAngle(body, "neck.flex", 0, 6),
      ],
      ground: "heel_L",
      floorY: plate.origin[1],
      support: (normal) => ({ kind: "planted", contacts: [footContact("L"), footContact("R"), { kind: "rest", anchors: ["upperBack", "sacrum"], normal }] }),
      required: [{ label: "Back pad", anchor: "upperBack", part: `${id}.back_pad` }, ...feetOn(plate.origin[1])],
    };
  }
  const goals: Goal[] = [
    ...restBackOnPad(body, back, { sacrumAlong: 0, weight: 200 }),
    lockAngle(body, "lumbar.flex", -6, 30),
    lockAngle(body, "thoracic.flex", -4, 30),
    lockAngle(body, "neck.flex", 6, 10),
  ];
  const required: RequiredContact[] = [
    { label: "Upper back", anchor: "upperBack", part: `${id}.back_pad` },
    { label: "Buttocks", anchor: "sacrum", part: `${id}.back_pad` },
  ];
  if (config.posture === "lying") {
    goals.push(...plantBothFeet(body, stance.x, stance.heelZ, 0.3, 0, 80));
    required.push(...feetOn(0));
  }
  if (config.posture === "feetUp") {
    // "While your thighs are on the pad": legs straight and together along the bench, the feet past its end.
    goals.push(
      ...SIDES.flatMap((s) => [
        angleWithin(body, `hip_${s}.flex`, 0, 10, 60),
        angleWithin(body, `knee_${s}.flex`, 3, 10, 60),
        // "with your legs close together": the thighs touch, but no closer.
        angleWithin(body, `hip_${s}.abd`, 1, 4, 60),
        restOnPlane(body, `thighBack_${s}`, new Vector3(...back.origin), new Vector3(...back.normal), 120, 0.006),
      ]),
    );
  }
  if (config.posture === "decline") {
    const seat = machine.surfaces!.seat;
    const rollers = [machine.surfaces!.roller_0, machine.surfaces!.roller_1];
    goals.push(
      ...SIDES.flatMap((s) => [
        restOnPlane(body, `thighBack_${s}`, new Vector3(...seat.origin), new Vector3(...seat.normal), 120, 0.006),
        // The knees bent over the upper roller, deep in their crease, and the fronts of the shins against the lower one.
        pin(body, `knee_${s}`, () => new Vector3(s === "L" ? 0.12 : -0.12, rollers[0].origin[1] + 0.094, rollers[0].origin[2] + 0.036), 80),
        pin(body, `shinFront_${s}`, () => new Vector3(s === "L" ? 0.13 : -0.13, rollers[1].origin[1], rollers[1].origin[2] + 0.004), 60),
      ]),
    );
    required.push(...SIDES.map((s) => ({ label: `${s === "L" ? "Left" : "Right"} shin`, anchor: `shinFront_${s}`, part: `${id}.roller_1` })));
  }
  return {
    goals,
    ground: "sacrum",
    floorY: 0,
    support: () => ({ kind: "lying", passive: ["lumbar", "thoracic", "neck", "hip", "knee", "ankle"] }),
    required,
    steady: [
      (frame) => anchorPoint(body, frame, "sacrum").z,
      (frame) => anchorPoint(body, frame, "sacrum").x,
      (frame) => anchorPoint(body, frame, "upperBack").z,
    ],
  };
}

/** The handle's height up the chest, in the thorax's frame, as the catalog names it. */
export const CHEST_BANDS = {
  lowerHalf: { lo: 0.06, hi: 0.17 },
  lowest: { lo: 0.04, hi: 0.1 },
  middleToUpper: { lo: 0.13, hi: 0.25 },
  upper: { lo: 0.2, hi: 0.28 },
  middle: { lo: 0.1, hi: 0.22 },
  lowerToMiddle: { lo: 0.06, hi: 0.2 },
};
