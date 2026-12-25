import { anchorPoint, SIDES, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { carryProp, graspProp } from "../grasp";
import { deg } from "../math";
import { cableAttachment, cableEyeAt, cableTether, dualAdjustablePulleyMachine, propHandles } from "../machines";
import { plantBothFeet, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, within } from "../solver";
import { checkControlledLowering, LIFT_FIRST } from "./_arms";
import { forearmTilt, overheadFlare } from "./_dumbbell-press";
import { torsoLean } from "./_dumbbells";
import { soleContacts } from "./_smith";

const LOAD_KG = 15;
/**
 * "Moderately outside shoulder width apart", and "not meaningfully further apart than your wingspan": 1.2 m between
 * the pulleys. The elbow-width 0.9 m the catalog also offers puts each pulley straight under its flared elbow, and
 * with the forearm vertical over it the cable runs up through the elbow; from 0.6 out it passes 3 cm outside.
 */
const HALF_WIDTH = 0.6;
/** The pulleys' exits sit this far in front of the columns' centre line; the lifter stands on the exit line. */
const EXIT_Z = 0.21;
const REST_CABLE = 1.0;
const STANCE_X = 0.14;

const handle = propHandles("prop-d-handle").grip;
const handles = { L: cableAttachment("handleL", "prop-d-handle"), R: cableAttachment("handleR", "prop-d-handle") };
const grasps = SIDES.map((side) => graspProp(side, `handle${side}`, handle));

/** How far the hand sits outside the shoulder joint, in metres. */
function handOutside(body: Body, frame: Frame, side: Side): number {
  const s = side === "L" ? 1 : -1;
  return s * (anchorPoint(body, frame, `grip_${side}`).x - frame.pos[body.index[`shoulder_${side}`]].x);
}

export const spec = composeExercise({
  id: "cable-shoulder-press",
  catalogId: "2aa5c6f170d8805eba89d16e66093142",
  name: "Cable Shoulder Press",
  defaultLoadKg: LOAD_KG,
  loadUnit: "perSide",
  machines: () =>
    dualAdjustablePulleyMachine({
      halfWidth: HALF_WIDTH,
      pulleyY: 0,
      pos: [0, 0, -EXIT_Z],
      restCable: REST_CABLE,
      handles: (_frame, _extras, propStates) => ({ L: cableEyeAt(handles.L, propStates[0]), R: cableEyeAt(handles.R, propStates[1]) }),
    }),
  setup(body, ctx) {
    const machine = ctx.machine!;
    const pulleys = { L: machine.pulleys!.pulley_L.pos, R: machine.pulleys!.pulley_R.pos };
    const props = [handles.L, handles.R];
    const cables = SIDES.map((side) =>
      cableTether(`cable_${side}`, machine as unknown as Parameters<typeof cableTether>[1], `pulley_${side}`, handles[side], props),
    );
    const checks: FormCheck[] = [
      checkControlledLowering("There is no need to perform this lowering phase extremely slowly, but you should actively resist the cables rather than letting them abruptly yank your arms down."),
      {
        id: "flare",
        label: "Elbows flare 60-75°",
        cue: "Using about 60-75 degrees of elbow flare is commonly appropriate. In this position, your elbows will point more out to the side than forward, but they will not be fully flared out.",
        evaluate: ({ body: b, frames, top }) => {
          const flare = SIDES.map((side) => overheadFlare(b, frames[top], side));
          return { pass: flare.every((f) => f >= 57 && f <= 78), measured: `elbow flare ${flare.map((f) => f.toFixed(0)).join("° and ")}° at the bottom` };
        },
      },
      {
        id: "forearms-vertical",
        label: "Forearms stay vertical",
        cue: "While your elbows progressively straighten, your forearms should be in a vertical position throughout the press as your wrists and handles remain stacked over your elbows.",
        evaluate: (context) => everyFrame(context, (frame) => Math.max(...SIDES.map((side) => forearmTilt(context.body, frame, side))), 15, "° of forearm lean"),
      },
      {
        id: "depth",
        label: "Elbows bend past 90°",
        cue: "Strive to lower the handles as far as you comfortably can while keeping your forearms vertical, which should result in your elbows bending by greater than 90 degrees.",
        evaluate: ({ angles, top }) => {
          const elbow = Math.min(...SIDES.map((side) => deg(angles[top][`elbow_${side}.flex`])));
          return { pass: elbow > 90, measured: `elbows bend to ${elbow.toFixed(0)}° at the bottom` };
        },
      },
      {
        id: "lockout",
        label: "Arms straight up",
        cue: "Press the handles upward by driving your elbows upward and inward in an arcing manner until you are directed straight up toward the ceiling.",
        evaluate: ({ angles, bottom }) => {
          const elbow = Math.max(...SIDES.map((side) => deg(angles[bottom][`elbow_${side}.flex`])));
          const raised = Math.min(...SIDES.map((side) => deg(angles[bottom][`shoulder_${side}.elev`])));
          return { pass: elbow <= 10 && raised >= 155, measured: `elbows ${elbow.toFixed(0)}° bent, arms raised ${raised.toFixed(0)}° at the top` };
        },
      },
      {
        id: "no-leg-drive",
        label: "Knees and hips straight, no arch",
        cue: "Throughout your set, continue keeping your knees and hips straightened as you avoid using your legs to help lift the weights or leaning your torso back via lower back arching.",
        evaluate: (context) =>
          everyFrame(
            context,
            (frame, a) => Math.max(...SIDES.map((side) => deg(a[`knee_${side}.flex`]) - 5), -deg(a["lumbar.flex"]) - 10, -torsoLean(context.body, frame) - 6, 0),
            0,
            "° past straight legs and an upright back",
          ),
      },
    ];
    const rack = {
      ...POSTURE_HINTS.standing,
      "knee.flex": 2,
      "clavicle.prot": -6,
      "shoulder.elev": 85,
      "shoulder.plane": 25,
      "shoulder.twist": -60,
      "elbow.flex": 110,
      "forearm.pron": 10,
      "wrist.flex": -5,
    };
    return {
      hints: { start: rack, end: { ...rack, "clavicle.elev": 10, "shoulder.elev": 168, "shoulder.plane": 30, "shoulder.twist": 0, "elbow.flex": 5 } },
      goals: [
        ...plantBothFeet(body, STANCE_X, -0.04, 0.15, 0, 140),
        mirrored(body, 60),
        ...SIDES.flatMap((side) => [
          angleWithin(body, `knee_${side}.flex`, 0, 4, 60),
          angleWithin(body, `wrist_${side}.flex`, -20, 10, 60),
          angleWithin(body, `wrist_${side}.dev`, -12, 12, 60),
          angleWithin(body, `forearm_${side}.pron`, -10, 40, 40),
          within(({ frame }) => forearmTilt(body, frame, side), 0, 10, 6),
          // "Upward and inward", but the handles stop short of the head.
          within(({ frame }) => handOutside(body, frame, side), -0.05, 0.3, 200),
        ]),
        within(({ frame }) => torsoLean(body, frame), -3, 4, 6),
        lockAngle(body, "lumbar.flex", -4, 40),
        lockAngle(body, "thoracic.flex", -2, 40),
        lockAngle(body, "neck.flex", 0, 8),
      ],
      effort: true,
      keyGoals: {
        start: SIDES.flatMap((side) => [
          angleWithin(body, `elbow_${side}.flex`, 100, 115, 120),
          within(({ frame }) => overheadFlare(body, frame, side), 62, 74, 3),
        ]),
        end: SIDES.map((side) => angleWithin(body, `elbow_${side}.flex`, 3, 8, 150)),
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => anchorPoint(body, frame, "grip_L").y,
      ground: "heel_L",
      props,
      propState: (frame) => SIDES.map((side, i) => carryProp(body, frame, props[i], [grasps[i]], { toward: pulleys[side] })),
      grasps,
      tethers: cables.map((cable) => cable.def),
      tetherState: (frame, extras, propStates) => cables.map((cable) => cable.state(frame, extras, propStates)),
      loads: SIDES.map((side) => ({
        anchor: `grip_${side}`,
        share: 1,
        grip: "press" as const,
        pulley: [pulleys[side][0], pulleys[side][1], pulleys[side][2]] as [number, number, number],
        rest: REST_CABLE,
      })),
      support: { kind: "standing" },
      tempo: LIFT_FIRST,
      phaseLabels: ["Press", "Top", "Lower", "Bottom"],
      required: soleContacts(),
      checks,
      cameraHint: { view: "Front", azimuthDeg: -25, elevationDeg: 10, zoom: 1.05 },
    };
  },
});
