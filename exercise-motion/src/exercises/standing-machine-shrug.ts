import { anchorPoint, SIDES, type Body, type Frame } from "../body";
import type { FormCheck } from "../exercise";
import { holdGrasp } from "../grasp";
import { handOnLever, hornLoad } from "../levers";
import { deg, type Vec3 } from "../math";
import { hornPlates, leverShrugMachine, machineSpec } from "../machines";
import { checkFeetPlanted, plantBothFeet, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, within } from "../solver";
import { stack } from "./_smith";
import { leverShrugChecks } from "./_machine-shrug";
import { hypertrophyTempo } from "./_tempo";

/** Plates on each horn: the arm's leverage makes the hand feel about 1.4 times that. */
const LOAD_KG = 25;
const STANCE_X = 0.15;

const still = leverShrugMachine();
const deck = still.surfaces!.deck;
const pivots = { L: still.pivots!.arm_L, R: still.pivots!.arm_R };
const bindHandles = { L: still.handles!.high_L.pos, R: still.handles!.high_R.pos };
const horns = Object.fromEntries(
  SIDES.map((side) => {
    const h = machineSpec("shrug-machine-lever").anchors.points![`horn_${side}`];
    return [side, still.pointAt(h.pos as Vec3, h.node)];
  }),
) as Record<"L" | "R", Vec3>;

export const shrug = (body: Body, frame: Frame) => SIDES.reduce((sum, side) => sum + anchorPoint(body, frame, `shoulderTop_${side}`).y, 0) / 2;

const checks: FormCheck[] = [
  ...leverShrugChecks(),
  checkFeetPlanted("stand centered between its handles in a shoulder-width stance with your back facing the machine.", SIDES, deck.origin[1]),
];

const stand = POSTURE_HINTS.standing;

export const spec = composeExercise({
  id: "standing-machine-shrug",
  catalogId: "1a15c6f170d880129623ecf7b410009b",
  name: "Standing Machine Shrug",
  defaultLoadKg: LOAD_KG,
  loadUnit: "perSide",
  machines: (body) => {
    const follow = SIDES.map((side) => handOnLever(body, still.grasp(side, `high_${side}`), pivots[side], bindHandles[side]));
    // Each arm turns negatively about +X to lift, and follows the hand on it.
    return leverShrugMachine({ drive: (frame) => ({ liftDegL: -deg(follow[0](frame)), liftDegR: -deg(follow[1](frame)) }) });
  },
  setup(body, ctx) {
    const machine = ctx.machine!;
    const grasps = SIDES.map((side) => machine.grasp(side, `high_${side}`));
    const plates = hornPlates(machine as ReturnType<typeof leverShrugMachine>, LOAD_KG);
    const down = {
      ...stand,
      "root.y": stand["root.y"] + deck.origin[1],
      "root.z": -0.14,
      "root.pitch": 3,
      "hip.flex": 5,
      "hip.abd": 4,
      "knee.flex": 5,
      "clavicle.prot": 0,
      "clavicle.elev": -8,
      "shoulder.elev": 16,
      "shoulder.plane": 10,
      "shoulder.twist": 0,
      "elbow.flex": 4,
      "forearm.pron": 5,
      "wrist.flex": 0,
      "lumbar.flex": -2,
      "thoracic.flex": -2,
      "neck.flex": 0,
    };
    return {
      hints: { start: down, end: { ...down, "clavicle.elev": 30 } },
      goals: [
        ...plantBothFeet(body, STANCE_X, -0.21, 0.15, deck.origin[1], 140),
        mirrored(body, 40),
        ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { style: "neutral", weight: 200 })),
        ...SIDES.flatMap((side) => [
          angleWithin(body, `elbow_${side}.flex`, 2, 8, 60),
          angleWithin(body, `knee_${side}.flex`, 2, 8, 60),
          angleWithin(body, `forearm_${side}.pron`, -10, 15, 40),
          angleWithin(body, `ankle_${side}.dorsi`, -2, 6, 60),
        ]),
        within(({ frame }) => stack(body, frame).hipCm, 0, 3, 3),
        within(({ frame }) => stack(body, frame).behindCm, -3, 0, 3),
        lockAngle(body, "lumbar.flex", -2, 22),
        lockAngle(body, "thoracic.flex", -2, 20),
        lockAngle(body, "neck.flex", 0, 8),
      ],
      effort: true,
      steady: [(frame) => frame.pos[body.index.hip_L].z, (frame) => frame.pos[body.index.thoracic].z],
      keyGoals: {
        start: SIDES.map((side) => angleWithin(body, `clavicle_${side}.elev`, -9, -4, 60)),
        end: SIDES.map((side) => angleWithin(body, `clavicle_${side}.elev`, 26, 32, 60)),
      },
      stiffness: { default: 0.3, root: 0.3 },
      tempo: hypertrophyTempo("toEnd"),
      phaseLabels: ["Shrug", "Top", "Lower", "Bottom"],
      progress: (frame) => shrug(body, frame),
      ground: "heel_L",
      props: plates.props,
      propState: plates.states,
      grasps,
      loads: grasps.map((g) => hornLoad(g, 1, pivots[g.side], horns[g.side], bindHandles[g.side], "hang")),
      support: { kind: "standing" },
      required: SIDES.flatMap((side) =>
        (["heel", "ballIn"] as const).map((part) => ({ label: `${side === "L" ? "Left" : "Right"} ${part}`, anchor: `${part}_${side}`, surfaceY: deck.origin[1] })),
      ),
      checks,
      cameraHint: { view: "Angle", azimuthDeg: -40, elevationDeg: 10, zoom: 1.1 },
    };
  },
});
