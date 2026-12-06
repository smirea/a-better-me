import { anchorPoint, SIDES, type Body, type Frame } from "../body";
import { everyFrame } from "../checks";
import { footContact, type FormCheck } from "../exercise";
import { holdGrasp } from "../grasp";
import type { LeverSquatState } from "../machines";
import { machineSpec, type MachineInstance } from "../machines/core";
import { deg } from "../math";
import { checkFlatBack, checkJointWithinAt, checkNeutralNeck, plantBothFeetOnPlate, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { kneeOffFootLine, lockAngle, mirrored } from "../solver";
import { HANDS_BY_HEAD, rideBackAndShoulderPads, trunkTurn, turnAbout } from "./_leg-machines";

type Build = (options: Partial<LeverSquatState> & { drive?: (frame: Frame) => Partial<LeverSquatState> }) => MachineInstance<LeverSquatState>;

export interface LeverSquatOptions {
  id: string;
  catalogId: string;
  name: string;
  kg: number;
  build: Build;
  /** The arm's node and which way its axle turns to raise the pads (+1 positive X rotation). */
  node: string;
  sign: 1 | -1;
  stanceX: number;
  toeOut: number;
  heelAlong: number;
  /** Seeds for the top and the bottom: the root's height and depth, the trunk's pitch, hip, knee and ankle angles. */
  top: { y: number; z: number; pitch: number; hip: number; knee: number; ankle: number };
  bottom: { y: number; z: number; pitch: number; hip: number; knee: number; ankle: number };
  depth: { min: number; max: number; cue: string };
  lockoutCue: string;
  backCue: string;
  neckCue: string;
}

/**
 * A squat with the back and shoulders on pads that ride one arm about world X: the arm's angle is the one extra
 * unknown, and the pads' planes turn with it.
 */
export function leverSquat(o: LeverSquatOptions) {
  const spec = machineSpec(o.build({}).id);
  const pivot = spec.nodes[o.node].pivot;
  const padUp = spec.anchors.surfaces!.back.up;
  // The arm follows the trunk; until the body exists the turn reads zero.
  let turn: (frame: Frame) => number = () => 0;
  const machine = o.build({ drive: (frame) => ({ liftDeg: o.sign * deg(turn(frame)) }) });
  const checks = (body: Body): FormCheck[] => [
    ...SIDES.flatMap((side) => [
      checkJointWithinAt(`depth-${side}`, `${side === "L" ? "Left" : "Right"} knee bends past 90°`, o.depth.cue, `knee_${side}.flex`, "peak", o.depth.min, o.depth.max),
      checkJointWithinAt(`lockout-${side}`, `${side === "L" ? "Left" : "Right"} knee straight or just bent at the top`, o.lockoutCue, `knee_${side}.flex`, "start", 0, 20),
    ]),
    {
      id: "knees-track-toes",
      label: "Knees track over the toes",
      cue: "Strive to keep each knee aligned with the second toe (the toe next to your big toe) or the third toe of that side's foot as you avoid letting your knees cave inward relative to your feet.",
      evaluate: (context) =>
        everyFrame(context, (frame) => Math.max(...SIDES.map((s) => Math.abs(kneeOffFootLine(body, frame, s)))) * 100, 4, " cm off the foot line"),
    },
    checkFlatBack(o.backCue),
    checkNeutralNeck(o.neckCue),
  ];
  const pose = (p: LeverSquatOptions["top"]) => ({
    ...POSTURE_HINTS.standing,
    ...HANDS_BY_HEAD,
    "root.y": p.y,
    "root.z": p.z,
    "root.pitch": p.pitch,
    "hip.flex": p.hip,
    "hip.abd": 10,
    "hip.rot": 12,
    "knee.flex": p.knee,
    "ankle.dorsi": p.ankle,
  });
  const part = (name: string) => `${machine.id}.${name}`;
  return composeExercise({
    id: o.id,
    catalogId: o.catalogId,
    name: o.name,
    defaultLoadKg: o.kg,
    loadUnit: "total",
    machines: machine,
    setup(body, ctx) {
      const t = trunkTurn(body, padUp);
      turn = t;
      const plate = machine.footplates!.footplate.surface;
      const grasps = [machine.grasp("L", "handle_L"), machine.grasp("R", "handle_R")];
      return {
        hints: { start: pose(o.top), end: pose(o.bottom) },
        extras: 0,
        extraStart: [],
        goals: [
          ...rideBackAndShoulderPads(body, machine.surfaces!, turnAbout(pivot, t)),
          ...plantBothFeetOnPlate(body, plate, o.stanceX, o.heelAlong, o.toeOut, 40),
          // Fists beside the head with the elbows out: the thumbs point back toward the pad, which no grip style names.
          ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live)),
          mirrored(body, 6),
        ],
        keyGoals: {
          start: [lockAngle(body, "knee_L.flex", o.top.knee, 40)],
          end: [lockAngle(body, "knee_L.flex", o.bottom.knee, 30)],
        },
        stiffness: { default: 1, lumbar: 10, thoracic: 10, neck: 4, clavicle: 12 },
        progress: (frame) => anchorPoint(body, frame, "sacrum").y,
        ground: "heel_L",
        grasps,
        loads: [],
        support: {
          kind: "supported",
          passive: ["lumbar", "thoracic", "neck"],
          // The pads press the shoulders down the trunk with the arm's load.
          contacts: [
            { kind: "rest", anchors: ["shoulderTop_L", "shoulderTop_R"], normal: [0, -1, 0], share: 1 },
            ...SIDES.map((side) => footContact(side)),
          ],
        },
        required: [
          { label: "Back pad", anchor: "upperBack", part: part("back_pad") },
          { label: "Hips on the pad", anchor: "sacrum", part: part("back_pad") },
          { label: "Left shoulder pad", anchor: "shoulderTop_L", part: part("shoulder_pad_L") },
          { label: "Right shoulder pad", anchor: "shoulderTop_R", part: part("shoulder_pad_R") },
          { label: "Left heel", anchor: "heel_L", part: part("footplate_plate") },
          { label: "Right heel", anchor: "heel_R", part: part("footplate_plate") },
          { label: "Left forefoot", anchor: "ballIn_L", part: part("footplate_plate") },
          { label: "Right forefoot", anchor: "ballIn_R", part: part("footplate_plate") },
        ],
        checks: checks(body),
        cameraHint: { view: "Side", elevationDeg: 10, zoom: 0.9 },
      };
    },
  });
}
