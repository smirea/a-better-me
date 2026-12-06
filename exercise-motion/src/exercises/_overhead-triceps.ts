import { anchorPoint, sideSign, SIDES } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { holdGrasp } from "../grasp";
import { deg } from "../math";
import { armOverheadTricepsMachine, armOverheadTricepsPlateMachine } from "../machines";
import { checkFeetPlanted, plantBothFeet, restBackOnPad, sitOnSeat } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, mirrored, within } from "../solver";
import { checkOnAxle, elbowBend, handleReach, holdOnAxle, hornLoads, leverAngles, stackLoads, type AnyMachine, type LeverRig } from "./_arm-lever";
import { checkWristsNeutral } from "./_arms";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

/** The seat raised to bring the elbows, held up beside the head, to the axle. */
const SEAT = 0.05;
const STRETCH = 125;

export interface OverheadTricepsOptions {
  id: string;
  catalogId: string;
  name: string;
  loadKg: number;
  /** Plate-loaded: each arm on its own horn and lever. Pin-loaded: one lever under both hands. */
  plate: boolean;
}

const baseCues = {
  arms: "From this position, your upper arms should be near the sides of your head with your elbows held high and tucked in (rather than being meaningfully flared out away from your sides).",
  press: "Press the handle up overhead by straightening your elbows while keeping your upper arms stationary.",
  top: "At the top of the movement, your elbows should be fully straightened with your upper arms in the same position in which they started.",
  stretch: "Lower the bar to the starting position with your elbows fully bent through your full range of motion.",
  grip: "Handles that allow you to grasp them with your palms angled in toward each other are common.",
  wrists: "Raise your arms up with your elbows fully bent to grasp the handle firmly with fairly straight wrists.",
  still: "While you move your forearms through elbow motion, the rest of your body should remain still throughout your set.",
  lower: "Reverse the movement by bending your elbows to lower the handle behind your head in a controlled manner.",
  seat: "Sit down on its seat with an upright torso as your back is resting against the backrest. If your machine has a foot plate, position your soles against it. Otherwise, place your feet flat on the floor.",
};

/** The overhead triceps machines (`arm-overhead-triceps.ts`): seated, elbows high beside the head on the axle. */
export function overheadTricepsExercise(o: OverheadTricepsOptions) {
  const factory = o.plate ? armOverheadTricepsPlateMachine : armOverheadTricepsMachine;
  const machineId = o.plate ? "arm-overhead-triceps-plate" : "arm-overhead-triceps";
  const lever = o.plate ? { L: "arm_L", R: "arm_R" } : { L: "lever", R: "lever" };
  const rig: LeverRig = { still: factory({ seatOffset: SEAT }), pivot: lever, handle: { L: "handle_L", R: "handle_R" } };
  const cues = baseCues;
  return composeExercise({
  id: o.id,
  catalogId: o.catalogId,
  name: o.name,
  defaultLoadKg: o.loadKg,
  // One stack, or one horn per arm.
  loadUnit: o.plate ? "perSide" : "total",
  machines: (body) => {
    const angles = leverAngles(body, rig);
    return factory({
      seatOffset: SEAT,
      drive: (frame) => {
        const a = angles(frame);
        return o.plate ? { bendDeg: a.L, bendDegL: a.L, bendDegR: a.R } : { bendDeg: a.L };
      },
    });
  },
  setup(body, ctx) {
    const machine = ctx.machine!;
    const seat = machine.surfaces!.seat;
    const back = machine.surfaces!.back;
    const grasps = SIDES.map((side) => machine.grasp(side, `handle_${side}`));
    // The stack rests the lever at the stretch and rises as the elbows straighten; plates hang behind the arms.
    const load = o.plate
      ? hornLoads(rig, machine as AnyMachine, grasps, o.loadKg, "press")
      : { loads: stackLoads(rig, machineId, grasps, handleReach(rig, "L"), 1, "press"), props: undefined, propState: undefined };
    const checks: FormCheck[] = [
      checkOnAxle(body, rig, "elbow", cues.arms),
      {
        id: "elbows-tucked",
        label: "Elbows high and tucked in",
        cue: cues.arms,
        evaluate: (context) =>
          everyFrame(
            context,
            (frame) => Math.max(...SIDES.map((s) => sideSign(s) * (frame.pos[body.index[`elbow_${s}`]].x - frame.pos[body.index[`shoulder_${s}`]].x))) * 100,
            2,
            " cm the elbows sit outside the shoulders",
          ),
      },
      {
        id: "palms-in",
        label: "Palms angled in toward each other",
        cue: cues.grip,
        evaluate: (context) => everyFrame(context, (_, a) => Math.max(...SIDES.map((s) => Math.abs(deg(a[`forearm_${s}.pron`])))), 30, "° of forearm turn from neutral"),
      },
      checkWristsNeutral(cues.wrists, SIDES),
      ...SIDES.map(
        (side): FormCheck => ({
          id: `stretch-${side}`,
          label: `${side === "L" ? "Left" : "Right"} elbow starts bent behind the head`,
          cue: cues.stretch,
          evaluate: ({ angles }) => {
            const flex = deg(angles[0][`elbow_${side}.flex`]);
            return { pass: flex >= STRETCH - 8, measured: `${flex.toFixed(0)}° of elbow bend at the start` };
          },
        }),
      ),
      ...SIDES.map(
        (side): FormCheck => ({
          id: `lockout-${side}`,
          label: `${side === "L" ? "Left" : "Right"} elbow straightens overhead`,
          cue: cues.top,
          evaluate: ({ angles, sequence }) => {
            const flex = deg(angles[sequence.phases[0].to][`elbow_${side}.flex`]);
            return { pass: flex <= 12, measured: `${flex.toFixed(0)}° of elbow bend at the top` };
          },
        }),
      ),
      {
        id: "body-still",
        label: "Trunk stays still",
        cue: cues.still,
        evaluate: ({ frames }) => {
          const neck = frames.map((frame) => anchorPoint(body, frame, "traps"));
          const worst = Math.max(...neck.map((p) => p.distanceTo(neck[0]))) * 100;
          return { pass: worst <= 3, measured: `top of the trunk moves ${worst.toFixed(1)} cm through the rep` };
        },
      },
      checkFeetPlanted(cues.seat),
      checkControlledLowering(cues.lower, "toEnd"),
    ];
    const sitting = {
      "root.y": seat.origin[1] + 0.085,
      "root.z": back.origin[2] + 0.12,
      "root.pitch": -8,
      "hip.flex": 82,
      "hip.abd": 10,
      "knee.flex": 82,
      "clavicle.elev": 18,
      "shoulder.elev": 158,
      "shoulder.plane": 80,
      "shoulder.twist": 0,
      "forearm.pron": 0,
    };
    return {
      hints: { start: { ...sitting, "elbow.flex": STRETCH }, end: { ...sitting, "elbow.flex": 6 } },
      goals: [
        ...plantBothFeet(body, 0.17, seat.origin[2] + 0.3, 0.12, 0, 80),
        ...sitOnSeat(body, seat.origin[1], back.origin[2] + 0.09, 0.008, 300),
        ...restBackOnPad(body, back, { sacrumAlong: null, occiputAlong: null, weight: 200 }),
        ...holdOnAxle(body, rig, "elbow"),
        ...SIDES.map((s) => within(({ frame }) => sideSign(s) * frame.pos[body.index[`elbow_${s}`]].x, 0.1, 0.17, 300)),
        // A neutral grip takes its roll from the handle's palm normal: the style rule reads the thumb's way off the
        // live handle, which flips as the lever turns behind the head.
        ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { weight: 400, align: 16 })),
        mirrored(body, 40),
        ...SIDES.flatMap((s) => [
          angleWithin(body, `wrist_${s}.flex`, -15, 15, 30),
          angleWithin(body, `forearm_${s}.pron`, -20, 20, 40),
          angleWithin(body, `clavicle_${s}.elev`, 12, 24, 40),
        ]),
        angleWithin(body, "lumbar.flex", -8, 6, 80),
        angleWithin(body, "thoracic.flex", -5, 8, 80),
        // A slight chin tuck clears the handles behind the head.
        angleWithin(body, "neck.flex", 0, 18, 20),
      ],
      effort: true,
      steady: [(frame) => frame.pos[body.index.thoracic].z, (frame) => frame.pos[body.index.thoracic].y],
      keyGoals: {
        start: SIDES.map((s) => angleWithin(body, `elbow_${s}.flex`, STRETCH - 4, STRETCH + 4, 60)),
        end: SIDES.map((s) => angleWithin(body, `elbow_${s}.flex`, 2, 10, 60)),
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => -elbowBend(body, frame, "L"),
      ground: "pelvisBottom",
      grasps,
      loads: load.loads,
      props: load.props,
      propState: load.propState,
      support: { kind: "seated", passive: ["hip", "knee", "ankle"], contacts: [{ kind: "rest", anchors: ["upperBack"], normal: back.normal }] },
      required: [
        { label: "Seat", anchor: "pelvisBottom", part: `${machineId}.seat_pad` },
        { label: "Backrest", anchor: "upperBack", part: `${machineId}.back_pad` },
        ...SIDES.flatMap((side) => (["heel", "ballIn"] as const).map((p) => ({ label: `${side === "L" ? "Left" : "Right"} ${p}`, anchor: `${p}_${side}`, surfaceY: 0 }))),
      ],
      checks,
      tempo: hypertrophyTempo("toEnd"),
      phaseLabels: ["Press", "Lockout", "Return", "Stretch"],
      cameraHint: { view: "Angle", azimuthDeg: -40, elevationDeg: 15 },
    };
  },
});
}
