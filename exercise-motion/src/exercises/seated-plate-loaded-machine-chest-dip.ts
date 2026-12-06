import { Vector3 } from "three";
import { anchorPoint, SIDES, sideSign, worldPoint, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { holdGrasp } from "../grasp";
import { handOnLever, hornLoad } from "../levers";
import { deg, type Vec3 } from "../math";
import { hornPlates, machineSpec, seatedDipMachine } from "../machines";
import { checkFeetPlanted, checkJointWithinAt, plantBothFeet } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, restOnPlane, within } from "../solver";
import { checkShouldersSet, checkWristsNeutral, holdShouldersSet } from "./_arms";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

const LOAD_KG = 60;
const SEAT = 0;

/** The thigh roller lowered onto the thighs, which holds the lifter down against the push on the grips. */
const THIGH_PAD = -0.025;
const still = seatedDipMachine({ seatOffset: SEAT, thighPadOffset: THIGH_PAD });
const pivots = { L: still.pivots!.arm_L, R: still.pivots!.arm_R };
const bindHandles = { L: still.handles!.wide_L.pos, R: still.handles!.wide_R.pos };
const points = machineSpec("seated-dip-machine").anchors.points!;
const horns = {
  L: still.pointAt(points.horn_L.pos as Vec3, points.horn_L.node),
  R: still.pointAt(points.horn_R.pos as Vec3, points.horn_R.node),
};

/** The lower half of the chest, in the thorax's frame: from the bottom of the breastbone up to mid-chest. */
const LOWER_CHEST = [new Vector3(0, 0.06, 0.15), new Vector3(0, 0.17, 0.15)];
/** "Near your lower chest or slightly lower": down to this far under the bottom of the breastbone. */
const SLIGHTLY_LOWER = 0.08;

/** Where the hand sits in the band from slightly under the lower chest to mid-chest: 0 at its foot, 1 at its top. */
function handInChest(body: Body, frame: Frame, side: Side) {
  const lo = worldPoint(frame, body.index.thoracic, LOWER_CHEST[0]).y - SLIGHTLY_LOWER;
  const hi = worldPoint(frame, body.index.thoracic, LOWER_CHEST[1]).y;
  return (anchorPoint(body, frame, `grip_${side}`).y - lo) / (hi - lo);
}

/** How far the elbow sits behind (+) the shoulder, in metres. */
function elbowBehind(body: Body, frame: Frame, side: Side) {
  return frame.pos[body.index[`shoulder_${side}`]].z - frame.pos[body.index[`elbow_${side}`]].z;
}

/** How far the elbow sits out past the wrist from the midline, in metres: positive is flared. */
function elbowFlare(body: Body, frame: Frame, side: Side) {
  const s = sideSign(side);
  return s * frame.pos[body.index[`elbow_${side}`]].x - s * frame.pos[body.index[`wrist_${side}`]].x;
}

const cues = {
  setup:
    "Pull your shoulder blades back, and move your elbows fully back behind your torso while bending them by at least 90 degrees.",
  tuck: "Keep your elbows tucked so that they remain behind your wrists rather than flaring them out away from your sides.",
  straight: "Push the handles down by driving your elbows down until you have fully straightened your elbows.",
  finish: "You should finish with your elbows close to your sides and your arms directed down toward the ground.",
  upright: "Throughout your set, continue keeping your torso fully upright and feet planted on the ground.",
  shrug: "Avoid letting your shoulders shrug up or roll forward.",
  wrists: "Hold the handles with mostly straight wrists. Squeezing the handles tightly can help you avoid letting your wrists excessively cock back.",
  lower: "Reverse the movement in a controlled manner by allowing the handles to lift up to the starting position.",
  back: "If your machine has a back pad, position your back and the back of your hip bones snugly against it.",
};

export const spec = composeExercise({
  id: "seated-plate-loaded-machine-chest-dip",
  catalogId: "26a5c6f170d8801f894cc7620869b673",
  name: "Seated Plate-Loaded Machine Chest Dip",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  machines: (body) => {
    const left = handOnLever(body, still.grasp("L", "wide_L"), pivots.L, bindHandles.L);
    const right = handOnLever(body, still.grasp("R", "wide_R"), pivots.R, bindHandles.R);
    // Each arm pushes its grip down by turning positively about +X.
    return seatedDipMachine({ seatOffset: SEAT, thighPadOffset: THIGH_PAD, drive: (frame) => ({ dipDegL: deg(left(frame)), dipDegR: deg(right(frame)), dipDeg: deg(left(frame)) }) });
  },
  setup(body, ctx) {
    const machine = ctx.machine!;
    const seat = machine.surfaces!.seat;
    const back = machine.surfaces!.back;
    const grasps = SIDES.map((side) => machine.grasp(side, `wide_${side}`));
    const plates = hornPlates(machine as ReturnType<typeof seatedDipMachine>, LOAD_KG / 2);
    const checks: FormCheck[] = [
      {
        id: "handles-lower-chest",
        label: "Handles start at the lower chest or slightly lower",
        cue: "Adjust the machine’s seat to a height that places the handles near your lower chest or slightly lower once you are seated.",
        evaluate: ({ frames }) => {
          const at = SIDES.map((s) => handInChest(body, frames[0], s));
          return { pass: at.every((v) => v >= 0 && v <= 1), measured: `hands ${at.map((v) => (v * 100).toFixed(0)).join("% and ")}% of the way up the band at the start` };
        },
      },
      ...SIDES.map(
        (side): FormCheck => ({
          id: `start-bent-${side}`,
          label: `${side === "L" ? "Left" : "Right"} elbow bent 90° or more, behind the torso`,
          cue: cues.setup,
          evaluate: ({ angles, frames }) => {
            const flex = deg(angles[0][`elbow_${side}.flex`]);
            const behind = elbowBehind(body, frames[0], side) * 100;
            return { pass: flex >= 90 && behind >= 5, measured: `${flex.toFixed(0)}° of elbow bend, elbow ${behind.toFixed(0)} cm behind the shoulder` };
          },
        }),
      ),
      ...SIDES.map((side) =>
        checkJointWithinAt(`lockout-${side}`, `${side === "L" ? "Left" : "Right"} elbow straightens`, cues.straight, `elbow_${side}.flex`, "peak", 0, 12),
      ),
      {
        id: "arms-down",
        label: "Arms finish pointing down by the sides",
        cue: cues.finish,
        evaluate: ({ angles, sequence }) => {
          const peak = sequence.phases[0].to;
          const elev = Math.max(...SIDES.map((s) => deg(angles[peak][`shoulder_${s}.elev`])));
          return { pass: elev <= 25, measured: `upper arms ${elev.toFixed(0)}° from hanging at the finish` };
        },
      },
      {
        id: "upright",
        label: "Torso leans no more than a little forward",
        cue: cues.upright,
        evaluate: (context) =>
          everyFrame(
            context,
            (frame) => {
              const lean = anchorPoint(body, frame, "traps").sub(anchorPoint(body, frame, "sacrum"));
              return Math.abs(deg(Math.atan2(lean.z, lean.y)));
            },
            20,
            "° of trunk lean",
          ),
      },
      checkShouldersSet(SIDES),
      checkWristsNeutral(cues.wrists, SIDES, 25),
      checkFeetPlanted(cues.upright),
      checkControlledLowering(cues.lower, "toEnd"),
    ];
    const sitting = {
      "root.y": seat.origin[1] + 0.085,
      "root.z": back.origin[2] + 0.12,
      "root.pitch": 12,
      "hip.flex": 88,
      "hip.abd": 8,
      "knee.flex": 85,
      "forearm.pron": 0,
    };
    return {
      hints: {
        start: { ...sitting, "shoulder.elev": 45, "shoulder.plane": -50, "shoulder.twist": 20, "elbow.flex": 100 },
        end: { ...sitting, "shoulder.elev": 12, "shoulder.plane": -30, "shoulder.twist": 10, "elbow.flex": 6 },
      },
      goals: [
        ...plantBothFeet(body, 0.16, seat.origin[2] + 0.34, 0.1, 0, 80),
        restOnPlane(body, "pelvisBottom", new Vector3(...seat.origin), new Vector3(...seat.normal), 300, 0.008),
        restOnPlane(body, "sacrum", new Vector3(...back.origin), new Vector3(...back.normal), 200, 0.008),
        // Trunk leaning 8-18° forward off the backrest: the sine of the lean, read from the hips to the base of the neck.
        within(({ frame }) => {
          const hips = anchorPoint(body, frame, "pelvisBottom");
          const neck = anchorPoint(body, frame, "traps").sub(hips);
          return neck.z / neck.length();
        }, 0.14, 0.31, 200),
        ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { style: "neutral", weight: 300, align: 16 })),
        mirrored(body, 40),
        ...holdShouldersSet(body, SIDES),
        ...SIDES.map((s) => within(({ frame }) => elbowFlare(body, frame, s), -0.03, 0.03, 200)),
        ...SIDES.map((s) => angleWithin(body, `wrist_${s}.flex`, -20, 20, 30)),
        lockAngle(body, "lumbar.flex", 0, 20),
        lockAngle(body, "thoracic.flex", 0, 20),
        lockAngle(body, "neck.flex", 0, 6),
      ],
      effort: true,
      keyGoals: {
        start: SIDES.flatMap((s) => [angleWithin(body, `elbow_${s}.flex`, 95, 115, 60), within(({ frame }) => handInChest(body, frame, s), 0.1, 0.5, 300)]),
        end: SIDES.map((s) => angleWithin(body, `elbow_${s}.flex`, 3, 8, 80)),
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => -anchorPoint(body, frame, "grip_L").y,
      ground: "pelvisBottom",
      props: plates.props,
      propState: plates.states,
      grasps,
      loads: grasps.map((g) => hornLoad(g, 0.5, pivots[g.side], horns[g.side], bindHandles[g.side], "press")),
      // The back pad takes the push the handles put back through the trunk.
      support: { kind: "seated", passive: ["hip", "knee", "ankle"], contacts: [{ kind: "rest", anchors: ["thighFront_L", "thighFront_R"], normal: [0, -1, 0] }] },
      required: [
        { label: "Seat", anchor: "pelvisBottom", part: "seated-dip-machine.seat_pad" },
        { label: "Hips on the back pad", anchor: "sacrum", part: "seated-dip-machine.back_pad" },
        ...SIDES.flatMap((side) =>
          (["heel", "ballIn"] as const).map((part) => ({ label: `${side === "L" ? "Left" : "Right"} ${part}`, anchor: `${part}_${side}`, surfaceY: 0 })),
        ),
      ],
      checks,
      tempo: hypertrophyTempo("toEnd"),
      phaseLabels: ["Push", "Lockout", "Return", "Stretch"],
      cameraHint: { view: "Angle", azimuthDeg: -55, elevationDeg: 15 },
    };
  },
});
