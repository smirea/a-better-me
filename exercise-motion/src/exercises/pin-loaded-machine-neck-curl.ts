import { Vector3 } from "three";
import { anchorPoint, SIDES, type Body, type Frame } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { holdGrasp } from "../grasp";
import { leverAngle } from "../lever-force";
import { deg, type Vec3 } from "../math";
import { neckMachinePin } from "../machines";
import { checkFeetPlanted, plantBothFeet, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, restOnPlane, within } from "../solver";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

const LOAD_KG = 15;
/** The start pin just above the stretched end of the rep, so the stack stays off its rest throughout. */
const START_DEG = 26;
/** The pad slid out to the forehead's distance from the neck joint (0.211 m) from its 0.20 m bind. */
const PAD_OFFSET = 0.011;

const still = neckMachinePin({ startDeg: START_DEG, padOffset: PAD_OFFSET });
const axle = still.pivots!.lever;
const padBind = still.surfaces!.head_pad.origin as Vec3;

const neckOffAxle = (body: Body, frame: Frame) => frame.pos[body.index.neck].distanceTo(new Vector3(...axle.origin));
const padDeg = (body: Body, frame: Frame) => {
  const f = anchorPoint(body, frame, "forehead");
  // The pad rises by turning negatively about +X.
  return -deg(leverAngle(axle.origin, axle.axis, padBind, [f.x, f.y, f.z]));
};

// The catalog has no instructions for this exercise: these cues are the standard ones for a 4-way neck machine curl.
const cues = {
  setup: "Sit facing the pad with the machine's pivot level with your neck and the pad on your forehead.",
  stretch: "Start with your head tilted back as far as is comfortable.",
  curl: "Push the pad forward and down by bringing your chin toward your chest, moving only your neck.",
  still: "Keep your trunk upright and still against the seat, holding the handles.",
  lower: "Let your head return slowly and under control.",
  feet: "Keep your feet flat on the floor.",
};

export const spec = composeExercise({
  id: "pin-loaded-machine-neck-curl",
  catalogId: "32d5c6f170d88043a59ed1eb330416c7",
  name: "Pin-Loaded Machine Neck Curl",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  machines: (body) => neckMachinePin({ startDeg: START_DEG, padOffset: PAD_OFFSET, drive: (frame) => ({ leverDeg: padDeg(body, frame) }) }),
  setup(body, ctx) {
    const machine = ctx.machine!;
    const seat = machine.surfaces!.seat;
    const grasps = SIDES.map((side) => machine.grasp(side, `handle_${side}`));
    const checks: FormCheck[] = [
      {
        id: "neck-on-axle",
        label: "Neck in line with the pivot",
        cue: cues.setup,
        evaluate: (context) => everyFrame(context, (frame) => neckOffAxle(body, frame) * 100, 3, " cm from the pivot"),
      },
      {
        id: "neck-stretch",
        label: "Head tilts back at the start",
        cue: cues.stretch,
        evaluate: ({ angles }) => {
          const ext = -deg(angles[0]["neck.flex"]);
          return { pass: ext >= 15, measured: `neck extended ${ext.toFixed(0)}° at the start` };
        },
      },
      {
        id: "neck-curl",
        label: "Chin comes toward the chest",
        cue: cues.curl,
        evaluate: ({ angles, sequence }) => {
          const flex = deg(angles[sequence.phases[0].to]["neck.flex"]);
          return { pass: flex >= 30, measured: `neck flexed ${flex.toFixed(0)}° at the end` };
        },
      },
      {
        id: "trunk-still",
        label: "Trunk stays still",
        cue: cues.still,
        evaluate: ({ frames }) => {
          const traps = frames.map((frame) => anchorPoint(body, frame, "traps"));
          const worst = Math.max(...traps.map((p) => p.distanceTo(traps[0]))) * 100;
          return { pass: worst <= 2, measured: `top of the trunk moves ${worst.toFixed(1)} cm through the rep` };
        },
      },
      checkFeetPlanted(cues.feet),
      checkControlledLowering(cues.lower, "toEnd"),
    ];
    const sitting = {
      ...POSTURE_HINTS.seated,
      "root.y": seat.origin[1] + 0.085,
      "root.z": seat.origin[2] - 0.02,
      "shoulder.elev": 18,
      "shoulder.plane": 20,
      "elbow.flex": 30,
      "forearm.pron": 5,
      "lumbar.flex": -2,
      "thoracic.flex": -2,
    };
    return {
      hints: { start: { ...sitting, "neck.flex": -25 }, end: { ...sitting, "neck.flex": 40 } },
      goals: [
        ...plantBothFeet(body, 0.16, seat.origin[2] + 0.38, 0.12, 0, 80),
        restOnPlane(body, "pelvisBottom", new Vector3(...seat.origin), new Vector3(...seat.normal), 300, 0.008),
        within(({ frame }) => neckOffAxle(body, frame), 0, 0.012, 600),
        ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { style: "neutral", weight: 200 })),
        mirrored(body, 40),
        lockAngle(body, "lumbar.flex", -2, 40),
        lockAngle(body, "thoracic.flex", -2, 40),
      ],
      effort: true,
      steady: [(frame) => frame.pos[body.index.thoracic].z, (frame) => frame.pos[body.index.thoracic].y],
      keyGoals: {
        start: [angleWithin(body, "neck.flex", -30, -20, 60)],
        end: [angleWithin(body, "neck.flex", 35, 45, 60)],
      },
      stiffness: { default: 0.3, root: 0.3 },
      tempo: hypertrophyTempo("toEnd"),
      phaseLabels: ["Curl", "Top", "Return", "Bottom"],
      progress: (frame) => -anchorPoint(body, frame, "forehead").y,
      ground: "pelvisBottom",
      grasps,
      // The stack pushes the pad back up toward the start pin, a negative turn about +X.
      loads: [{ anchor: "forehead", share: 1, grip: "press", lever: { pivot: axle.origin, axis: [-axle.axis[0], -axle.axis[1], -axle.axis[2]] } }],
      support: { kind: "seated", passive: ["hip", "knee", "ankle"] },
      required: [
        { label: "Seat", anchor: "pelvisBottom", part: "neck-machine-pin.seat_pad" },
        { label: "Forehead on the pad", anchor: "forehead", part: "neck-machine-pin.head_pad" },
      ],
      checks,
      cameraHint: { view: "Side", zoom: 1.4 },
    };
  },
});
