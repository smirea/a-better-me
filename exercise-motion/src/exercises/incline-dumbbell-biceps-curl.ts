import { SIDES, type Frame } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { carryProp, graspProp } from "../grasp";
import { deg } from "../math";
import { adjustableBenchMachine, dumbbellProp, propHandles } from "../machines";
import { POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored } from "../solver";
import { benchContacts, lieOnBench, stayOnBenchCheck, type BenchSeat } from "./_bench";
import {
  bothWithin,
  clearOfMidline,
  dumbbellsOffTrunk,
  elbowBend,
  elbowHingeYaw,
  handAcross,
  feetFlatCheck,
  handleOffAcross,
  spanOver,
  upperArmForward,
  upperArmOut,
  worstOver,
} from "./_dumbbells";
import { checkControlledLowering, checkShouldersSet, holdShouldersSet, LIFT_FIRST } from "./_arms";

const LOAD_KG = 8;
const BACK_ANGLE = 45;
const PRONATION = [-85, -60] as const;
const HANDLE = [0, 30] as const;
const FULL_FLEX = 125;
/** How far forward of hanging plumb the upper arm may drift before it counts as swinging, in degrees. */
const ARM_FORWARD = 15;
const ARM_OUT = 20;

/**
 * The seat left flat. At the bench's default 12° tilt its front edge stands higher than a seated knee with the feet
 * flat on the floor, so the thighs would have to pass through it.
 */
const bench = adjustableBenchMachine({ backAngleDeg: BACK_ANGLE, seatTiltDeg: 0 });

const cues = {
  setup:
    "Pick up a pair of dumbbells and sit down on the incline bench with your feet flat on the floor while holding the dumbbells at your sides with extended elbows.",
  contact: "Keep your upper back and the back of your head in contact with the bench throughout the set.",
  grip: "Direct your palms so that they are facing forward. Maintain this underhand grip on the dumbbells throughout the set.",
  upperArms:
    "Curl both dumbbells upward by bending at your elbows while keeping your upper arms fixed at your sides (rather than allowing your upper arms to swing forward).",
  full: "After your elbows have fully flexed, reverse the motion by lowering the dumbbells in a controlled manner",
  extended: "lowering the dumbbells in a controlled manner until your elbows have returned to an extended position.",
  sides: "During the lowering phase, continue to keep your upper arms positioned by your sides.",
};

export const spec = composeExercise({
  id: "incline-dumbbell-biceps-curl",
  catalogId: "1a15c6f170d880b49e09fcbcd061fbdb",
  name: "Incline Dumbbell Biceps Curl",
  defaultLoadKg: LOAD_KG,
  loadUnit: "perSide",
  machines: bench,
  setup(body, ctx) {
    const machine = ctx.machine!;
    const seat: BenchSeat = {
      seat: machine.surfaces!.seat,
      back: machine.surfaces!.back,
      seatAlong: 0.13,
      stanceX: 0.2,
      heelZ: 0.53,
      head: true,
    };
    const handle = propHandles("prop-dumbbell").grip;
    const props = [dumbbellProp("dbL"), dumbbellProp("dbR")];
    const grasps = [graspProp("L", "dbL", handle), graspProp("R", "dbR", handle)];
    const pron = (PRONATION[0] + PRONATION[1]) / 2;
    const hang = {
      ...POSTURE_HINTS.incline45,
      "root.y": seat.seat.origin[1] + 0.1,
      "root.z": seat.seat.origin[2] + seat.seatAlong,
      "root.pitch": -BACK_ANGLE,
      "hip.flex": 50,
      "knee.flex": 85,
      "lumbar.flex": 0,
      "thoracic.flex": 0,
      "neck.flex": 5,
      "shoulder.elev": 48,
      "shoulder.plane": -75,
      "elbow.flex": 6,
      "forearm.pron": pron,
    };
    const checks: FormCheck[] = [
      checkControlledLowering("After your elbows have fully flexed, reverse the motion by lowering the dumbbells in a controlled manner until your elbows have returned to an extended position."),
      stayOnBenchCheck(cues.contact, seat),
      feetFlatCheck(cues.setup),
      {
        id: "grip",
        label: "Underhand grip throughout",
        cue: cues.grip,
        evaluate: (context) =>
          everyFrame(
            context,
            (frame, a) => {
              let worst = 0;
              for (const side of SIDES) {
                const p = deg(a[`forearm_${side}.pron`]);
                const turn = handleOffAcross(context.body, frame, side);
                worst = Math.max(worst, PRONATION[0] - p, p - PRONATION[1], HANDLE[0] - turn, turn - HANDLE[1]);
              }
              return Math.max(0, worst);
            },
            0,
            "° outside the grip (forearm rotation or handle direction)",
          ),
      },
      {
        id: "upper-arms-fixed",
        label: "Upper arms stay fixed",
        cue: cues.upperArms,
        evaluate: (context) => {
          const forward = worstOver(context, (frame, side) => upperArmForward(context.body, frame, side), "max");
          const swing = spanOver(context, (frame, side) => upperArmForward(context.body, frame, side));
          return {
            pass: forward <= ARM_FORWARD && swing <= ARM_FORWARD,
            measured: `upper arms reach ${forward.toFixed(0)}° forward of hanging plumb and swing through ${swing.toFixed(0)}°`,
          };
        },
      },
      {
        id: "full-flexion",
        label: "Elbows fully flex",
        cue: cues.full,
        evaluate: ({ angles, bottom }) => {
          const flex = Math.min(deg(angles[bottom]["elbow_L.flex"]), deg(angles[bottom]["elbow_R.flex"]));
          return { pass: flex >= FULL_FLEX, measured: `elbows bend to ${flex.toFixed(0)}° at the top (at least ${FULL_FLEX}°)` };
        },
      },
      {
        id: "elbows-extended",
        label: "Elbows return to straight",
        cue: cues.extended,
        evaluate: ({ angles, top }) => {
          const flex = Math.max(deg(angles[top]["elbow_L.flex"]), deg(angles[top]["elbow_R.flex"]));
          return { pass: flex <= 12, measured: `elbows ${flex.toFixed(0)}° bent at the bottom` };
        },
      },
      {
        id: "arms-at-sides",
        label: "Upper arms stay by the sides",
        cue: cues.sides,
        evaluate: (context) =>
          everyFrame(
            context,
            (frame) => Math.max(...SIDES.map((side) => upperArmOut(context.body, frame, side))),
            ARM_OUT,
            "° out from the sides",
          ),
      },
      checkShouldersSet(SIDES),
    ];
    return {
      hints: {
        start: hang,
        end: { ...hang, "shoulder.elev": 40, "elbow.flex": FULL_FLEX + 5 },
      },
      goals: [
        ...lieOnBench(body, seat),
        mirrored(body, 80),
        ...SIDES.flatMap((side) => [
          angleWithin(body, `forearm_${side}.pron`, PRONATION[0] + 2, PRONATION[1] - 2, 80),
          lockAngle(body, `forearm_${side}.pron`, pron, 20),
          angleWithin(body, `wrist_${side}.flex`, -8, 8, 60),
          lockAngle(body, `wrist_${side}.flex`, 0, 10),
          angleWithin(body, `wrist_${side}.dev`, -12, 5, 60),
          angleWithin(body, `ankle_${side}.inv`, -3, 3, 60),
        ]),
        ...holdShouldersSet(body, SIDES),
        bothWithin((frame, side) => handleOffAcross(body, frame, side), HANDLE[0] + 3, HANDLE[1] - 3, 3),
        // The arms hang plumb beside the bench, which is what puts the long head of the biceps on stretch.
        bothWithin((frame, side) => upperArmForward(body, frame, side), -4, 6, 3),
        // Out a little from the sides, as in the catalog's frames, so the dumbbells' inner heads pass clear of the hips.
        bothWithin((frame, side) => upperArmOut(body, frame, side), 14, ARM_OUT - 2, 3),
        // The dumbbells' inner heads hang either side of the bench's spine and backrest strut.
        clearOfMidline(body, 0.05, 0.5, 150),
        dumbbellsOffTrunk(body, 800),
        // A supinated forearm angles out from the elbow (the carrying angle), which carries the dumbbells' inner
        // heads past the hips and belly as the arms curl up beside the trunk.
        bothWithin((frame, side) => handAcross(body, frame, side), -8, -3, 7),
        lockAngle(body, "lumbar.flex", -2, 20),
        lockAngle(body, "thoracic.flex", 0, 20),
      ],
      effort: true,
      steady: SIDES.map((side) => (frame: Frame) => elbowHingeYaw(body, frame, side)),
      keyGoals: {
        start: SIDES.map((side) => angleWithin(body, `elbow_${side}.flex`, 3, 9, 60)),
        end: SIDES.map((side) => angleWithin(body, `elbow_${side}.flex`, FULL_FLEX + 2, 145, 300)),
      },
      stiffness: { default: 0.3, root: 0.3 },
      // The hand barely rises as a plumb arm starts to bend, so the bend itself measures the rep.
      progress: (frame) => elbowBend(body, frame, "L"),
      ground: "pelvisBottom",
      props,
      propState: (frame) => props.map((prop) => carryProp(body, frame, prop, grasps)),
      grasps,
      loads: SIDES.map((side) => ({ anchor: `grip_${side}`, share: 1, grip: "hang" as const })),
      support: { kind: "seated", passive: ["hip", "knee", "ankle", "lumbar", "thoracic", "neck"] },
      tempo: LIFT_FIRST,
      phaseLabels: ["Curl", "Top", "Lower", "Bottom"],
      required: benchContacts(seat),
      checks,
      cameraHint: { view: "Side", azimuthDeg: -70, elevationDeg: 15, zoom: 1.1 },
    };
  },
});
