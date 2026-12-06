import { anchorPoint, type Body, type Frame } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { holdGrasp } from "../grasp";
import { deg, type Vec3 } from "../math";
import { armMultiFlightMachine } from "../machines";
import { checkFeetPlanted, plantBothFeet, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, within } from "../solver";
import { checkOnAxle, handleReach, holdOnAxle, leverAngles, stackLoads, type LeverRig } from "./_arm-lever";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";
import { spanOf } from "./_standing-cable";

const LOAD_KG = 10;
/**
 * Side-on to the column, its axles along the lifter's X: turned a quarter, the right arm's axle meets the right
 * shoulder and the unused left arm hangs behind him. The column stands to his right.
 */
const PLACE = { yawDeg: 90, pos: [-0.025, 0, -0.28] as Vec3 };
const HEEL_Z = -0.18;
/** "You can keep your elbow fully straight or maintain a slight bend". */
const ELBOW = [4, 18] as const;

const rig: LeverRig = { still: armMultiFlightMachine(PLACE), pivot: { L: "arm_L", R: "arm_R" }, handle: { L: "handle_L", R: "handle_R" } };

/** How far the right upper arm is raised forward from hanging, in degrees: 90 is level with the floor. */
function armRaised(body: Body, frame: Frame): number {
  const shoulder = frame.pos[body.index.shoulder_R];
  const elbow = frame.pos[body.index.elbow_R];
  return deg(Math.atan2(elbow.z - shoulder.z, shoulder.y - elbow.y));
}

const cues = {
  pivot: "While facing sideways relative to the weight stack and away from the handle you will not use, align the side of your shoulder (that you will train during this set) with the machine’s pivot point.",
  grip: "With your arm closer to the handle, firmly grasp the handle with your palm facing backward (i.e., overhand grip).",
  elbow: "Based on your preference, you can keep your elbow fully straight or maintain a slight bend in your elbow throughout the exercise.",
  start: "In the starting position, you should be standing upright with your arm directed down toward the ground.",
  raise: "Sweep your arm forward and upward in an arcing manner to lift the handle near shoulder height.",
  still: "All the movement should occur from shoulder motion while you keep your legs and torso stationary throughout the exercise.",
  lower: "Reverse the motion by lowering your arm lower in toward the starting position in a controlled manner.",
  feet: "Select your desired load with the machine’s loading pin, and stand on the foot plate.",
};

export const spec = composeExercise({
  id: "lateral-raise-machine-front-raise",
  catalogId: "3895c6f170d88080b166f879970d462b",
  name: "Lateral Raise Machine Front Raise",
  defaultLoadKg: LOAD_KG,
  loadUnit: "perSide",
  laterality: "unilateral",
  machines: (body) => {
    const angles = leverAngles(body, rig);
    return armMultiFlightMachine({ ...PLACE, drive: (frame) => ({ swingDegR: angles(frame).R }) });
  },
  setup(body, ctx) {
    const machine = ctx.machine!;
    const deck = machine.surfaces!.deck;
    const grasp = machine.grasp("R", "handle_R");
    const checks: FormCheck[] = [
      checkOnAxle(body, rig, "shoulder", cues.pivot, 5, ["R"]),
      {
        id: "arm-down-start",
        label: "Starts with the arm pointing down",
        cue: cues.start,
        evaluate: ({ frames }) => {
          const raised = armRaised(body, frames[0]);
          return { pass: raised <= 15, measured: `upper arm ${raised.toFixed(0)}° forward of hanging at the start` };
        },
      },
      {
        id: "shoulder-height",
        label: "Handle lifted to shoulder height",
        cue: cues.raise,
        evaluate: ({ frames, sequence }) => {
          const top = armRaised(body, frames[sequence.phases[0].to]);
          return { pass: top >= 85 && top <= 125, measured: `upper arm ${top.toFixed(0)}° forward of hanging at the top` };
        },
      },
      {
        id: "elbow-straight",
        label: "Elbow straight or slightly bent",
        cue: cues.elbow,
        evaluate: (context) => everyFrame(context, (_, a) => deg(a["elbow_R.flex"]), ELBOW[1] + 5, "° of elbow bend"),
      },
      {
        id: "palm-back",
        label: "Overhand grip",
        cue: cues.grip,
        evaluate: (context) => everyFrame(context, (_, a) => 50 - deg(a["forearm_R.pron"]), 0, "° short of palm back (50 - forearm rotation)"),
      },
      {
        id: "body-still",
        label: "Legs and torso stay still",
        cue: cues.still,
        evaluate: (context) => {
          const { lo, hi } = spanOf(context, (frame) => anchorPoint(body, frame, "sternum").z);
          return { pass: (hi - lo) * 100 <= 3, measured: `chest moves ${((hi - lo) * 100).toFixed(1)} cm fore and aft` };
        },
      },
      checkFeetPlanted(cues.feet, undefined, deck.origin[1]),
      checkControlledLowering(cues.lower, "toEnd"),
    ];
    const hang = {
      ...POSTURE_HINTS.standing,
      "root.y": POSTURE_HINTS.standing["root.y"] + deck.origin[1],
      "root.z": HEEL_Z + 0.08,
      "hip.flex": 6,
      "knee.flex": 6,
      "shoulder_R.elev": 8,
      "shoulder_R.plane": 88,
      "shoulder_R.twist": 0,
      "elbow_R.flex": 10,
      "forearm_R.pron": 80,
      "shoulder_L.elev": 8,
      "shoulder_L.plane": 40,
      "elbow_L.flex": 12,
      "forearm_L.pron": 20,
    };
    return {
      hints: { start: hang, end: { ...hang, "clavicle_R.elev": 10, "shoulder_R.elev": 92 } },
      goals: [
        ...plantBothFeet(body, 0.13, HEEL_Z, 0.1, deck.origin[1], 140),
        ...holdOnAxle(body, rig, "shoulder", 0.025, 400, ["R"]),
        ...holdGrasp(body, grasp, ctx.live, { style: "overhand", weight: 400, align: 16 }),
        angleWithin(body, "elbow_R.flex", ELBOW[0], ELBOW[1], 60),
        angleWithin(body, "forearm_R.pron", 60, 88, 60),
        angleWithin(body, "wrist_R.flex", -10, 10, 40),
        // The collarbone rises a little as the arm nears level.
        ({ angles: a, push }) => push(30 * (a["clavicle_R.elev"] - a["shoulder_R.elev"] * 0.12)),
        // The free arm hangs relaxed at the side.
        lockAngle(body, "shoulder_L.elev", 8, 40),
        lockAngle(body, "shoulder_L.plane", 40, 20),
        lockAngle(body, "shoulder_L.twist", 10, 20),
        lockAngle(body, "elbow_L.flex", 12, 40),
        lockAngle(body, "forearm_L.pron", 20, 20),
        lockAngle(body, "wrist_L.flex", 5, 20),
        angleWithin(body, "knee_L.flex", 3, 12, 40),
        angleWithin(body, "knee_R.flex", 3, 12, 40),
        within(({ frame }) => frame.pos[body.index.hip_L].z - frame.pos[body.index.hip_R].z, -0.02, 0.02, 200),
        lockAngle(body, "lumbar.flex", 0, 30),
        lockAngle(body, "thoracic.flex", 0, 30),
        lockAngle(body, "lumbar.bend", 0, 40),
        lockAngle(body, "thoracic.bend", 0, 40),
        lockAngle(body, "lumbar.twist", 0, 40),
        lockAngle(body, "thoracic.twist", 0, 40),
        lockAngle(body, "neck.flex", 0, 8),
        lockAngle(body, "neck.twist", 0, 20),
      ],
      effort: true,
      steady: [(frame) => anchorPoint(body, frame, "sternum").z, (frame) => frame.pos[body.index.pelvis].y],
      keyGoals: {
        start: [within(({ frame }) => armRaised(body, frame), 4, 12, 3)],
        end: [within(({ frame }) => armRaised(body, frame), 88, 95, 3)],
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => anchorPoint(body, frame, "grip_R").y,
      ground: "heel_L",
      grasps: [grasp],
      // The stack lifts as the arm swings up off its rest; it falls back by lowering the arm.
      loads: stackLoads(rig, "arm-multi-flight", [grasp], handleReach(rig, "R"), -1, "hang"),
      support: { kind: "standing" },
      required: (["L", "R"] as const).flatMap((side) =>
        (["heel", "ballIn"] as const).map((p) => ({ label: `${side === "L" ? "Left" : "Right"} ${p}`, anchor: `${p}_${side}`, part: "arm-multi-flight.deck" })),
      ),
      checks,
      tempo: hypertrophyTempo("toEnd"),
      phaseLabels: ["Raise", "Top", "Lower", "Bottom"],
      cameraHint: { view: "Side", azimuthDeg: 70, elevationDeg: 12 },
    };
  },
});
