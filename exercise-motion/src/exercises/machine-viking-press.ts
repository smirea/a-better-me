import { SIDES, type Body, type Frame, type Side } from "../body";
import type { FormCheck } from "../exercise";
import { holdGrasp, type Grasp } from "../grasp";
import { handOnLever, hornLoad } from "../levers";
import { deg, type Vec3 } from "../math";
import { hornPlates, machineSpec, vikingPressMachine } from "../machines";
import { checkFeetPlanted, checkJointWithinAt, checkNeutralNeck, plantBothFeetOnPlate, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, balance, lockAngle, mirrored } from "../solver";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

const LOAD_KG = 40;

const still = vikingPressMachine();
const pivot = still.pivots!.lever;
const bindHandles = { L: still.handles!.handle_L.pos as Vec3, R: still.handles!.handle_R.pos as Vec3 };
const points = machineSpec("viking-press").anchors.points!;
const horns = {
  L: still.pointAt(points.horn_L.pos as Vec3, points.horn_L.node),
  R: still.pointAt(points.horn_R.pos as Vec3, points.horn_R.node),
};

/** The lever rises by turning negatively about +X, so a raised handle reads a negative turn. */
const raising = (body: Body, grasp: Grasp) => {
  const turn = handOnLever(body, grasp, pivot, bindHandles[grasp.side]);
  return (frame: Frame) => -deg(turn(frame));
};

const PLATFORM_Y = 0.06;

export const spec = composeExercise({
  id: "machine-viking-press",
  catalogId: "2fe5c6f170d8801682d9ceb13569f0f9",
  name: "Machine Viking Press",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  machines: (body) => {
    const left = raising(body, still.grasp("L", "handle_L"));
    const right = raising(body, still.grasp("R", "handle_R"));
    // One lever carries both handles: it follows the mean of the two hands.
    return vikingPressMachine({ drive: (frame) => ({ raiseDeg: (left(frame) + right(frame)) / 2 }) });
  },
  setup(body, ctx) {
    const machine = ctx.machine!;
    const platform = machine.surfaces!.platform;
    const grasps = SIDES.map((side: Side) => machine.grasp(side, `handle_${side}`));
    const raised = raising(body, grasps[0]);
    const plates = hornPlates(machine as ReturnType<typeof vikingPressMachine>, LOAD_KG / 2);
    const standing = { ...POSTURE_HINTS.standing, "root.y": PLATFORM_Y + 0.947, "root.z": -0.05, "clavicle.prot": -6 };
    const checks: FormCheck[] = [
      ...SIDES.map((side) =>
        checkJointWithinAt(`lockout-${side}`, `${side === "L" ? "Left" : "Right"} elbow straightens`, "Press the handles up until your elbows are straight.", `elbow_${side}.flex`, "peak", 0, 15),
      ),
      checkFeetPlanted("Keep your feet flat on the platform.", SIDES, PLATFORM_Y),
      checkNeutralNeck("Keep your neck near a neutral position."),
    ];
    return {
      hints: {
        start: { ...standing, "shoulder.elev": 50, "shoulder.plane": 70, "shoulder.twist": -40, "elbow.flex": 125, "forearm.pron": 0 },
        end: { ...standing, "clavicle.elev": 18, "shoulder.elev": 165, "shoulder.plane": 60, "shoulder.twist": -10, "elbow.flex": 6, "forearm.pron": 0 },
      },
      goals: [
        ...plantBothFeetOnPlate(body, platform, 0.15, -0.17, 0.15, 80),
        ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { weight: 200, align: 16 })),
        mirrored(body, 40),
        ...SIDES.map((s) => angleWithin(body, `wrist_${s}.flex`, -22, 22, 30)),
        lockAngle(body, "lumbar.flex", 0, 20),
        lockAngle(body, "thoracic.flex", 0, 20),
        lockAngle(body, "neck.flex", 0, 6),
        lockAngle(body, "knee_L.flex", 4, 20),
        lockAngle(body, "knee_R.flex", 4, 20),
        // The lifter's weight held back over the heels: at lockout the lever pushes the hands forward, and with the
        // weight left over the middle of the feet the centre of pressure ran 15 cm past the toes.
        balance(body, [], platform.origin[2] - 0.15, 120),
      ],
      effort: true,
      keyGoals: {
        // The bottom is where the lever rests on its stops.
        start: [({ frame, push }) => push((200 * (raised(frame) - 1)) / 57.3)],
        end: SIDES.map((s) => angleWithin(body, `elbow_${s}.flex`, 4, 12, 60)),
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => raised(frame) / 57.3,
      ground: "heel_L",
      grasps,
      props: plates.props,
      propState: plates.states,
      loads: grasps.map((g) => hornLoad(g, 0.5, pivot, horns[g.side], bindHandles[g.side], "press")),
      support: { kind: "standing" },
      required: SIDES.flatMap((side) =>
        (["heel", "ballIn"] as const).map((part) => ({ label: `${side === "L" ? "Left" : "Right"} ${part}`, anchor: `${part}_${side}`, surfaceY: PLATFORM_Y })),
      ),
      checks: [...checks, checkControlledLowering("Lower the handles back to your shoulders in a controlled manner.", "toEnd")],
      tempo: hypertrophyTempo("toEnd"),
      phaseLabels: ["Press", "Lockout", "Lower", "Bottom"],
      cameraHint: { view: "Side", azimuthDeg: -70, elevationDeg: 10 },
    };
  },
});
