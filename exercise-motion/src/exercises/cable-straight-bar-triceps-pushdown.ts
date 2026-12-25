import { anchorPoint, SIDES, type Body, type Frame } from "../body";
import type { FormCheck } from "../exercise";
import { carryProp, graspProp, holdGrasp } from "../grasp";
import { deg } from "../math";
import { cableAttachment, cableEyeAt, cableTether, propHandles, singleCableTowerMachine } from "../machines";
import { plantBothFeet, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, within } from "../solver";
import { checkControlledLowering, checkShouldersSet, checkWristsNeutral, holdShouldersSet, LIFT_FIRST } from "./_arms";
import { armFromTorso, checkLeanHeld, kneeBend, shinLean, pelvisTilt, spanOf } from "./_standing-cable";
import { torsoLean } from "./_dumbbells";
import { soleContacts } from "./_smith";
import { elbowBend } from "./_arm-lever";

const LOAD_KG = 25;
/** The pulley's outlet in front of the heels: one step back from the column, as in the catalog's photos. */
const PULLEY_Z = 0.45;
const HEEL_Z = -0.08;
const REST_CABLE = 0.3;
/** Half the distance between the hands: a little inside shoulder width, on the knurled part of the bar. */
const GRIP = 0.15;
/** How far the bar's eye rides above the grips. */
const EYE_ABOVE_GRIPS = 0.082;
/** "Slightly lean forward by hinging at your hips", in degrees. */
const LEAN: [number, number] = [5, 20];
/** Upper arms "at your sides": how far forward or back of the torso's line they may sit, in degrees. */
const AT_SIDES: [number, number] = [-20, 20];

const bar = cableAttachment("bar", "prop-straight-bar");
const handle = propHandles("prop-straight-bar").grip;

function meanArm(body: Body, frame: Frame) {
  return (armFromTorso(body, frame, "L") + armFromTorso(body, frame, "R")) / 2;
}

const checks: FormCheck[] = [
  checkControlledLowering("Reverse the motion by bending your elbows through your available range of motion to raise the bar in a controlled manner until you have returned to the starting position."),
  checkShouldersSet(SIDES),
  checkWristsNeutral("Push the bar down with the wrists in line with the forearms, not bent back over the bar.", SIDES),
  checkLeanHeld(
    "Take a step backward and slightly lean forward by hinging at your hips. Maintain this slight torso lean throughout your set.",
    LEAN[0],
    LEAN[1],
  ),
  {
    id: "arms-at-sides",
    label: "Upper arms stay at the sides",
    cue: "Pull your upper arms down and back until they are positioned at your sides with your elbows close to fully bent. Maintain this upper arm position throughout your set.",
    evaluate: (context) => {
      const { lo, hi, range } = spanOf(context, (frame) => meanArm(context.body, frame));
      return {
        pass: lo >= AT_SIDES[0] && hi <= AT_SIDES[1] && range <= 12,
        measured: `upper arms sit ${lo.toFixed(0)}° to ${hi.toFixed(0)}° forward of the torso`,
      };
    },
  },
  {
    id: "start-bent",
    label: "Starts with the elbows nearly fully bent",
    cue: "Pull your upper arms down and back until they are positioned at your sides with your elbows close to fully bent.",
    evaluate: ({ angles, top }) => {
      const elbow = Math.min(deg(angles[top]["elbow_L.flex"]), deg(angles[top]["elbow_R.flex"]));
      return { pass: elbow >= 130, measured: `elbows bend ${elbow.toFixed(0)}° at the start` };
    },
  },
  {
    id: "elbows-straight",
    label: "Elbows straighten",
    cue: "Push the bar downward by extending your elbows until they are straightened.",
    evaluate: ({ angles, bottom }) => {
      const elbow = Math.max(deg(angles[bottom]["elbow_L.flex"]), deg(angles[bottom]["elbow_R.flex"]));
      return { pass: elbow <= 10, measured: `elbows finish ${elbow.toFixed(0)}° from straight` };
    },
  },
  {
    id: "bar-at-thighs",
    label: "Bar finishes in front of the thighs",
    cue: "At the end of this motion, the bar should be situated in front of your thighs.",
    evaluate: ({ body, frames, bottom }) => {
      const frame = frames[bottom];
      const misses = SIDES.map((side) => {
        const hand = anchorPoint(body, frame, `grip_${side}`);
        const thigh = anchorPoint(body, frame, `thighFrontMid_${side}`);
        const hip = frame.pos[body.index[`hip_${side}`]].y;
        const knee = frame.pos[body.index[`knee_${side}`]].y;
        return { ahead: hand.z - thigh.z, between: hand.y <= hip && hand.y >= knee };
      });
      const ahead = Math.min(...misses.map((m) => m.ahead));
      return {
        pass: ahead >= 0 && ahead <= 0.15 && misses.every((m) => m.between),
        measured: `bar finishes ${(ahead * 100).toFixed(0)} cm in front of the thighs, between hip and knee: ${misses.every((m) => m.between)}`,
      };
    },
  },
  {
    id: "overhand",
    label: "Overhand grip",
    cue: "While facing the cable station, reach up and grasp the bar with an overhand grip such that your palms are facing away from you.",
    evaluate: (context) => {
      const { lo } = spanOf(context, (_frame, i) =>
        Math.min(...SIDES.map((side) => deg(context.angles[i][`forearm_${side}.pron`]))),
      );
      return { pass: lo >= 50, measured: `forearms turned at least ${lo.toFixed(0)}° toward overhand` };
    },
  },
];

const top = {
  ...POSTURE_HINTS.standing,
  "root.pitch": 12,
  "hip.flex": 14,
  "knee.flex": 8,
  "neck.flex": -4,
  "shoulder.elev": 14,
  "shoulder.plane": 70,
  "shoulder.twist": 20,
  "elbow.flex": 125,
  "forearm.pron": 80,
  "wrist.flex": 0,
  "wrist.dev": 0,
};

export const spec = composeExercise({
  id: "cable-straight-bar-triceps-pushdown",
  catalogId: "1a15c6f170d8801d9337dba3dcb34a88",
  name: "Cable Straight Bar Triceps Pushdown",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  machines: () =>
    singleCableTowerMachine({
      pulleyY: 5,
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
        start: top,
        end: { ...top, "shoulder.elev": 12, "shoulder.plane": 40, "shoulder.twist": 10, "elbow.flex": 4 },
      },
      goals: [
        ...plantBothFeet(body, 0.13, HEEL_Z, 0.1, 0, 140),
        mirrored(body, 40),
        within(({ frame }) => torsoLean(body, frame), LEAN[0] + 3, LEAN[1] - 3, 4),
        ...SIDES.flatMap((side) => [
          within(({ frame }) => armFromTorso(body, frame, side), 2, AT_SIDES[1] - 4, 4),
          angleWithin(body, `knee_${side}.flex`, 2, 12, 60),
          angleWithin(body, `wrist_${side}.flex`, -15, 15, 80),
          // Elbows beside the ribs, not flared or pressed into them.
          within(({ frame }) => {
            const s = side === "L" ? 1 : -1;
            return s * (frame.pos[body.index[`elbow_${side}`]].x - frame.pos[body.index[`shoulder_${side}`]].x);
          }, 0.005, 0.05, 200),
          // Shoulders stay set: the bar clears the thighs with the upper arms a little forward, not by reaching.
          // The bar passes in front of the thighs, never into them.
          within(({ frame }) => anchorPoint(body, frame, `grip_${side}`).z - anchorPoint(body, frame, `thighFrontMid_${side}`).z, 0.03, 1, 300),
          angleWithin(body, `forearm_${side}.pron`, 60, 85, 80),
        ]),
        ...holdGrasp(body, gL, ctx.live, { style: "overhand", weight: 90, align: 16, at: GRIP }),
        ...holdGrasp(body, gR, ctx.live, { style: "overhand", weight: 90, align: 16, at: -GRIP }),
        ...holdShouldersSet(body, SIDES),
        lockAngle(body, "lumbar.flex", 0, 60),
        lockAngle(body, "thoracic.flex", 0, 60),
        lockAngle(body, "neck.flex", -4, 8),
      ],
      effort: true,
      steady: [(frame) => torsoLean(body, frame), (frame) => pelvisTilt(body, frame), (frame) => kneeBend(body, frame), (frame) => shinLean(body, frame), (frame) => meanArm(body, frame)],
      keyGoals: {
        start: [
          ...SIDES.map((side) => angleWithin(body, `elbow_${side}.flex`, 128, 145, 60)),
          // The bar starts in front of the chest, as in the catalog's photos.
          ...SIDES.map((side) =>
            within(({ frame }) => anchorPoint(body, frame, `grip_${side}`).z - anchorPoint(body, frame, "sternum").z, 0.1, 0.25, 300),
          ),
          ...SIDES.map((side) =>
            within(({ frame }) => anchorPoint(body, frame, `grip_${side}`).y - anchorPoint(body, frame, "sternum").y, -0.12, 0.02, 300),
          ),
        ],
        end: SIDES.map((side) => angleWithin(body, `elbow_${side}.flex`, 0, 6, 150)),
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => -elbowBend(body, frame, "L"),
      tempo: LIFT_FIRST,
      phaseLabels: ["Push", "Lockout", "Return", "Stretch"],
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
          // The cable pulls the bar up and the palms push it down: a press, not a hang.
          grip: "press",
          pulley: [pulley[0], pulley[1], pulley[2]],
          eye: EYE_ABOVE_GRIPS,
          rest: REST_CABLE,
        },
      ],
      support: { kind: "standing" },
      required: soleContacts(),
      checks,
      cameraHint: { view: "Angle", azimuthDeg: -60, elevationDeg: 12, zoom: 1.2 },
    };
  },
});
