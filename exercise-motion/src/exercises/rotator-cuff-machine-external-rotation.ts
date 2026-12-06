import { anchorPoint } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { holdGrasp } from "../grasp";
import { deg } from "../math";
import { armRotatorCuffMachine } from "../machines";
import { checkFeetPlanted, plantBothFeet, restBackOnPad, sitOnSeat } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, within } from "../solver";
import { checkOnAxle, handleReach, holdOnAxle, leverAngles, stackLoads, type LeverRig } from "./_arm-lever";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

const LOAD_KG = 7.5;
/** Arm turns (deg) about the vertical axle: in across the belly at the start, out at the end, 10° short of the limit. */
const ACROSS = 58;
const OUT = -45;
/** Where the pin rests the working arm, across the belly; the idle arm's pin holds it turned out. */
const REST = 60;
const IDLE = -60;
/** The elbow's joint centre off the lateral arm pad: the arm's half-thickness. */
const ARM_HALF = [0.035, 0.05] as const;

const rig: LeverRig = { still: armRotatorCuffMachine(), pivot: { L: "arm_L", R: "arm_R" }, handle: { L: "handle_L", R: "handle_R" } };

// No catalog instructions: the cues follow the standard cable and machine external rotation (Reinold et al., 2004).
const cues = {
  elbow: "Keep your elbow bent to 90 degrees and tucked against the pad by your side.",
  pivot: "Line your elbow up with the machine's pivot so the elbow stays put while the forearm turns.",
  side: "Keep your upper arm by your side, the pad between your arm and your ribs.",
  out: "Rotate your forearm outward, away from your belly, as far as you comfortably can without moving your elbow.",
  start: "Start with your forearm across the front of your belly.",
  still: "Keep your trunk still and facing forward; don't twist or lean toward the working side.",
  wrist: "Keep your wrist straight, in line with your forearm.",
  lower: "Return the handle across your belly slowly and under control.",
  seat: "Sit tall with your back against the backrest and your feet flat on the floor.",
};

export const spec = composeExercise({
  id: "rotator-cuff-machine-external-rotation",
  catalogId: "3515c6f170d88045b18fdbcf9d511d5d",
  name: "Rotator Cuff Machine External Rotation",
  defaultLoadKg: LOAD_KG,
  loadUnit: "perSide",
  laterality: "unilateral",
  machines: (body) => {
    const angles = leverAngles(body, rig);
    // The idle left arm is pinned turned out, clear of the working forearm across the belly.
    return armRotatorCuffMachine({ direction: "external", restDeg: REST, restDegL: IDLE, rotateDegL: IDLE, drive: (frame) => ({ rotateDegR: angles(frame).R }) });
  },
  setup(body, ctx) {
    const machine = ctx.machine!;
    const seat = machine.surfaces!.seat;
    const back = machine.surfaces!.back;
    const pad = machine.surfaces!.arm_pad_R;
    const grasp = machine.grasp("R", "handle_R");
    const padGap = (frame: Parameters<Parameters<typeof everyFrame>[1]>[0]) => (frame.pos[body.index.elbow_R].x - pad.origin[0]) * pad.normal[0];
    const checks: FormCheck[] = [
      checkOnAxle(body, rig, "elbow", cues.pivot, 4, ["R"]),
      {
        id: "elbow-90",
        label: "Elbow bent about 90°",
        cue: cues.elbow,
        evaluate: (context) => everyFrame(context, (_, a) => Math.abs(deg(a["elbow_R.flex"]) - 90), 15, "° from a right angle"),
      },
      {
        id: "arm-by-side",
        label: "Upper arm by the side, against the pad",
        cue: cues.side,
        evaluate: (context) => everyFrame(context, (frame) => Math.max(0, padGap(frame) - ARM_HALF[1]) * 100, 2, " cm off the pad"),
      },
      {
        id: "across-start",
        label: "Starts with the forearm across the belly",
        cue: cues.start,
        evaluate: ({ angles }) => {
          const twist = deg(angles[0]["shoulder_R.twist"]);
          return { pass: twist >= 50, measured: `shoulder turned ${twist.toFixed(0)}° in at the start` };
        },
      },
      {
        id: "turned-out",
        label: "Forearm turned out",
        cue: cues.out,
        evaluate: ({ angles, sequence }) => {
          const twist = deg(angles[sequence.phases[0].to]["shoulder_R.twist"]);
          return { pass: twist <= -40, measured: `shoulder turned ${(-twist).toFixed(0)}° out at the end` };
        },
      },
      {
        id: "wrist-straight",
        label: "Wrist straight",
        cue: cues.wrist,
        evaluate: (context) => everyFrame(context, (_, a) => Math.max(Math.abs(deg(a["wrist_R.flex"])), Math.abs(deg(a["wrist_R.dev"]))), 15, "° of wrist bend"),
      },
      {
        id: "trunk-still",
        label: "Trunk still and square",
        cue: cues.still,
        evaluate: ({ frames }) => {
          const neck = frames.map((frame) => anchorPoint(body, frame, "traps"));
          const worst = Math.max(...neck.map((p) => p.distanceTo(neck[0]))) * 100;
          return { pass: worst <= 3, measured: `top of the trunk moves ${worst.toFixed(1)} cm through the rep` };
        },
      },
      checkFeetPlanted(cues.seat),
      checkControlledLowering(cues.lower, "toEnd"),
    ];
    const sitting = {
      "root.y": seat.origin[1] + 0.085,
      "root.z": back.origin[2] + 0.12,
      "root.pitch": -4,
      "hip.flex": 84,
      "hip.abd": 10,
      "knee.flex": 82,
      "shoulder_R.elev": 12,
      "shoulder_R.plane": 60,
      "elbow_R.flex": 90,
      "forearm_R.pron": 0,
      // The free hand rests on the thigh.
      "shoulder_L.elev": 25,
      "shoulder_L.plane": 80,
      "shoulder_L.twist": 20,
      "elbow_L.flex": 60,
      "forearm_L.pron": 70,
    };
    return {
      hints: { start: { ...sitting, "shoulder_R.twist": ACROSS }, end: { ...sitting, "shoulder_R.twist": OUT } },
      goals: [
        ...plantBothFeet(body, 0.17, seat.origin[2] + 0.3, 0.12, 0, 80),
        ...sitOnSeat(body, seat.origin[1], back.origin[2] + 0.09, 0.008, 300),
        ...restBackOnPad(body, back, { sacrumAlong: null, occiputAlong: null, weight: 200 }),
        ...holdOnAxle(body, rig, "elbow", 0.015, 600, ["R"]),
        within(({ frame }) => padGap(frame), ARM_HALF[0], ARM_HALF[1], 300),
        ...holdGrasp(body, grasp, ctx.live, { weight: 400, align: 16 }),
        angleWithin(body, "elbow_R.flex", 82, 98, 80),
        angleWithin(body, "shoulder_R.elev", 6, 22, 60),
        angleWithin(body, "forearm_R.pron", -20, 20, 40),
        angleWithin(body, "wrist_R.flex", -12, 12, 40),
        angleWithin(body, "wrist_R.dev", -12, 12, 40),
        lockAngle(body, "shoulder_L.elev", 25, 30),
        lockAngle(body, "shoulder_L.plane", 80, 20),
        lockAngle(body, "shoulder_L.twist", 20, 20),
        lockAngle(body, "elbow_L.flex", 60, 30),
        lockAngle(body, "forearm_L.pron", 70, 20),
        lockAngle(body, "wrist_L.flex", 0, 20),
        lockAngle(body, "lumbar.flex", 0, 40),
        lockAngle(body, "thoracic.flex", 0, 40),
        lockAngle(body, "lumbar.twist", 0, 60),
        lockAngle(body, "thoracic.twist", 0, 60),
        lockAngle(body, "lumbar.bend", 0, 60),
        lockAngle(body, "thoracic.bend", 0, 60),
        lockAngle(body, "neck.flex", 0, 8),
      ],
      effort: true,
      steady: [(frame) => frame.pos[body.index.thoracic].x, (frame) => frame.pos[body.index.thoracic].z],
      keyGoals: {
        start: [angleWithin(body, "shoulder_R.twist", ACROSS - 4, ACROSS + 4, 60)],
        end: [angleWithin(body, "shoulder_R.twist", OUT - 4, OUT + 4, 60)],
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => -anchorPoint(body, frame, "grip_R").x,
      ground: "pelvisBottom",
      grasps: [grasp],
      // The stack rests the arm across the belly and lifts as it turns out; it falls back by turning in.
      loads: stackLoads(rig, "arm-rotator-cuff", [grasp], handleReach(rig, "R"), 1, "hang"),
      support: { kind: "seated", passive: ["hip", "knee", "ankle"], contacts: [{ kind: "rest", anchors: ["upperBack"], normal: back.normal }] },
      required: [
        { label: "Seat", anchor: "pelvisBottom", part: "arm-rotator-cuff.seat_pad" },
        { label: "Backrest", anchor: "upperBack", part: "arm-rotator-cuff.back_pad" },
        ...(["L", "R"] as const).flatMap((side) => (["heel", "ballIn"] as const).map((p) => ({ label: `${side === "L" ? "Left" : "Right"} ${p}`, anchor: `${p}_${side}`, surfaceY: 0 }))),
      ],
      checks,
      tempo: hypertrophyTempo("toEnd"),
      phaseLabels: ["Rotate out", "Out", "Return", "Across"],
      cameraHint: { view: "Angle", azimuthDeg: -50, elevationDeg: 35 },
    };
  },
});
