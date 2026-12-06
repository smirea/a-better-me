import { Vector3 } from "three";
import { anchorPoint, SIDES } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { holdGrasp } from "../grasp";
import { deg } from "../math";
import { armHighCurlMachine } from "../machines";
import { checkFeetPlanted, plantBothFeet } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, restOnPlane, within } from "../solver";
import { checkOnAxle, handleReach, holdOnAxle, leverAngles, stackLoads, type LeverRig } from "./_arm-lever";
import { checkShouldersSet, checkWristsNeutral, holdShouldersSet } from "./_arms";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

const LOAD_KG = 15;
/** The seat raised to put the shoulders level with the arm pads. */
const SEAT = 0.04;
const TOP = 128;

const rig: LeverRig = { still: armHighCurlMachine({ seatOffset: SEAT }), pivot: { L: "arm_L", R: "arm_R" }, handle: { L: "handle_L", R: "handle_R" } };

const cues = {
  pads: "While keeping the backside of your upper arms snugly in contact with the arm pads, fully bend your elbows to curl the handles back toward you.",
  pivot: "With your palms facing up, reach forward and firmly grasp the handles while resting the backside of your upper arms on the arm pads, and aligning your elbows with the pivot points on each side of the machine.",
  wrists: "Your wrists should be mostly straight throughout your set after grasping the handles.",
  straight: "In the starting position, your elbows should be straight.",
  still: "While your forearms move in an arc through elbow motion, the rest of your body should remain stationary throughout your set as you continue keeping your elbows aligned with the pivot points.",
  lower: "Reverse the motion by letting the handles move forward in a controlled manner as your elbows straighten toward the starting position.",
  seat: "After selecting your desired weight with the machine’s loading pin(s), sit down on the seat",
};

export const spec = composeExercise({
  id: "pin-loaded-machine-high-biceps-curl",
  catalogId: "2fe5c6f170d880e4ad1fdc223b4c3387",
  name: "Pin-Loaded Machine High Biceps Curl",
  defaultLoadKg: LOAD_KG,
  // One stack per arm.
  loadUnit: "perSide",
  machines: (body) => {
    const angles = leverAngles(body, rig);
    return armHighCurlMachine({
      seatOffset: SEAT,
      drive: (frame) => {
        const a = angles(frame);
        return { curlDegL: a.L, curlDegR: a.R };
      },
    });
  },
  setup(body, ctx) {
    const machine = ctx.machine!;
    const seat = machine.surfaces!.seat;
    const chest = machine.surfaces!.chest_pad;
    const pads = Object.fromEntries(SIDES.map((s) => [s, machine.surfaces![`arm_pad_${s}`]]));
    const grasps = SIDES.map((side) => machine.grasp(side, `handle_${side}`));
    const checks: FormCheck[] = [
      {
        id: "arms-on-pads",
        label: "Upper arms stay on the pads",
        cue: cues.pads,
        evaluate: (context) =>
          everyFrame(
            context,
            (frame) => Math.max(...SIDES.map((s) => anchorPoint(body, frame, `upperArmBack_${s}`).sub(new Vector3(...pads[s].origin)).dot(new Vector3(...pads[s].normal)) * 100)),
            2,
            " cm off the pad",
          ),
      },
      checkOnAxle(body, rig, "elbow", cues.pivot),
      {
        id: "palms-up",
        label: "Palms facing up",
        cue: cues.pivot,
        evaluate: (context) => everyFrame(context, (_, a) => Math.max(...SIDES.map((s) => deg(a[`forearm_${s}.pron`]) + 50)), 0, "° short of palms up (forearm rotation + 50)"),
      },
      checkWristsNeutral(cues.wrists, SIDES),
      ...SIDES.map(
        (side): FormCheck => ({
          id: `straight-${side}`,
          label: `${side === "L" ? "Left" : "Right"} elbow starts straight`,
          cue: cues.straight,
          evaluate: ({ angles }) => {
            const flex = deg(angles[0][`elbow_${side}.flex`]);
            return { pass: flex <= 15, measured: `${flex.toFixed(0)}° of elbow bend at the start` };
          },
        }),
      ),
      ...SIDES.map(
        (side): FormCheck => ({
          id: `full-curl-${side}`,
          label: `${side === "L" ? "Left" : "Right"} elbow fully bent`,
          cue: cues.pads,
          evaluate: ({ angles, sequence }) => {
            const flex = deg(angles[sequence.phases[0].to][`elbow_${side}.flex`]);
            return { pass: flex >= TOP - 8, measured: `${flex.toFixed(0)}° of elbow bend at the top` };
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
      checkFeetPlanted(cues.seat),
      checkControlledLowering(cues.lower, "toEnd"),
    ];
    const sitting = {
      "root.y": seat.origin[1] + 0.085,
      "root.z": seat.origin[2] - 0.05,
      "root.pitch": 2,
      "hip.flex": 88,
      "hip.abd": 10,
      "knee.flex": 80,
      "lumbar.flex": 0,
      "thoracic.flex": 2,
      "shoulder.elev": 86,
      "shoulder.plane": 45,
      "shoulder.twist": 0,
      "forearm.pron": -80,
    };
    return {
      hints: { start: { ...sitting, "elbow.flex": 8 }, end: { ...sitting, "elbow.flex": TOP } },
      goals: [
        ...plantBothFeet(body, 0.17, seat.origin[2] + 0.22, 0.12, 0, 80),
        restOnPlane(body, "pelvisBottom", new Vector3(...seat.origin), new Vector3(...seat.normal), 300, 0.008),
        ...SIDES.map((s) => restOnPlane(body, `upperArmBack_${s}`, new Vector3(...pads[s].origin), new Vector3(...pads[s].normal), 200, 0.008)),
        ...holdOnAxle(body, rig, "elbow"),
        ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { style: "underhand", weight: 400, align: 16 })),
        mirrored(body, 40),
        ...holdShouldersSet(body, SIDES),
        ...SIDES.map((s) => angleWithin(body, `wrist_${s}.flex`, -15, 15, 30)),
        // The chest against its pad, the trunk upright.
        within(({ frame }) => anchorPoint(body, frame, "sternum").z - chest.origin[2], -0.02, 0.005, 200),
        angleWithin(body, "lumbar.flex", -8, 6, 80),
        angleWithin(body, "thoracic.flex", -5, 8, 80),
        lockAngle(body, "neck.flex", 0, 6),
      ],
      effort: true,
      steady: [(frame) => frame.pos[body.index.thoracic].z, (frame) => frame.pos[body.index.thoracic].y],
      keyGoals: {
        start: SIDES.map((s) => angleWithin(body, `elbow_${s}.flex`, 4, 12, 60)),
        end: SIDES.map((s) => angleWithin(body, `elbow_${s}.flex`, TOP - 4, TOP + 4, 60)),
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => -anchorPoint(body, frame, "grip_L").distanceTo(frame.pos[body.index.shoulder_L]),
      ground: "pelvisBottom",
      grasps,
      // Each stack falls back by uncurling its own arm.
      loads: stackLoads(rig, "arm-high-curl", grasps, handleReach(rig, "L"), -1),
      support: {
        kind: "seated",
        passive: ["hip", "knee", "ankle"],
        contacts: SIDES.map((s) => ({ kind: "rest" as const, anchors: [`upperArmBack_${s}`], normal: pads[s].normal })),
      },
      required: [
        { label: "Seat", anchor: "pelvisBottom", part: "arm-high-curl.seat_pad" },
        ...SIDES.flatMap((side) => [
          { label: `${side === "L" ? "Left" : "Right"} upper arm on pad`, anchor: `upperArmBack_${side}`, part: `arm-high-curl.arm_pad_${side}` },
          ...(["heel", "ballIn"] as const).map((p) => ({ label: `${side === "L" ? "Left" : "Right"} ${p}`, anchor: `${p}_${side}`, surfaceY: 0 })),
        ]),
      ],
      checks,
      tempo: hypertrophyTempo("toEnd"),
      phaseLabels: ["Curl", "Top", "Lower", "Stretch"],
      cameraHint: { view: "Angle", azimuthDeg: -30, elevationDeg: 25 },
    };
  },
});
