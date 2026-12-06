import { Vector3 } from "three";
import { SIDES, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import { pointOnPad } from "../equipment";
import type { ExerciseSpec, FormCheck } from "../exercise";
import { holdGrasp, type Grasp } from "../grasp";
import { handOnLever, hornLoad, leverLoad } from "../levers";
import { deg, type Vec3 } from "../math";
import { hornPlates, machineSpec, type LoadedBackExtensionState, type MachineInstance } from "../machines";
import { checkFlatBack, checkNeutralNeck } from "../postures";
import { composeExercise } from "../scene";
import { lockAngle, mirrored, plantFootFlat, restOnPlane } from "../solver";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

type Machine = (options: Partial<LoadedBackExtensionState> & { drive?: (frame: Frame) => Partial<LoadedBackExtensionState> }) => MachineInstance<LoadedBackExtensionState>;

/** How far the heels sit from the footplate's heel edge, in metres: measured with the hips on the machine's hip point. */
const HEEL_ALONG = 0.045;

const along = new Vector3();
/**
 * How far the torso bends off the line of the legs, in degrees: 0 with the shoulders on the line from the knees through
 * the hips, positive hinged forward.
 */
function hinge(body: Body, frame: Frame) {
  const knee = frame.pos[body.index.knee_L].clone().add(frame.pos[body.index.knee_R]).multiplyScalar(0.5);
  const hip = frame.pos[body.index.pelvis];
  const shoulder = frame.pos[body.index.shoulder_L].clone().add(frame.pos[body.index.shoulder_R]).multiplyScalar(0.5);
  along.subVectors(hip, knee).normalize();
  const torso = shoulder.sub(hip).normalize();
  const angle = deg(along.angleTo(torso));
  return torso.y < along.y ? angle : -angle;
}

/**
 * A 45° back extension on a lever machine: feet on the plate, calves under the rollers, thighs on the hip pad, and a
 * bar hung on a lever an arm's length under the hip axis, held with straight arms as the torso hinges.
 */
export function machineBackExtension(config: {
  id: string;
  catalogId: string;
  name: string;
  defaultLoadKg: number;
  machine: Machine;
  load: { stackShare: number } | { plates: true };
}): ExerciseSpec {
  const still = config.machine({});
  const pivot = still.pivots!.lever;
  const bindBar = { L: still.handles!.grip_L.pos, R: still.handles!.grip_R.pos };
  // The lever lifts the bar by turning positively about its axis.
  const lifted = (body: Body, grasp: Grasp) => {
    const turn = handOnLever(body, grasp, pivot, bindBar[grasp.side]);
    return (frame: Frame) => deg(turn(frame));
  };
  return composeExercise({
    id: config.id,
    catalogId: config.catalogId,
    name: config.name,
    defaultLoadKg: config.defaultLoadKg,
    loadUnit: "total",
    machines: (body) => {
      const left = lifted(body, still.grasp("L", "grip_L"));
      const right = lifted(body, still.grasp("R", "grip_R"));
      return config.machine({ drive: (frame) => ({ liftDeg: (left(frame) + right(frame)) / 2 }) });
    },
    setup(body, ctx) {
      const machine = ctx.machine!;
      const id = machine.id;
      const feet = machine.surfaces!.feet;
      // The bar turns in the hands as the lever swings under arms that stay plumb, so the palms keep no fixed roll on it.
      const grasps = SIDES.map((side) => ({ ...machine.grasp(side, `grip_${side}`), orient: false }));
      const lift = lifted(body, grasps[0]);
      const plates = "plates" in config.load ? hornPlates(machine as MachineInstance<LoadedBackExtensionState>, config.defaultLoadKg / 2) : null;
      const points = machineSpec(id).anchors.points ?? {};
      const hip = points.hip.pos;
      const hornAt = (side: Side) => still.pointAt(points[`horn_${side}`].pos as Vec3, points[`horn_${side}`].node);
      const plane = (name: string) => {
        const s = machine.surfaces![name];
        return [new Vector3(...s.origin), new Vector3(...s.normal)] as const;
      };
      const checks: FormCheck[] = [
        {
          id: "arms-straight",
          label: "Elbows straight on the bar",
          cue: "Hinge at your hips to lower your torso until you are low enough to grasp the bar firmly with your elbows straight, palms facing backward, and hands about shoulder-width apart.",
          evaluate: (context) => everyFrame(context, (_f, a) => Math.max(deg(a["elbow_L.flex"]), deg(a["elbow_R.flex"])), 12, "° of elbow bend"),
        },
        {
          id: "knees-straight",
          label: "Knees straight",
          cue: "Maintain a straight knee position throughout your set, but avoid intentionally locking your knees out by squeezing your quads.",
          evaluate: (context) => everyFrame(context, (_f, a) => Math.max(deg(a["knee_L.flex"]), deg(a["knee_R.flex"])), 12, "° of knee bend"),
        },
        {
          id: "aligned-at-top",
          label: "Torso in line with the legs at the top",
          cue: "At the top, you should essentially be able to draw a straight line from your knees through your hips to your shoulders when viewed from the side, like you could do when standing upright.",
          evaluate: ({ frames, bottom }) => {
            const off = hinge(body, frames[bottom]);
            return { pass: Math.abs(off) <= 10, measured: `torso ${off.toFixed(0)}° off the line of the legs at the top` };
          },
        },
        {
          id: "full-hinge",
          label: "Hinges through the hips' range",
          cue: "Reverse the movement to lower your torso by hinging at your hips through your full range of motion in a controlled manner without rounding your lower back.",
          evaluate: ({ frames, top }) => {
            const bend = hinge(body, frames[top]);
            return { pass: bend >= 60, measured: `torso hinged ${bend.toFixed(0)}° off the legs at the bottom` };
          },
        },
        checkFlatBack("While keeping your back in a rigid position, lift your torso up through your hips until you can fully squeeze your glutes with your torso aligned with your legs.", 12),
        checkNeutralNeck("Throughout the exercise, keep your neck near a neutral position, like you have when you are normally standing upright and looking straight ahead."),
        checkControlledLowering(
          "Reverse the movement to lower your torso by hinging at your hips through your full range of motion in a controlled manner without rounding your lower back.",
          "toEnd",
        ),
      ];
      const prone = {
        "root.y": hip[1],
        "root.z": hip[2],
        "hip.abd": 4,
        "knee.flex": 3,
        "ankle.dorsi": 0,
        "lumbar.flex": 0,
        "thoracic.flex": 4,
        "neck.flex": 0,
        "elbow.flex": 3,
        "forearm.pron": 80,
      };
      const [thighL, thighN] = plane("hip_pad_L");
      const [thighR] = plane("hip_pad_R");
      const [calfL, calfN] = plane("ankle_roller_L");
      const [calfR] = plane("ankle_roller_R");
      return {
        hints: {
          start: { ...prone, "root.pitch": 125, "hip.flex": 82, "shoulder.elev": 40, "shoulder.plane": 90 },
          end: { ...prone, "root.pitch": 45, "hip.flex": 0, "shoulder.elev": 40, "shoulder.plane": 90 },
        },
        goals: [
          ...SIDES.flatMap((side) =>
            plantFootFlat(body, side, feet, pointOnPad(feet, HEEL_ALONG, 0, (side === "L" ? 1 : -1) * 0.11), 0, 120),
          ),
          restOnPlane(body, "thighFront_L", thighL, thighN, 120, 0.006),
          restOnPlane(body, "thighFront_R", thighR, thighN, 120, 0.006),
          restOnPlane(body, "shinBack_L", calfL, calfN, 60, 0.004),
          restOnPlane(body, "shinBack_R", calfR, calfN, 60, 0.004),
          mirrored(body, 40),
          ...SIDES.map((s) => lockAngle(body, `knee_${s}.flex`, 3, 60)),
          ...SIDES.map((s) => lockAngle(body, `elbow_${s}.flex`, 3, 60)),
          ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { style: "overhand", weight: 250, align: 16, wrist: 1 })),
          lockAngle(body, "lumbar.flex", 0, 40),
          lockAngle(body, "thoracic.flex", 4, 25),
          lockAngle(body, "neck.flex", 0, 10),
        ],
        effort: true,
        keyGoals: {
          start: [({ frame, push }) => push((200 * (lift(frame) - 2)) / 57.3)],
          end: [({ frame, push }) => push((150 * hinge(body, frame)) / 57.3)],
        },
        stiffness: { default: 0.3, root: 0.3 },
        progress: (frame) => lift(frame) / 57.3,
        ground: "heel_L",
        grasps,
        ...(plates ? { props: plates.props, propState: plates.states } : {}),
        loads: grasps.map((g) =>
          "plates" in config.load
            ? hornLoad(g, 0.5, pivot, hornAt(g.side), bindBar[g.side], "hang")
            : leverLoad(g, config.load.stackShare, pivot, -1, "hang"),
        ),
        support: {
          kind: "supported",
          passive: ["knee", "ankle"],
          contacts: [
            { kind: "rest", anchors: ["thighFront_L", "thighFront_R"], normal: thighN.toArray() as Vec3 },
            { kind: "rest", anchors: ["shinBack_L", "shinBack_R"], normal: calfN.toArray() as Vec3 },
          ],
        },
        required: [
          { label: "Left thigh on the pad", anchor: "thighFront_L", prop: `${id}.hip_pad` },
          { label: "Right thigh on the pad", anchor: "thighFront_R", prop: `${id}.hip_pad` },
          { label: "Left calf under the roller", anchor: "shinBack_L", part: `${id}.ankle_roller` },
          { label: "Right calf under the roller", anchor: "shinBack_R", part: `${id}.ankle_roller` },
          ...SIDES.flatMap((side) =>
            (["heel", "ballIn"] as const).map((part) => ({ label: `${side === "L" ? "Left" : "Right"} ${part}`, anchor: `${part}_${side}`, part: `${id}.footplate` })),
          ),
        ],
        checks,
        tempo: hypertrophyTempo("toEnd"),
        phaseLabels: ["Lift", "Squeeze", "Lower", "Stretch"],
        cameraHint: { view: "Side", azimuthDeg: -80, elevationDeg: 8 },
      };
    },
  });
}
