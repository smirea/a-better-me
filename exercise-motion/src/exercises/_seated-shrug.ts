import { anchorPoint, SIDES, type Body, type Frame, type Side } from "../body";
import { holdGrasp } from "../grasp";
import { handOnLever, hornLoad, leverLoad } from "../levers";
import { deg, type Vec3 } from "../math";
import { hornPlates, machineSpec, seatedPinShrugMachine, seatedShrugMachine, type MachineInstance, type SeatedShrugState } from "../machines";
import { checkFeetPlanted, checkFlatBack, plantBothFeet, POSTURE_HINTS, sitOnSeat } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, within } from "../solver";
import { leverShrugChecks } from "./_machine-shrug";
import { hypertrophyTempo } from "./_tempo";

interface SeatedShrugConfig {
  id: string;
  catalogId: string;
  name: string;
  /** Plate-loaded: independent arms with a horn each. Pin-loaded: one lever carrying both handles. */
  plates: boolean;
  defaultLoadKg: number;
  /** The setup step that seats the lifter, quoted for the feet-planted check. */
  sitCue: string;
}

/** The seat drops 3 cm from bind so the feet sit flat and the handles rest just below the hanging hands. */
const SEAT_OFFSET = -0.03;
const STANCE_X = 0.17;

const shoulderOverHip = (body: Body, frame: Frame) => {
  const s = (frame.pos[body.index.shoulder_L].z + frame.pos[body.index.shoulder_R].z) / 2;
  const h = (frame.pos[body.index.hip_L].z + frame.pos[body.index.hip_R].z) / 2;
  return s - h;
};

export function seatedShrug(config: SeatedShrugConfig) {
  const factory = config.plates ? seatedShrugMachine : seatedPinShrugMachine;
  const glb = config.plates ? "shrug-machine-seated" : "shrug-machine-seated-pin";
  const still = factory({ seatOffset: SEAT_OFFSET });
  const pivotOf = (side: Side) => (config.plates ? still.pivots![`arm_${side}`] : still.pivots!.lever);
  const bindHandles = { L: still.handles!.handle_L.pos, R: still.handles!.handle_R.pos };
  const points = machineSpec(glb).anchors.points ?? {};
  const hornAt = (side: Side) => still.pointAt(points[`horn_${side}`].pos as Vec3, points[`horn_${side}`].node);
  const seat = still.surfaces!.seat;
  const back = still.surfaces!.back;

  return composeExercise({
    id: config.id,
    catalogId: config.catalogId,
    name: config.name,
    defaultLoadKg: config.defaultLoadKg,
    loadUnit: "perSide",
    machines: (body) => {
      const follow = SIDES.map((side) => handOnLever(body, still.grasp(side, `handle_${side}`), pivotOf(side), bindHandles[side]));
      // An arm lifts by turning negatively about +X. One lever carrying both handles follows their average.
      return factory({
        seatOffset: SEAT_OFFSET,
        drive: (frame) => {
          const [l, r] = follow.map((f) => -deg(f(frame)));
          return config.plates ? { liftDegL: l, liftDegR: r } : { liftDeg: (l + r) / 2 };
        },
      });
    },
    setup(body, ctx) {
      const machine = ctx.machine!;
      const grasps = SIDES.map((side) => machine.grasp(side, `handle_${side}`));
      const plates = config.plates ? hornPlates(machine as MachineInstance<SeatedShrugState>, config.defaultLoadKg) : null;
      const sitting = {
        ...POSTURE_HINTS.seated,
        "root.y": seat.origin[1] + 0.085,
        "root.z": back.origin[2] + 0.145,
        "clavicle.prot": 0,
        "clavicle.elev": -8,
        "shoulder.elev": 16,
        "shoulder.plane": 10,
        "shoulder.twist": 0,
        "elbow.flex": 4,
        "forearm.pron": 5,
        "lumbar.flex": -2,
        "thoracic.flex": -2,
        "neck.flex": 0,
      };
      return {
        hints: { start: sitting, end: { ...sitting, "clavicle.elev": 30 } },
        goals: [
          ...plantBothFeet(body, STANCE_X, back.origin[2] + 0.45, 0.12, 0, 80),
          ...sitOnSeat(body, seat.origin[1], back.origin[2] + 0.145, 0.008, 300),
          mirrored(body, 40),
          ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { style: "neutral", weight: 200 })),
          ...SIDES.map((side) => angleWithin(body, `elbow_${side}.flex`, 2, 8, 60)),
          within(({ frame }) => shoulderOverHip(body, frame), -0.03, 0.02, 40),
          lockAngle(body, "lumbar.flex", -2, 22),
          lockAngle(body, "thoracic.flex", -2, 20),
          lockAngle(body, "neck.flex", 0, 8),
        ],
        effort: true,
        steady: [(frame) => shoulderOverHip(body, frame)],
        keyGoals: {
          start: SIDES.map((side) => angleWithin(body, `clavicle_${side}.elev`, -9, -4, 60)),
          end: SIDES.map((side) => angleWithin(body, `clavicle_${side}.elev`, 26, 32, 60)),
        },
        stiffness: { default: 0.3, root: 0.3 },
        tempo: hypertrophyTempo("toEnd"),
        phaseLabels: ["Shrug", "Top", "Lower", "Bottom"],
        progress: (frame) => SIDES.reduce((sum, side) => sum + anchorPoint(body, frame, `shoulderTop_${side}`).y, 0) / 2,
        ground: "pelvisBottom",
        grasps,
        ...(plates ? { props: plates.props, propState: plates.states } : {}),
        loads: grasps.map((g) =>
          config.plates ? hornLoad(g, 1, pivotOf(g.side), hornAt(g.side), bindHandles[g.side], "hang") : leverLoad(g, 1, pivotOf(g.side), 1, "hang"),
        ),
        support: { kind: "seated", passive: ["hip", "knee", "ankle"] },
        required: [
          { label: "Seat", anchor: "pelvisBottom", part: `${glb}.seat_pad` },
          ...SIDES.flatMap((side) =>
            (["heel", "ballIn"] as const).map((part) => ({ label: `${side === "L" ? "Left" : "Right"} ${part}`, anchor: `${part}_${side}`, surfaceY: 0 })),
          ),
        ],
        checks: [
          ...leverShrugChecks(),
          checkFeetPlanted(config.sitCue),
          checkFlatBack("Sit upright by moving about your hips while continuing to keep your elbows extended and your lower back near a neutral position."),
        ],
        cameraHint: { view: "Angle", azimuthDeg: -40, elevationDeg: 10, zoom: 1.1 },
      };
    },
  });
}
