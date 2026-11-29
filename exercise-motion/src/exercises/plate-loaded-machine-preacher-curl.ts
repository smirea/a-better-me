import { Vector3 } from "three";
import { anchorPoint, sideSign, SIDES, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { gripCenter, holdGrasp } from "../grasp";
import { handOnLever, hornLoad } from "../levers";
import { deg, type Vec3 } from "../math";
import { hornPlates, machineSpec, preacherCurlMachine } from "../machines";
import { checkFeetPlanted, plantBothFeet } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, restOnPlane, within } from "../solver";
import { checkShouldersSet, checkWristsNeutral, holdShouldersSet } from "./_arms";
import { BIACROMIAL } from "./_form";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

const LOAD_KG = 30;
/** The seat at the height that puts the armpits over the top of the pad. */
const SEAT = 0.0;

const still = preacherCurlMachine({ seatOffset: SEAT });
const pivot = still.pivots!.lever;
const bindHandles = { L: still.handles!.handle_L.pos, R: still.handles!.handle_R.pos };
const hornSpec = machineSpec("preacher-curl-machine").anchors.points!.horn_L;
const horn = still.pointAt(hornSpec.pos as Vec3, hornSpec.node);

/**
 * How far the back of the upper arm is off the pad, in metres. The elbow is read at its joint centre, less the arm's
 * own half-thickness behind it: the olecranon's tip turns away from the pad as the elbow bends, though the elbow
 * still rests on it.
 */
const ARM_HALF = 0.045;

/** How far each elbow's joint centre sits from the lever's axle, in metres, seen along the axle. */
function elbowOffAxle(body: Body, frame: Frame, side: Side) {
  const e = frame.pos[body.index[`elbow_${side}`]];
  return Math.hypot(e.y - pivot.origin[1], e.z - pivot.origin[2]);
}

const cues = {
  pad: "While keeping your elbows and the back of your upper arms in contact with the arm pad, curl the handles upward and back toward you in an arcing motion by bending at your elbows until they are fully bent.",
  pivot:
    "Position the back of your upper arms and elbows on top of the arm pad as your elbows are aligned with the machine’s pivot point, which is the center about which the machine’s lever arm rotates that is denoted by a small dot or circle in some machines.",
  width: "Firmly grasp the handles with your hands approximately shoulder width apart from each other as your palms are angled upward.",
  wrists: "Your wrists should be mostly straight throughout your set after grasping the handles.",
  straight: "In the starting position, your elbows should be fully straightened to allow you to train through a full range of motion.",
  still: "While your forearms move through elbow motion, the rest of your body should remain stationary throughout your set.",
  lower: "After your elbows have fully bent, reverse the motion by lowering the handles in a slow and controlled manner until your elbows have returned to a fully straightened position.",
  feet: "After adding weight plates to the machine, sit down on the seat with your feet on the ground.",
};

export const spec = composeExercise({
  id: "plate-loaded-machine-preacher-curl",
  catalogId: "2185c6f170d880508589f149c556677f",
  name: "Plate-Loaded Machine Preacher Curl",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  machines: (body) => {
    const left = handOnLever(body, still.grasp("L", "handle_L"), pivot, bindHandles.L);
    const right = handOnLever(body, still.grasp("R", "handle_R"), pivot, bindHandles.R);
    // The lever curls by turning negatively about +X; one lever under both hands follows their mean.
    return preacherCurlMachine({ seatOffset: SEAT, drive: (frame) => ({ curlDeg: -deg((left(frame) + right(frame)) / 2) }) });
  },
  setup(body, ctx) {
    const machine = ctx.machine!;
    const seat = machine.surfaces!.seat;
    const pad = machine.surfaces!.arm_pad;
    const padPoint = new Vector3(...pad.origin);
    const padNormal = new Vector3(...pad.normal);
    const grasps = SIDES.map((side) => machine.grasp(side, `handle_${side}`));
    const plates = hornPlates(machine as ReturnType<typeof preacherCurlMachine>, LOAD_KG);
    const checks: FormCheck[] = [
      {
        id: "arms-on-pad",
        label: "Elbows and upper arms stay on the pad",
        cue: cues.pad,
        evaluate: (context) =>
          everyFrame(
            context,
            (frame) =>
              Math.max(
                ...SIDES.flatMap((s) =>
                  [anchorPoint(body, frame, `upperArmBack_${s}`).sub(padPoint).dot(padNormal), frame.pos[body.index[`elbow_${s}`]].clone().sub(padPoint).dot(padNormal) - ARM_HALF].map((gap) => gap * 100),
                ),
              ),
            2,
            " cm off the pad",
          ),
      },
      {
        id: "elbows-on-axle",
        label: "Elbows in line with the lever's pivot",
        cue: cues.pivot,
        evaluate: (context) => everyFrame(context, (frame) => Math.max(...SIDES.map((s) => elbowOffAxle(body, frame, s))) * 100, 4, " cm from the axle"),
      },
      {
        id: "grip-width",
        label: "Hands about shoulder width apart",
        cue: cues.width,
        evaluate: ({ frames }) => {
          const [l, r] = grasps.map((g) => gripCenter(body, frames[0], g.side, g.grip, g.handle.radius));
          const ratio = l.distanceTo(r) / BIACROMIAL;
          return { pass: ratio >= 0.8 && ratio <= 1.25, measured: `hands ${(l.distanceTo(r) * 100).toFixed(0)} cm apart, ${ratio.toFixed(2)} shoulder widths` };
        },
      },
      {
        id: "palms-up",
        label: "Palms angled upward",
        cue: cues.width,
        evaluate: (context) =>
          everyFrame(context, (_, a) => Math.max(...SIDES.map((s) => deg(a[`forearm_${s}.pron`]) + 45)), 0, "° short of palms up (forearm rotation + 45)"),
      },
      checkWristsNeutral(cues.wrists, SIDES),
      ...SIDES.map(
        (side): FormCheck => ({
          id: `straight-${side}`,
          label: `${side === "L" ? "Left" : "Right"} elbow starts straight`,
          cue: cues.straight,
          evaluate: ({ angles }) => {
            const flex = deg(angles[0][`elbow_${side}.flex`]);
            return { pass: flex <= 12, measured: `${flex.toFixed(0)}° of elbow bend at the start` };
          },
        }),
      ),
      ...SIDES.map(
        (side): FormCheck => ({
          id: `full-curl-${side}`,
          label: `${side === "L" ? "Left" : "Right"} elbow fully bent`,
          cue: cues.pad,
          evaluate: ({ angles, sequence }) => {
            const peak = sequence.phases[0].to;
            const flex = deg(angles[peak][`elbow_${side}.flex`]);
            return { pass: flex >= 125, measured: `${flex.toFixed(0)}° of elbow bend at the top` };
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
      checkShouldersSet(SIDES),
      checkFeetPlanted(cues.feet),
      checkControlledLowering(cues.lower, "toEnd"),
    ];
    const sitting = {
      "root.y": seat.origin[1] + 0.085,
      "root.z": seat.origin[2] + 0.1,
      "root.pitch": 12,
      "hip.flex": 80,
      "hip.abd": 8,
      "knee.flex": 70,
      "lumbar.flex": 4,
      "thoracic.flex": 6,
      "shoulder.elev": 60,
      "shoulder.plane": 88,
      "shoulder.twist": 0,
      "forearm.pron": -75,
    };
    return {
      hints: {
        start: { ...sitting, "elbow.flex": 6 },
        end: { ...sitting, "elbow.flex": 132 },
      },
      goals: [
        ...plantBothFeet(body, 0.15, seat.origin[2] + 0.3, 0.12, 0, 80),
        restOnPlane(body, "pelvisBottom", new Vector3(...seat.origin), new Vector3(...seat.normal), 300, 0.008),
        ...SIDES.flatMap((s) => [
          restOnPlane(body, `upperArmBack_${s}`, padPoint, padNormal, 200, 0.008),
          within(({ frame }) => frame.pos[body.index[`elbow_${s}`]].clone().sub(padPoint).dot(padNormal), ARM_HALF - 0.01, ARM_HALF + 0.005, 300),
          within(({ frame }) => sideSign(s) * frame.pos[body.index[`elbow_${s}`]].x, 0.17, 0.19, 300),
          within(({ frame }) => elbowOffAxle(body, frame, s), 0, 0.012, 600),
        ]),
        ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { style: "underhand", weight: 400, align: 16 })),
        mirrored(body, 40),
        ...holdShouldersSet(body, SIDES),
        ...SIDES.map((s) => angleWithin(body, `wrist_${s}.flex`, -15, 15, 30)),
        // Shoulders behind the pad's top edge, armpits over it: leaning further puts the weight of the trunk on the arms.
        within(({ frame }) => anchorPoint(body, frame, "traps").z - pad.origin[2], -0.16, -0.08, 200),
        // Sitting forward on the seat, close in behind the pad.
        within(({ frame }) => anchorPoint(body, frame, "pelvisBottom").z - seat.origin[2], 0.03, 0.1, 200),
        angleWithin(body, "lumbar.flex", -8, 6, 80),
        angleWithin(body, "thoracic.flex", -5, 8, 80),
        lockAngle(body, "neck.flex", 0, 6),
      ],
      effort: true,
      steady: [(frame) => frame.pos[body.index.thoracic].z, (frame) => frame.pos[body.index.thoracic].y],
      keyGoals: {
        start: SIDES.map((s) => angleWithin(body, `elbow_${s}.flex`, 2, 8, 60)),
        end: SIDES.map((s) => angleWithin(body, `elbow_${s}.flex`, 128, 140, 60)),
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => anchorPoint(body, frame, "grip_L").y,
      ground: "pelvisBottom",
      props: plates.props,
      propState: plates.states,
      grasps,
      // One plate horn on the lever, shared by both hands.
      loads: grasps.map((g) => hornLoad(g, 0.5, pivot, horn, bindHandles[g.side], "hang")),
      // The pad takes the push the curl puts back through each upper arm, as a seat takes the pelvis.
      support: {
        kind: "seated",
        passive: ["hip", "knee", "ankle"],
        contacts: SIDES.map((s) => ({ kind: "rest" as const, anchors: [`upperArmBack_${s}`], normal: pad.normal })),
      },
      required: [
        { label: "Seat", anchor: "pelvisBottom", part: "preacher-curl-machine.seat_pad" },
        ...SIDES.flatMap((side) => [
          { label: `${side === "L" ? "Left" : "Right"} upper arm on pad`, anchor: `upperArmBack_${side}`, part: "preacher-curl-machine.arm_pad" },
          ...(["heel", "ballIn"] as const).map((part) => ({ label: `${side === "L" ? "Left" : "Right"} ${part}`, anchor: `${part}_${side}`, surfaceY: 0 })),
        ]),
      ],
      checks,
      tempo: hypertrophyTempo("toEnd"),
      phaseLabels: ["Curl", "Top", "Lower", "Stretch"],
      cameraHint: { view: "Angle", azimuthDeg: -20, elevationDeg: 30 },
    };
  },
});
