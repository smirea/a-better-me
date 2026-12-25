import { Vector3 } from "three";
import { SIDES, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import { footContact, type ExerciseSpec, type FormCheck } from "../exercise";
import { gripCenter, holdGrasp, type Grasp } from "../grasp";
import { handOnLever, hornLoad, leverLoad } from "../levers";
import { deg, type Vec3 } from "../math";
import { hornPlates, machineSpec, type FlyState, type MachineInstance } from "../machines";
import { checkFeetPlanted, checkNeutralNeck, plantBothFeet, plantBothFeetOnPlate, restBackOnPad, sitOnSeat } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, balance, lockAngle, mirrored, within } from "../solver";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

type Fly = (options: Partial<FlyState> & { drive?: (frame: Frame) => Partial<FlyState> }) => MachineInstance<FlyState>;

/** How thick the closed fingers are around a handle. */
const FINGERS = 0.024;

/** The gap between the two closed hands, in metres. */
export function handGap(body: Body, frame: Frame, grasps: Grasp[]) {
  const [l, r] = grasps.map((g) => gripCenter(body, frame, g.side, g.grip, g.handle.radius));
  return l.distanceTo(r) - grasps.reduce((sum, g) => sum + g.handle.radius + FINGERS, 0);
}

/**
 * A two-arm flye on a machine whose arms close about tilted axles (`chest-shoulder-flyes.ts`): the incline fly,
 * reclined on its backrest with plates on horns, and the standing pec fly, on its footplate with a stack.
 */
export function machineFly(config: {
  id: string;
  catalogId: string;
  name: string;
  defaultLoadKg: number;
  machine: Fly;
  posture: "reclined" | "standing";
  /** Which way the thumb leads along the handle; left out, the handle's palm normal alone sets the grip. */
  style?: "neutral" | "overhand";
  /** Stack lift per radian of the arms' mean close, or plates on each arm's horn. */
  load: { lift: number } | { plates: true };
  hints: { body: Record<string, number>; start: Record<string, number>; end: Record<string, number> };
  stance: { x: number; heelZ: number };
  closeCue: string;
  openCue: string;
}): ExerciseSpec {
  const still = config.machine({});
  const pivots = { L: still.pivots!.arm_L, R: still.pivots!.arm_R };
  const bindHandles = { L: still.handles!.handle_L.pos as Vec3, R: still.handles!.handle_R.pos as Vec3 };
  const radius = (side: Side) => {
    const p = new Vector3(...pivots[side].origin);
    const a = new Vector3(...pivots[side].axis).normalize();
    const d = new Vector3(...bindHandles[side]).sub(p);
    return d.sub(a.multiplyScalar(d.dot(a))).length();
  };
  const points = machineSpec(still.id).anchors.points ?? {};
  const hornAt = (side: Side) => still.pointAt(points[`horn_${side}`].pos as Vec3, points[`horn_${side}`].node);
  // arm_L closes turning negatively about its axle, arm_R positively.
  const closing = (body: Body, grasp: Grasp) => {
    const turn = handOnLever(body, grasp, pivots[grasp.side], bindHandles[grasp.side]);
    const sign = grasp.side === "L" ? -1 : 1;
    return (frame: Frame) => sign * deg(turn(frame));
  };
  return composeExercise({
    id: config.id,
    catalogId: config.catalogId,
    name: config.name,
    defaultLoadKg: config.defaultLoadKg,
    loadUnit: "total",
    machines: (body) => {
      const left = closing(body, still.grasp("L", "handle_L"));
      const right = closing(body, still.grasp("R", "handle_R"));
      return config.machine({ drive: (frame) => ({ closeDegL: left(frame), closeDegR: right(frame) }) });
    },
    setup(body, ctx) {
      const machine = ctx.machine! as MachineInstance<FlyState>;
      const grasps = SIDES.map((side) => machine.grasp(side, `handle_${side}`));
      const closed = closing(body, grasps[0]);
      const plates = "plates" in config.load ? hornPlates(machine, config.defaultLoadKg / 2) : null;
      const reclined = config.posture === "reclined";
      const back = machine.surfaces!.back;
      const postureGoals = reclined
        ? [
            ...plantBothFeet(body, config.stance.x, config.stance.heelZ, 0.12, 0, 80),
            ...sitOnSeat(body, machine.surfaces!.seat.origin[1], machine.surfaces!.seat.origin[2] - 0.05, 0.008, 300),
            ...restBackOnPad(body, back!, { sacrumAlong: null, occiputAlong: 0.66, weight: 200 }),
          ]
        : [
            ...plantBothFeetOnPlate(body, machine.surfaces!.footplate, config.stance.x, config.stance.heelZ, 0.15, 80),
            // The weight over the balls of the feet, so the calves hold the lean all through the rep.
            balance(body, [], machine.surfaces!.footplate.origin[2] + config.stance.heelZ + 0.12, 60),
          ];
      const checks: FormCheck[] = [
        {
          id: "hands-meet",
          label: "Hands come together",
          cue: config.closeCue,
          evaluate: ({ frames, bottom }) => {
            const gap = handGap(body, frames[bottom], grasps) * 100;
            return { pass: gap <= 6, measured: `hands ${gap.toFixed(1)} cm apart at the finish` };
          },
        },
        {
          id: "elbows-soft",
          label: "Slight bend in the elbows",
          cue: config.closeCue,
          evaluate: (context) =>
            everyFrame(context, (_, a) => Math.max(...SIDES.map((s) => Math.max(0, deg(a[`elbow_${s}.flex`]) - 35))), 0, "° past a slight bend"),
        },
        ...(reclined ? [checkFeetPlanted("Keep your feet flat on the ground.")] : []),
        checkNeutralNeck("Keep your neck near a neutral position."),
      ];
      return {
        hints: { start: { ...config.hints.body, ...config.hints.start }, end: { ...config.hints.body, ...config.hints.end } },
        goals: [
          ...postureGoals,
          ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { style: config.style, weight: 500, align: 16 })),
          mirrored(body, 40),
          ...SIDES.map((s) => angleWithin(body, `clavicle_${s}.prot`, -26, 0, 30)),
          ...SIDES.map((s) => angleWithin(body, `clavicle_${s}.elev`, -6, 12, 30)),
          ...SIDES.map((s) => angleWithin(body, `elbow_${s}.flex`, 8, 28, 40)),
          ...SIDES.map((s) => angleWithin(body, `wrist_${s}.flex`, -20, 20, 30)),
          lockAngle(body, "lumbar.flex", reclined ? -4 : 2, 20),
          lockAngle(body, "thoracic.flex", -4, 20),
          lockAngle(body, "neck.flex", 0, 6),
        ],
        effort: true,
        keyGoals: {
          start: [({ frame, push }) => push((200 * closed(frame)) / 57.3)],
          end: [within(({ frame }) => handGap(body, frame, grasps), 0.004, 0.03, 400)],
        },
        stiffness: { default: 0.3, root: 0.3 },
        progress: (frame) => closed(frame) / 57.3,
        ground: reclined ? "pelvisBottom" : "heel_L",
        grasps,
        ...(plates ? { props: plates.props, propState: plates.states } : {}),
        loads: grasps.map((g) =>
          "plates" in config.load
            ? hornLoad(g, 0.5, pivots[g.side], hornAt(g.side), bindHandles[g.side], "press")
            : leverLoad(g, (config.load as { lift: number }).lift / radius(g.side) / 2, pivots[g.side], g.side === "L" ? 1 : -1, "press"),
        ),
        support: reclined
          ? { kind: "seated", passive: ["hip", "knee", "ankle"], contacts: [{ kind: "rest", anchors: ["upperBack"], normal: back!.normal as Vec3 }] }
          : { kind: "standing", contacts: [footContact("L"), footContact("R")] },
        required: reclined
          ? [
              { label: "Seat", anchor: "pelvisBottom", part: `${machine.id}.seat_pad` },
              { label: "Back pad", anchor: "upperBack", part: `${machine.id}.back_pad` },
              ...SIDES.map((s) => ({ label: `${s === "L" ? "Left" : "Right"} heel`, anchor: `heel_${s}`, surfaceY: 0 })),
            ]
          : SIDES.map((s) => ({ label: `${s === "L" ? "Left" : "Right"} heel`, anchor: `heel_${s}`, surfaceY: machine.surfaces!.footplate.origin[1] })),
        checks: [...checks, checkControlledLowering(config.openCue, "toEnd")],
        tempo: hypertrophyTempo("toEnd"),
        phaseLabels: ["Squeeze", "Hold", "Open", "Stretch"],
        cameraHint: { view: "Angle", azimuthDeg: -30, elevationDeg: 20 },
      };
    },
  });
}
