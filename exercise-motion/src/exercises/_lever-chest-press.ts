import { Vector3 } from "three";
import { SIDES, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import { footContact, type CameraHint, type ExerciseSpec, type FormCheck, type RequiredContact, type Support } from "../exercise";
import { gripCenter, holdGrasp, type Grasp } from "../grasp";
import { handOnLever, hornLoad, leverLoad } from "../levers";
import { deg, type Vec3 } from "../math";
import { hornPlates, machineSpec, type MachineInstance, type PressArmsState } from "../machines";
import { checkFeetPlanted, checkJointWithinAt, checkNeutralNeck, plantBothFeet, plantBothFeetOnPlate, restBackOnPad, sitOnSeat } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, pin, restOnPlane, within, type Goal } from "../solver";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

type Press = (options: Partial<PressArmsState> & { drive?: (frame: Frame) => Partial<PressArmsState> }) => MachineInstance<PressArmsState>;
type Hints = Record<string, number>;

/**
 * Where the lifter is on the machine: sitting upright (`seated`), on the 40° backrest (`reclined`), lying on the
 * flat or declined bench (`lying`, `decline`), or standing on the footplate with his back on the tall pad (`standing`).
 */
export type PressPosture = "seated" | "reclined" | "lying" | "decline" | "standing";

/** How far the elbow sits from the handle it holds, in metres: above (+) it, or ahead (+, toward +Z) of it. */
function elbowFromHandle(body: Body, frame: Frame, grasp: Grasp, axis: "y" | "z") {
  const handle = gripCenter(body, frame, grasp.side, grasp.grip, grasp.handle.radius);
  return frame.pos[body.index[`elbow_${grasp.side}`]][axis] - handle[axis];
}

/**
 * A two-handed press on a machine whose arms turn on axles along X (`chest-shoulder-presses.ts`): the lying, reclined,
 * standing and seated decline presses share everything but the machine, the posture, the grip and the cues.
 */
export function leverChestPress(config: {
  id: string;
  catalogId: string;
  name: string;
  defaultLoadKg: number;
  machine: Press;
  /** The X rotation that presses the arms (the machine's `pressArms` sign). */
  sign: 1 | -1;
  posture: PressPosture;
  /** Which way the thumb leads along the handle; left out, the handle's palm normal alone sets the grip. */
  style?: "overhand" | "neutral";
  /** What loads the arms: the stack lift per radian of press, or plates on each arm's horn. */
  load: { lift: number } | { plates: true };
  seatOffset?: number;
  /** Where the sacrum rests along a lying bench's `back` surface (m from its origin). */
  sacrumAlong?: number;
  /** Which of the elbow's offsets from its handle the forearm keeps near zero: plumb over it or level with it. */
  forearm: "plumb" | "level";
  /** The posture's hints and the arm's at the stretch (`start`, arms on their stops) and at lockout (`end`). */
  hints: { body: Hints; start: Hints; end: Hints };
  stance?: { x: number; heelZ: number };
  pressCue: string;
  lowerCue: string;
  cameraHint?: CameraHint;
}): ExerciseSpec {
  const still = config.machine({ seatOffset: config.seatOffset ?? 0 });
  const pivots = { L: still.pivots!.arm_L, R: still.pivots!.arm_R };
  const bindHandles = { L: still.handles!.handle_L.pos, R: still.handles!.handle_R.pos };
  const radius = Math.hypot(bindHandles.L[1] - pivots.L.origin[1], bindHandles.L[2] - pivots.L.origin[2]);
  const press = (body: Body, grasp: Grasp) => {
    const turn = handOnLever(body, grasp, pivots[grasp.side], bindHandles[grasp.side]);
    return (frame: Frame) => config.sign * deg(turn(frame));
  };
  const id = config.id;
  const machineId = still.id;
  const points = machineSpec(machineId).anchors.points ?? {};
  const hornAt = (side: Side) => still.pointAt(points[`horn_${side}`].pos as Vec3, points[`horn_${side}`].node);
  const onFloor = config.posture !== "standing" && config.posture !== "decline";
  return composeExercise({
    id,
    catalogId: config.catalogId,
    name: config.name,
    defaultLoadKg: config.defaultLoadKg,
    loadUnit: "total",
    machines: (body) => {
      const left = press(body, still.grasp("L", "handle_L"));
      const right = press(body, still.grasp("R", "handle_R"));
      return config.machine({ seatOffset: config.seatOffset ?? 0, drive: (frame) => ({ pressDegL: left(frame), pressDegR: right(frame) }) });
    },
    setup(body, ctx) {
      const machine = ctx.machine! as MachineInstance<PressArmsState>;
      const back = machine.surfaces!.back;
      const grasps = SIDES.map((side) => machine.grasp(side, `handle_${side}`));
      const pressed = press(body, grasps[0]);
      const plates = "plates" in config.load ? hornPlates(machine, config.defaultLoadKg / 2) : null;
      const axis = config.forearm === "plumb" ? "z" : "y";
      const posture = postureGoals(body, machine, config);
      const checks: FormCheck[] = [
        {
          id: "forearms-in-line",
          label: config.forearm === "plumb" ? "Forearms stay plumb under the handles" : "Elbows stay level with the handles",
          cue: config.pressCue,
          evaluate: (context) =>
            everyFrame(context, (frame) => Math.max(...grasps.map((g) => Math.abs(elbowFromHandle(body, frame, g, axis)))) * 100, 8, " cm between elbow and handle"),
        },
        ...SIDES.map((side) =>
          checkJointWithinAt(`lockout-${side}`, `${side === "L" ? "Left" : "Right"} elbow straightens`, config.pressCue, `elbow_${side}.flex`, "peak", 0, 15),
        ),
        {
          id: "wrists-straight",
          label: "Wrists mostly straight",
          cue: "Hold the handles on top of the bases of your palms with mostly straight wrists.",
          evaluate: (context) => everyFrame(context, (_, a) => Math.max(...SIDES.map((s) => Math.abs(deg(a[`wrist_${s}.flex`])))), 25, "° of wrist bend"),
        },
        ...(onFloor ? [checkFeetPlanted("Your feet should be flat on the ground.")] : []),
        checkNeutralNeck("Keep your neck near a neutral position."),
      ];
      return {
        hints: {
          start: { ...config.hints.body, ...config.hints.start },
          end: { ...config.hints.body, ...config.hints.end },
        },
        goals: [
          ...posture.goals,
          ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { style: config.style, weight: 200, align: 16 })),
          mirrored(body, 40),
          ...SIDES.map((s) => angleWithin(body, `clavicle_${s}.prot`, -26, -6, 40)),
          ...SIDES.map((s) => angleWithin(body, `clavicle_${s}.elev`, -6, 12, 40)),
          ...SIDES.map((s) => angleWithin(body, `wrist_${s}.flex`, -22, 22, 30)),
          ...grasps.map((g) => within(({ frame }) => elbowFromHandle(body, frame, g, axis), -0.05, 0.05, 150)),
          lockAngle(body, "neck.flex", config.posture === "lying" || config.posture === "decline" ? 8 : 0, 10),
        ],
        effort: true,
        keyGoals: {
          // The stretch is where the arms come to rest on their stops.
          start: [({ frame, push }) => push((200 * (pressed(frame) - 1)) / 57.3)],
          end: SIDES.map((s) => lockAngle(body, `elbow_${s}.flex`, 5, 40)),
        },
        stiffness: { default: 0.3, root: 0.3 },
        progress: (frame) => pressed(frame) / 57.3,
        ground: posture.ground,
        grasps,
        ...(plates ? { props: plates.props, propState: plates.states } : {}),
        loads: grasps.map((g) =>
          "plates" in config.load
            ? hornLoad(g, 0.5, pivots[g.side], hornAt(g.side), bindHandles[g.side], "press")
            : leverLoad(g, (config.load as { lift: number }).lift / radius / 2, pivots[g.side], config.sign === 1 ? -1 : 1, "press"),
        ),
        support: posture.support(back.normal),
        required: posture.required,
        checks: [...checks, checkControlledLowering(config.lowerCue, "toEnd")],
        tempo: hypertrophyTempo("toEnd"),
        phaseLabels: ["Press", "Lockout", "Return", "Stretch"],
        cameraHint: config.cameraHint ?? { view: "Angle", azimuthDeg: -30, elevationDeg: 20 },
      };
    },
  });
}

function postureGoals(
  body: Body,
  machine: MachineInstance<PressArmsState>,
  config: { posture: PressPosture; sacrumAlong?: number; stance?: { x: number; heelZ: number } },
): { goals: Goal[]; ground: string; support: (normal: number[]) => Support; required: RequiredContact[] } {
  const id = machine.id;
  const back = machine.surfaces!.back;
  const feetOn = (y: number): RequiredContact[] =>
    SIDES.flatMap((side) => (["heel", "ballIn"] as const).map((part) => ({ label: `${side === "L" ? "Left" : "Right"} ${part}`, anchor: `${part}_${side}`, surfaceY: y })));
  const stance = config.stance ?? { x: 0.17, heelZ: 0.3 };
  if (config.posture === "seated" || config.posture === "reclined") {
    const seat = machine.surfaces!.seat;
    return {
      goals: [
        ...plantBothFeet(body, stance.x, stance.heelZ, 0.12, 0, 80),
        ...sitOnSeat(body, seat.origin[1], seat.origin[2] - 0.03, 0.008, 300),
        ...restBackOnPad(body, back, { sacrumAlong: null, occiputAlong: config.posture === "reclined" ? 0.66 : null, weight: 200 }),
        lockAngle(body, "lumbar.flex", -4, 20),
        lockAngle(body, "thoracic.flex", -4, 20),
      ],
      ground: "pelvisBottom",
      support: (normal) => ({ kind: "seated", passive: ["hip", "knee", "ankle"], contacts: [{ kind: "rest", anchors: ["upperBack"], normal: normal as Vec3 }] }),
      required: [
        { label: "Seat", anchor: "pelvisBottom", part: `${id}.seat_pad` },
        { label: "Back pad", anchor: "upperBack", part: `${id}.back_pad` },
        ...feetOn(0),
      ],
    };
  }
  if (config.posture === "lying" || config.posture === "decline") {
    const decline = config.posture === "decline";
    const goals: Goal[] = [
      ...restBackOnPad(body, back, { sacrumAlong: config.sacrumAlong ?? 0, weight: 200 }),
      lockAngle(body, "lumbar.flex", -8, 30),
      lockAngle(body, "thoracic.flex", -6, 30),
    ];
    if (decline) {
      const seat = machine.surfaces!.seat;
      const rollers = [machine.surfaces!.roller_0, machine.surfaces!.roller_1];
      goals.push(
        ...SIDES.flatMap((s) => [
          restOnPlane(body, `thighBack_${s}`, new Vector3(...seat.origin), new Vector3(...seat.normal), 120, 0.006),
          // The knees bent over the upper roller, which sits deep in their crease 15 cm from the joint, and the fronts of
          // the shins against the lower one from behind.
          pin(body, `knee_${s}`, () => new Vector3(s === "L" ? 0.12 : -0.12, rollers[0].origin[1] + 0.094, rollers[0].origin[2] + 0.036), 80),
          pin(body, `shinFront_${s}`, () => new Vector3(s === "L" ? 0.13 : -0.13, rollers[1].origin[1], rollers[1].origin[2] + 0.004), 60),
        ]),
      );
    } else {
      goals.push(...plantBothFeet(body, stance.x, stance.heelZ, 0.3, 0, 80));
    }
    return {
      goals,
      ground: "sacrum",
      support: () => ({ kind: "lying", passive: ["lumbar", "thoracic", "neck", "hip", "knee", "ankle"] }),
      required: [
        { label: "Upper back", anchor: "upperBack", part: `${id}.back_pad` },
        { label: "Buttocks", anchor: "sacrum", part: `${id}.back_pad` },
        ...(decline ? SIDES.map((s) => ({ label: `${s === "L" ? "Left" : "Right"} shin`, anchor: `shinFront_${s}`, part: `${id}.roller_1` })) : feetOn(0)),
      ],
    };
  }
  const plate = machine.surfaces!.footplate;
  return {
    goals: [
      ...plantBothFeetOnPlate(body, plate, stance.x, stance.heelZ, 0.12, 80),
      ...SIDES.map((s) => angleWithin(body, `knee_${s}.flex`, 5, 12, 40)),
      restOnPlane(body, "upperBack", new Vector3(...back.origin), new Vector3(...back.normal), 200, 0.008),
      restOnPlane(body, "sacrum", new Vector3(...back.origin), new Vector3(...back.normal), 150, 0.008),
      lockAngle(body, "lumbar.flex", -4, 20),
      lockAngle(body, "thoracic.flex", -4, 20),
    ],
    ground: "heel_L",
    support: (normal) => ({
      kind: "planted",
      contacts: [footContact("L"), footContact("R"), { kind: "rest", anchors: ["upperBack", "sacrum"], normal: normal as Vec3 }],
    }),
    required: [{ label: "Back pad", anchor: "upperBack", part: `${id}.back_pad` }, ...feetOn(plate.origin[1])],
  };
}

