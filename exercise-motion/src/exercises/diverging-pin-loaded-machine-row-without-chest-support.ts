import { Vector3 } from "three";
import { anchorPoint, SIDES, type Body, type Frame } from "../body";
import { pointOnPad } from "../equipment";
import type { FormCheck } from "../exercise";
import { holdGrasp } from "../grasp";
import { leverLoad } from "../levers";
import { deg, rad } from "../math";
import { machineSpec, PIN_ROW_LIFT, pinRowDivergingMachine } from "../machines";
import { checkFlatBack, POSTURE_HINTS, sitOnSeat } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, keepApart, lockAngle, mirrored, plantFootFlat, within } from "../solver";
import { armsStraight, bladesApart, bladesTogether, controlledReturn, elbowBehind, elbowsReachTorso, PULL_PHASES, PULL_TEMPO } from "./_rows";

const LOAD_KG = 45;
const SEAT_Z = -0.5;
/** How far up each footplate the heels sit, in metres. */
const HEEL_ALONG = 0.04;
const still = pinRowDivergingMachine();
const pivots = { L: still.pivots!.lever_L, R: still.pivots!.lever_R };
const handle = machineSpec("pin-row-diverging").anchors.handles!.handle_L.pos;
/**
 * Both arms lift one stack at their mean turn, `PIN_ROW_LIFT` metres per radian, through handles that far from their
 * axles, so each hand carries half the stack.
 */
const SHARE = PIN_ROW_LIFT["pin-row-diverging"] / Math.hypot(handle[1] - pivots.L.origin[1], handle[2] - pivots.L.origin[2]) / 2;

const up = new Vector3();
/** How far the torso leans back of vertical, in degrees: negative leans forward. */
function torsoLean(body: Body, frame: Frame) {
  up.set(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(Math.atan2(-up.z, up.y));
}

const checks: FormCheck[] = [
  {
    id: "upright",
    label: "Torso upright and still",
    cue: "Movement should occur at your shoulders, shoulder blades, and elbows, but your knees, hips, and lower back should remain nearly stationary in a stable position throughout the set as you keep your torso upright.",
    evaluate: ({ body, frames }) => {
      const lean = frames.map((f) => torsoLean(body, f));
      const worst = Math.max(...lean.map(Math.abs));
      const change = Math.max(...lean) - Math.min(...lean);
      return { pass: worst <= 10 && change <= 4, measured: `torso within ${worst.toFixed(1)}° of upright, moving ${change.toFixed(1)}°` };
    },
  },
  checkFlatBack("Exaggerate this motion by intentionally allowing the weight to pull them further apart than your resting position at the end, without rounding your lower back.", 8),
  armsStraight("Finish with your arms fully outstretched in front of you."),
  bladesApart(
    "Your shoulder blades will naturally move apart, but you can exaggerate this motion by intentionally allowing the weight to pull them further apart than your resting position at the end, without rounding your lower back.",
  ),
  bladesTogether("Pull the handles back toward you by driving your elbows backward while pulling your shoulder blades together into a “proud chest” posture."),
  elbowsReachTorso("Pull through your full range of motion, which will typically result in your elbows finishing slightly behind your torso."),
  controlledReturn(
    "While you do not have to perform this step extremely slowly, you should avoid letting the weight abruptly yank your arms forward in an uncontrolled fashion.",
  ),
];

export const spec = composeExercise({
  id: "diverging-pin-loaded-machine-row-without-chest-support",
  catalogId: "3105c6f170d88055baf3fec9b346318c",
  name: "Diverging Pin-Loaded Machine Row (Without Chest Support)",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  machines: () => pinRowDivergingMachine({ drive: (_frame, extras) => ({ pullDeg: extras[0] }) }),
  setup(body, ctx) {
    const m = ctx.machine!;
    const seat = m.surfaces!.seat;
    const grasps = SIDES.map((side) => m.grasp(side, `handle_${side}`));
    const sit = {
      ...POSTURE_HINTS.seated,
      "root.y": seat.origin[1] + 0.09,
      "root.z": SEAT_Z,
      "root.pitch": 0,
      "hip.flex": 80,
      "hip.abd": 6,
      "knee.flex": 45,
      "ankle.dorsi": 0,
      "lumbar.flex": 0,
      "thoracic.flex": 0,
      "neck.flex": 0,
      "clavicle.prot": 15,
      "shoulder.elev": 75,
      "shoulder.plane": 90,
      "shoulder.twist": 0,
      "elbow.flex": 5,
      "forearm.pron": 20,
      "wrist.flex": 0,
      "wrist.dev": 0,
    };
    return {
      hints: {
        start: sit,
        end: { ...sit, "clavicle.prot": -18, "shoulder.elev": 40, "shoulder.plane": -60, "shoulder.twist": 10, "elbow.flex": 100, "forearm.pron": 10 },
      },
      extras: 1,
      extraStart: [2],
      goals: [
        ...SIDES.flatMap((side) =>
          plantFootFlat(body, side, m.surfaces![`foot_${side}`], pointOnPad(m.surfaces![`foot_${side}`], HEEL_ALONG, 0), 0, 80),
        ),
        ...sitOnSeat(body, seat.origin[1], SEAT_Z, 0.006, 400),
        within(({ frame }) => torsoLean(body, frame), -6, 6, 300),
        mirrored(body, 40),
        lockAngle(body, "lumbar.flex", -3, 30),
        lockAngle(body, "thoracic.flex", 0, 30),
        lockAngle(body, "neck.flex", 0, 8),
        keepApart(
          body,
          SIDES.flatMap((side): [string, string][] => [
            [`forearm_${side}`, "chest"],
            [`forearm_${side}`, "abdomen"],
          ]),
        ),
        keepApart(
          body,
          SIDES.map((side): [string, string] => [`upperarm_${side}`, "chest"]),
          130,
        ),
        // The catalog leaves the palms free to turn with the handles, so no grip style pins the thumbs.
        ...SIDES.flatMap((side, i) => holdGrasp(body, grasps[i], ctx.live, { weight: 400, align: 16, wrist: 1 })),
      ],
      effort: true,
      steady: [
        (frame) => rad(torsoLean(body, frame)),
        (frame) => 2 * frame.pos[body.index.pelvis].z,
        (frame) => 2 * frame.pos[body.index.knee_L].y,
        (frame) => 2 * frame.pos[body.index.knee_R].y,
      ],
      keyGoals: {
        start: [
          ...SIDES.map((side) => angleWithin(body, `elbow_${side}.flex`, 0, 8, 60)),
          ...SIDES.map((side) => angleWithin(body, `clavicle_${side}.prot`, 10, 25, 60)),
        ],
        end: [
          ...SIDES.map((side) => within(({ frame }) => elbowBehind(body, frame, side), 0.01, 0.08, 300)),
          ...SIDES.map((side) => angleWithin(body, `clavicle_${side}.prot`, -25, -10, 60)),
        ],
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => -anchorPoint(body, frame, "grip_L").z,
      ground: "pelvisBottom",
      grasps,
      // The arms pull by turning positively about their axles, so they fall back by turning negatively.
      loads: grasps.map((g) => leverLoad(g, SHARE, pivots[g.side], -1)),
      support: { kind: "seated", passive: ["hip", "knee", "ankle"] },
      required: [
        { label: "Seat", anchor: "pelvisBottom", part: "pin-row-diverging.seat_pad" },
        ...SIDES.flatMap((side) =>
          (["heel", "ballIn", "ballOut", "toe"] as const).map((part) => ({
            label: `${side === "L" ? "Left" : "Right"} ${part}`,
            anchor: `${part}_${side}`,
            part: `pin-row-diverging.footplate_${side}`,
          })),
        ),
      ],
      tempo: PULL_TEMPO,
      phaseLabels: PULL_PHASES,
      checks,
      cameraHint: { view: "Back", azimuthDeg: -130, elevationDeg: 18, zoom: 1.05 },
    };
  },
});
