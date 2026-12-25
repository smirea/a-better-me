import { anchorPoint, SIDES, type Body, type Frame } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { carryProp, graspProp, holdGrasp } from "../grasp";
import { deg } from "../math";
import { cableAttachment, cableEyeAt, cableTether, propHandles, singleCableTowerMachine } from "../machines";
import { plantBothFeet, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, within } from "../solver";
import { checkControlledLowering, checkShouldersSet, checkWristsNeutral, holdShouldersSet, LIFT_FIRST } from "./_arms";
import { armFromVertical, kneeBend, pelvisTilt, shinLean, spanOf } from "./_standing-cable";
import { torsoLean } from "./_dumbbells";
import { soleContacts } from "./_smith";
import { elbowBend } from "./_arm-lever";

const LOAD_KG = 20;
/** The low pulley's outlet in front of the heels: a small step back, so the cable runs mildly diagonal. */
const PULLEY_Z = 0.45;
const HEEL_Z = -0.08;
const REST_CABLE = 0.5;
/** Half the distance between the hands: about shoulder width. */
const GRIP = 0.2;
/** "Slightly in front of your body", in degrees forward of hanging straight down. */
const ARMS_FORWARD: [number, number] = [3, 25];

const bar = cableAttachment("bar", "prop-straight-bar");
const handle = propHandles("prop-straight-bar").grip;

function meanArm(body: Body, frame: Frame) {
  return (armFromVertical(body, frame, "L") + armFromVertical(body, frame, "R")) / 2;
}

const checks: FormCheck[] = [
  checkControlledLowering("After your elbows have fully flexed, reverse the motion by lowering the bar in a controlled manner until your elbows have returned to an extended position."),
  checkShouldersSet(SIDES),
  checkWristsNeutral("Curl the bar with the wrists held straight, neither curling the bar in nor letting it bend the wrists back.", SIDES),
  {
    id: "underhand",
    label: "Underhand grip",
    cue: "Grasp the bar with approximately a shoulder width grip and an underhand grip such that your palms are directed forward.",
    evaluate: (context) => {
      const { hi } = spanOf(context, (_frame, i) => Math.max(...SIDES.map((side) => deg(context.angles[i][`forearm_${side}.pron`]))));
      return { pass: hi <= -50, measured: `forearms turned at least ${(-hi).toFixed(0)}° toward underhand` };
    },
  },
  {
    id: "starts-extended",
    label: "Starts with the elbows fully extended",
    cue: "Make sure tension is present from the cable station while your elbows are fully extended, rather than slack being present in the cable.",
    evaluate: ({ angles, top }) => {
      const elbow = Math.max(deg(angles[top]["elbow_L.flex"]), deg(angles[top]["elbow_R.flex"]));
      return { pass: elbow <= 12, measured: `elbows ${elbow.toFixed(0)}° from straight at the start` };
    },
  },
  {
    id: "arms-forward",
    label: "Upper arms slightly in front of the body",
    cue: "To maintain a fully extended elbow position with a diagonal line of pull, you will position your upper arms slightly in front of your body by flexing at your shoulders instead of keeping your upper arms pinned to your sides.",
    evaluate: ({ body, frames, top }) => {
      const arm = meanArm(body, frames[top]);
      return {
        pass: arm >= ARMS_FORWARD[0] && arm <= ARMS_FORWARD[1],
        measured: `upper arms ${arm.toFixed(0)}° forward of vertical at the start`,
      };
    },
  },
  {
    id: "arms-fixed",
    label: "Upper arms stay fixed",
    cue: "Curl the bar upward by bending at your elbows while keeping your upper arms fixed in the same position that allowed your elbows to be fully extended at the start of the rep.",
    evaluate: (context) => {
      const { lo, hi, range } = spanOf(context, (frame) => meanArm(context.body, frame));
      return { pass: range <= 10, measured: `upper arms move ${range.toFixed(0)}° (${lo.toFixed(0)}° to ${hi.toFixed(0)}° forward)` };
    },
  },
  {
    id: "full-curl",
    label: "Elbows fully flex",
    cue: "After your elbows have fully flexed, reverse the motion by lowering the bar in a controlled manner until your elbows have returned to an extended position.",
    evaluate: ({ angles, bottom }) => {
      const elbow = Math.min(deg(angles[bottom]["elbow_L.flex"]), deg(angles[bottom]["elbow_R.flex"]));
      return { pass: elbow >= 125, measured: `elbows bend to ${elbow.toFixed(0)}°` };
    },
  },
  {
    id: "upright",
    label: "Stands upright",
    cue: "While keeping your elbows extended, stand upright while gripping the bar.",
    evaluate: (context) =>
      everyFrame(context, (frame) => Math.abs(torsoLean(context.body, frame)), 10, "° of torso lean"),
  },
];

const stand = {
  ...POSTURE_HINTS.standing,
  "shoulder.elev": 12,
  "shoulder.plane": 85,
  "shoulder.twist": 0,
  "elbow.flex": 6,
  "forearm.pron": -75,
  "wrist.flex": 0,
  "wrist.dev": 0,
};

export const spec = composeExercise({
  id: "cable-straight-bar-biceps-curl",
  catalogId: "1a15c6f170d8809bba44ff563ead6a65",
  name: "Cable Straight Bar Biceps Curl",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  machines: () =>
    singleCableTowerMachine({
      pulleyY: 0,
      pos: [0, 0, PULLEY_Z + 0.31],
      restCable: REST_CABLE,
      handle: (_frame, _extras, propStates) => cableEyeAt(bar, propStates[0]),
    }),
  setup(body, ctx) {
    const machine = ctx.machine!;
    const pulley = machine.pulleys!.pulley.pos;
    const gL = graspProp("L", "bar", handle);
    const gR = graspProp("R", "bar", handle);
    const cable = cableTether("cable", machine as unknown as Parameters<typeof cableTether>[1], "pulley", bar, [bar]);
    return {
      hints: {
        start: stand,
        end: { ...stand, "elbow.flex": 135 },
      },
      goals: [
        ...plantBothFeet(body, 0.13, HEEL_Z, 0.1, 0, 140),
        mirrored(body, 60),
        ...holdGrasp(body, gL, ctx.live, { style: "underhand", weight: 90, align: 16, at: GRIP }),
        ...holdGrasp(body, gR, ctx.live, { style: "underhand", weight: 90, align: 16, at: -GRIP }),
        within(({ frame }) => torsoLean(body, frame), -6, 6, 4),
        within(({ frame }) => meanArm(body, frame), ARMS_FORWARD[0] + 2, ARMS_FORWARD[1] - 3, 4),
        ...SIDES.flatMap((side) => [
          angleWithin(body, `forearm_${side}.pron`, -85, -60, 80),
          angleWithin(body, `wrist_${side}.flex`, -15, 15, 80),
          angleWithin(body, `knee_${side}.flex`, 2, 12, 60),
          // Elbows beside the ribs, not flared or pressed into them.
          within(({ frame }) => {
            const s = side === "L" ? 1 : -1;
            return s * (frame.pos[body.index[`elbow_${side}`]].x - frame.pos[body.index[`shoulder_${side}`]].x);
          }, -0.01, 0.06, 200),
          // The bar clears the thighs at the bottom.
          within(({ frame }) => anchorPoint(body, frame, `grip_${side}`).z - anchorPoint(body, frame, `thighFront_${side}`).z, 0.03, 1, 300),
        ]),
        ...holdShouldersSet(body, SIDES),
        lockAngle(body, "lumbar.flex", 0, 60),
        lockAngle(body, "thoracic.flex", 0, 60),
        lockAngle(body, "neck.flex", 0, 8),
      ],
      effort: true,
      steady: [
        (frame) => torsoLean(body, frame),
        (frame) => pelvisTilt(body, frame),
        (frame) => kneeBend(body, frame),
        (frame) => shinLean(body, frame),
        (frame) => meanArm(body, frame),
      ],
      keyGoals: {
        start: SIDES.map((side) => angleWithin(body, `elbow_${side}.flex`, 0, 6, 150)),
        end: SIDES.map((side) => angleWithin(body, `elbow_${side}.flex`, 130, 145, 150)),
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => elbowBend(body, frame, "L"),
      tempo: LIFT_FIRST,
      phaseLabels: ["Curl", "Top", "Lower", "Bottom"],
      ground: "heel_L",
      props: [bar],
      propState: (frame) => [carryProp(body, frame, bar, [gL, gR], { toward: pulley })],
      grasps: [gL, gR],
      tethers: [cable.def],
      tetherState: (frame, extras, propStates) => [cable.state(frame, extras, propStates)],
      loads: [
        {
          anchor: "grip_L",
          with: "grip_R",
          share: 1,
          grip: "hang",
          pulley: [pulley[0], pulley[1], pulley[2]],
          eye: 0.082,
          rest: REST_CABLE,
        },
      ],
      support: { kind: "standing" },
      required: soleContacts(),
      checks,
      cameraHint: { view: "Angle", azimuthDeg: -60, elevationDeg: 12, zoom: 1.12 },
    };
  },
});
