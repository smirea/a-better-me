import { Quaternion, Vector3 } from "three";
import { anchorPoint, SIDES, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import type { Vec3 } from "../math";
import { gripCenter, holdGrasp, type Grasp } from "../grasp";
import { handOnLever, leverLoad } from "../levers";
import { deg } from "../math";
import { hornPlates, PEC_DECK_LIFT, type MachineInstance, type PecDeckState } from "../machines";
import { checkNeutralNeck, plantBothFeet, restBackOnPad } from "../postures";
import type { ExerciseSpec, RequiredContact } from "../exercise";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, restOnPlane, within } from "../solver";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

/** How thick the closed fingers are around a handle. */
const FINGERS = 0.024;

/**
 * The gap between the two closed hands, in metres. With the fingers wrapped round them the handles can't meet before
 * the hands do, so "just about to contact" is read between the hands.
 */
function handleGap(body: Body, frame: Frame, grasps: Grasp[]) {
  const [l, r] = grasps.map((g) => gripCenter(body, frame, g.side, g.grip, g.handle.radius));
  return l.distanceTo(r) - grasps.reduce((sum, g) => sum + g.handle.radius + FINGERS, 0);
}


type Deck = (options: Partial<PecDeckState> & { drive?: (frame: Frame) => Partial<PecDeckState> }) => MachineInstance<PecDeckState>;

/**
 * A seated two-arm flye on a pec deck variant (`pec-deck.ts`): which deck, which handle pair and how it is held,
 * and whether plates on horn levers load it in place of the stack.
 */
export function pecDeckFly(config: {
  id: string;
  catalogId: string;
  name: string;
  defaultLoadKg: number;
  machine: Deck;
  handle: string;
  /** Which way the thumb leads along the handle; left out, the handle's palm normal alone sets the grip. */
  style?: "neutral" | "overhand";
  plates?: boolean;
  seatOffset?: number;
  /** Arm hints at the T (`start`) and the squeeze (`end`), over the seated posture. */
  arms: { start: Record<string, number>; end: Record<string, number> };
  elbowFlex?: [number, number];
  /** The gap between the hands at the squeeze, in metres: just touching by default, or where the arm pads meet. */
  meet?: [number, number];
  /** Forearms upright against the arms' pads (`arm_pad_L/R` surfaces), which turn with the arms. */
  forearmPads?: boolean;
  required?: (id: string) => RequiredContact[];
}): ExerciseSpec {
  const SEAT = config.seatOffset ?? -0.02;
  const REST_DEG = 95;
  const still = config.machine({ seatOffset: SEAT, restDeg: REST_DEG, openDeg: 0 });
  const pivots = { L: still.pivots!.arm_L, R: still.pivots!.arm_R };
  const bindHandles = { L: still.handles![`${config.handle}_L`].pos as Vec3, R: still.handles![`${config.handle}_R`].pos as Vec3 };
  const RADIUS = Math.hypot(bindHandles.L[0] - pivots.L.origin[0], bindHandles.L[2] - pivots.L.origin[2]);
  const SHARE = PEC_DECK_LIFT / RADIUS / 2;
  const [elbowLo, elbowHi] = config.elbowFlex ?? [8, 25];
  const [meetLo, meetHi] = config.meet ?? [0.004, 0.025];
  const opening = (body: Body, grasp: Grasp) => {
    const turn = handOnLever(body, grasp, pivots[grasp.side], bindHandles[grasp.side]);
    const sign = grasp.side === "L" ? 1 : -1;
    return (frame: Frame) => sign * deg(turn(frame));
  };
  return composeExercise({
  id: config.id,
  catalogId: config.catalogId,
  name: config.name,
  defaultLoadKg: config.defaultLoadKg,
  loadUnit: "total",
  machines: (body) => {
    const left = opening(body, still.grasp("L", `${config.handle}_L`));
    const right = opening(body, still.grasp("R", `${config.handle}_R`));
    return config.machine({ seatOffset: SEAT, restDeg: REST_DEG, drive: (frame) => ({ openDegL: left(frame), openDegR: right(frame) }) });
  },
  setup(body, ctx) {
    const machine = ctx.machine!;
    const seat = machine.surfaces!.seat;
    const back = machine.surfaces!.back;
    const grasps = SIDES.map((side) => machine.grasp(side, `${config.handle}_${side}`));
    const open = opening(body, grasps[0]);
    const padGoals = config.forearmPads
      ? SIDES.map((side) => {
          const turn = handOnLever(body, grasps[side === "L" ? 0 : 1], pivots[side], bindHandles[side]);
          const pad = still.surfaces![`arm_pad_${side}`];
          const pivot = new Vector3(...pivots[side].origin);
          const axis = new Vector3(...pivots[side].axis).normalize();
          const spin = new Quaternion();
          const origin = new Vector3();
          const normal = new Vector3();
          // The front of the forearm on the pad's face, on the plane the pad has turned to with the arm. The body's only
          // forearm anchor is on the back of it, a forearm's thickness (6-7.5 cm) from the pad.
          return within(({ frame }) => {
            spin.setFromAxisAngle(axis, turn(frame));
            origin.set(...pad.origin).sub(pivot).applyQuaternion(spin).add(pivot);
            normal.set(...pad.normal).applyQuaternion(spin);
            return anchorPoint(body, frame, `forearmMid_${side}`).sub(origin).dot(normal);
          }, 0.06, 0.075, 200);
        })
      : [];
    const plates = config.plates ? hornPlates(machine as MachineInstance<PecDeckState>, config.defaultLoadKg / 2) : null;
    const checks: FormCheck[] = [
      {
        id: "t-position",
        label: "Arms start in a T",
        cue: "While sitting with your back against the backrest, spread your arms backward into a “T-position” through your available range of motion.",
        evaluate: ({ angles, top }) => {
          const plane = Math.max(...SIDES.map((s) => deg(angles[top][`shoulder_${s}.plane`])));
          return { pass: plane <= 8, measured: `upper arms ${plane.toFixed(0)}° forward of the shoulders' line at the start` };
        },
      },
      {
        id: "arms-level",
        label: "Upper arms level or a little lower",
        cue: "Adjust the height of the seat so that your upper arms can be parallel with the floor or a little lower while grasping the handles.",
        evaluate: (context) =>
          everyFrame(
            context,
            (_, a) => Math.max(...SIDES.map((s) => Math.max(0, 70 - deg(a[`shoulder_${s}.elev`]), deg(a[`shoulder_${s}.elev`]) - 92))),
            0,
            "° outside level to a little below",
          ),
      },
      {
        id: "handles-meet",
        label: "Handles come together",
        cue: "Pull your arms together as the handles move toward each other until they are just about to contact each other or until they lightly contact each other.",
        evaluate: ({ frames, bottom }) => {
          const gap = handleGap(body, frames[bottom], grasps) * 100;
          return { pass: gap <= meetHi * 100 + 0.5, measured: `hands on the handles ${gap.toFixed(1)} cm apart at the finish` };
        },
      },
      {
        id: "elbows-soft",
        label: "Slight bend in the elbows",
        cue: "Spread your arms apart into the “T-position” with a slight bend in your elbows before grasping the handles with a neutral grip (i.e., palms facing forward).",
        evaluate: (context) =>
          everyFrame(
            context,
            (_, a) => Math.max(...SIDES.map((s) => Math.max(0, elbowLo - 3 - deg(a[`elbow_${s}.flex`]), deg(a[`elbow_${s}.flex`]) - elbowHi - 5))),
            0,
            "° outside a slight bend",
          ),
      },
      {
        id: "blades-back",
        label: "Shoulder blades stay pulled back",
        cue: "Pull your shoulder blades back together. Keep your shoulder blades in this tucked back position throughout the set.",
        evaluate: (context) =>
          everyFrame(context, (_, a) => Math.max(...SIDES.map((s) => deg(a[`clavicle_${s}.prot`]))), -6, "° of protraction"),
      },
      checkNeutralNeck("While sitting with your back against the backrest, spread your arms backward into a “T-position” through your available range of motion."),
    ];
    const sitting = {
      "root.y": seat.origin[1] + 0.085,
      "root.z": back.origin[2] + 0.11,
      "hip.flex": 88,
      "hip.abd": 10,
      "knee.flex": 82,
      "clavicle.prot": -14,
      "shoulder.elev": 84,
      "elbow.flex": 15,
      "forearm.pron": 0,
    };
    return {
      hints: {
        // The T with thumbs up and palms forward turns each upper arm fully outward.
        start: { ...sitting, ...config.arms.start },
        end: { ...sitting, ...config.arms.end },
      },
      goals: [
        ...plantBothFeet(body, 0.16, seat.origin[2] + 0.3, 0.1, 0, 80),
        restOnPlane(body, "pelvisBottom", new Vector3(...seat.origin), new Vector3(...seat.normal), 300, 0.008),
        ...restBackOnPad(body, back, { sacrumAlong: null, occiputAlong: null, weight: 200 }),
        ...padGoals,
        ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { style: config.style, weight: 150, align: 16 })),
        mirrored(body, 40),
        ...SIDES.map((s) => angleWithin(body, `clavicle_${s}.prot`, -28, -9, 40)),
        ...SIDES.map((s) => angleWithin(body, `clavicle_${s}.elev`, -5, 12, 40)),
        ...SIDES.map((s) => angleWithin(body, `elbow_${s}.flex`, elbowLo, elbowHi, 40)),
        ...SIDES.map((s) => angleWithin(body, `shoulder_${s}.elev`, 72, 90, 40)),
        ...SIDES.map((s) => angleWithin(body, `wrist_${s}.flex`, -20, 20, 30)),
        lockAngle(body, "lumbar.flex", -4, 20),
        lockAngle(body, "thoracic.flex", -4, 20),
        lockAngle(body, "neck.flex", 0, 6),
      ],
      effort: true,
      keyGoals: {
        start: SIDES.map((s) => angleWithin(body, `shoulder_${s}.plane`, -8, 4, 40)),
        end: [within(({ frame }) => handleGap(body, frame, grasps), meetLo, meetHi, 200)],
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => -open(frame) / 57.3,
      ground: "pelvisBottom",
      grasps,
      ...(plates ? { props: plates.props, propState: plates.states } : {}),
      // Each palm leans on its handle: the arm falls back open, the left one turning positively about +Y.
      loads: grasps.map((g) => leverLoad(g, SHARE, pivots[g.side], g.side === "L" ? 1 : -1, "press")),
      support: { kind: "seated", passive: ["hip", "knee", "ankle"], contacts: [{ kind: "rest", anchors: ["upperBack"], normal: back.normal }] },
      required: [
        { label: "Seat", anchor: "pelvisBottom", part: `${machine.id}.seat_pad` },
        { label: "Back pad", anchor: "upperBack", part: `${machine.id}.back_pad` },
        ...(config.required?.(machine.id) ?? []),
        ...SIDES.flatMap((side: Side) =>
          (["heel", "ballIn"] as const).map((part) => ({ label: `${side === "L" ? "Left" : "Right"} ${part}`, anchor: `${part}_${side}`, surfaceY: 0 })),
        ),
      ],
      checks: [...checks, checkControlledLowering(
        "Reverse the motion by spreading your arms in a controlled manner until you have returned to your starting position (i.e., the “T-position”).",
        "toEnd",
      )],
      tempo: hypertrophyTempo("toEnd"),
      phaseLabels: ["Squeeze", "Hold", "Open", "Stretch"],
      cameraHint: { view: "Angle", azimuthDeg: -30, elevationDeg: 18 },
    };
  },
});
}
