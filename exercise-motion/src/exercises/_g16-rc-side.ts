import { Vector3 } from "three";
import { anchorPoint, clavicleRhythm, SIDES, type Body, type Frame } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck, RequiredContact } from "../exercise";
import { deg, rad } from "../math";
import { pointOnPad } from "../equipment";
import { composeExercise } from "../scene";
import { carryProp, graspProp } from "../grasp";
import { dumbbellProp, propHandles } from "../machines";
import { angleWithin, lockAngle, plantFootFlat, within, type Goal } from "../solver";
import { armHold, padGap, sideName } from "./_g16-ghd";
import { faceGap, romanChair } from "./_g16-roman-chair";

/**
 * The pad 9 cm up its rail: its top edge 5 cm above the hip joints, a centimetre under the crest of the hip bone,
 * "slightly below the top of your hip bones".
 */
const TRAVEL = 0.075;
/** "There is no need to descend with an extremely slow tempo, but you should not let the weight pull you down abruptly." */
const SIDE_BEND_TEMPO = { lower: 1.5, bottom: 0.3, raise: 1.5, top: 0.3 };
/**
 * Where each foot sits across the plate, measured from its pad side: the top (left) ankle against the roller and the
 * bottom (right) heel 8.5 cm nearer the pad so the thighs stay clear of each other while the right toes angle back
 * behind the centre beam.
 */
const FEET_ACROSS = { L: 0.158, R: 0.08 };
/**
 * Where along X each heel sits: the top (left) foot in front, inside the 50 cm plate, and the pad-side (right) heel
 * behind it in tandem with its toes angled toward the roller so they clear the centre main beam while the thighs
 * stay separated across the plate.
 */
const HEEL_X = { L: 0.015, R: -0.24 };
/** Each hip's setup angles, held: "Keep your legs and hips stationary". */
const HIP_FLEX = { L: 16, R: -16 };

export const SIDE_BEND_CUES = {
  pad: "Adjust the height of the Roman chair’s pad to a level that positions its top slightly below the top of your hip bones when you set up with your feet on the foot plate.",
  tandem: "Position the heel of one foot in front of your other foot’s toes as you rest the side of your hip and upper thigh against the thigh pad.",
  square: "While aiming to bend to your side without any other torso motions, you should avoid bending your lower back forward, arching it backward, or twisting it during this exercise.",
  range: "In a controlled manner, bend your torso sideways toward the ground through the full range of motion comfortable to you.",
  still: "Keep your legs and hips stationary throughout the exercise.",
  start: "In the starting position, your torso and neck should near a neutral position, like when you are normally standing upright and looking straight ahead.",
  knees: "Your feet should now be in a tandem stance as they are pointing forward to the side of the Roman chair with your lower legs against the lower leg pad and your knees straight.",
  arms: "Keep your arms in your preferred position throughout the set.",
  hang: "While holding the weight with your arm pointing toward the ground, bend your torso to the opposite side to lift up and away from the ground.",
  blade: "To avoid letting the weight reach the ground and restrict your range of motion, you can keep your shoulder blade pulled back toward your top side’s shoulder blade, rather than letting the weight pull it outward.",
};

const axis = new Vector3();
/** A component of the pelvis's up axis: with the hips held, what keeps the whole lifter still on the pad. */
const pelvisAxis = (body: Body, frame: Frame, k: 0 | 1) => {
  axis.set(0, 1, 0).applyQuaternion(frame.rot[body.index.pelvis]);
  return k === 0 ? axis.x : axis.z;
};

/** The spine's side bend toward the floor (the right), lumbar and thoracic together, in degrees. */
const sideBend = (a: Record<string, number>) => -deg(a["lumbar.bend"] + a["thoracic.bend"]);

const dumbbell = dumbbellProp("db");
const dumbbellGrasp = graspProp("R", "db", propHandles("prop-dumbbell").grip);
const HEAD_RADIUS = 0.081;

/** The lower hand's dumbbell: hanging under its shoulder, the arm "pointing toward the ground", the blade drawn back. */
function hangingDumbbell(body: Body) {
  const offPlumb = (frame: Frame) => {
    const grip = anchorPoint(body, frame, "grip_R");
    const shoulder = frame.pos[body.index.shoulder_R];
    return Math.hypot(grip.x - shoulder.x, grip.z - shoulder.z);
  };
  return {
    goals: [
      // Top arm held straight along the top side/hip so it stays motionless and clear of the torso and head.
      lockAngle(body, "shoulder_L.elev", 14, 80),
      lockAngle(body, "shoulder_L.plane", 0, 60),
      lockAngle(body, "shoulder_L.twist", 0, 60),
      lockAngle(body, "elbow_L.flex", 6, 80),
      lockAngle(body, "forearm_L.pron", 0, 40),
      lockAngle(body, "wrist_L.flex", 0, 40),
      lockAngle(body, "wrist_L.dev", 0, 40),
      lockAngle(body, "clavicle_L.prot", 0, 60),
      lockAngle(body, "clavicle_L.elev", 0, 60),
      angleWithin(body, "elbow_R.flex", 2, 8, 60),
      lockAngle(body, "forearm_R.pron", 0, 60),
      lockAngle(body, "shoulder_R.twist", 0, 60),
      lockAngle(body, "wrist_R.flex", 0, 40),
      lockAngle(body, "wrist_R.dev", 0, 40),
      angleWithin(body, "clavicle_R.prot", -16, -10, 120),
      ({ angles, push }) => push(80 * (angles["clavicle_R.elev"] - rad(clavicleRhythm(deg(angles["shoulder_R.elev"]))))),
      within(({ frame }) => offPlumb(frame), 0, 0.03, 220),
    ] as Goal[],
    braces: [],
    hints: { "shoulder_L.elev": 14, "shoulder_L.plane": 0, "elbow_L.flex": 6, "shoulder_R.elev": 45, "shoulder_R.plane": 18, "elbow_R.flex": 4, "clavicle_R.prot": -12 },
    endHints: { "shoulder_R.elev": 80, "shoulder_R.plane": 18 },
    checks: [
      {
        id: "arm-hangs",
        label: "Lower arm hangs toward the ground",
        cue: SIDE_BEND_CUES.hang,
        evaluate: (context) => everyFrame(context, (frame, a) => Math.max(deg(a["elbow_R.flex"]) / 2, offPlumb(frame) * 100), 6, " (cm off plumb, or half the elbow bend in °)"),
      },
      {
        id: "blade-back",
        label: "Lower shoulder blade drawn back",
        cue: SIDE_BEND_CUES.blade,
        evaluate: (context) => everyFrame(context, (_f, a) => deg(a["clavicle_R.prot"]), -8, "° of protraction (negative is drawn back)"),
      },
      {
        id: "weight-clear",
        label: "Dumbbell clear of the floor",
        cue: SIDE_BEND_CUES.blade,
        evaluate: ({ frames, bottom }) => {
          const clear = (anchorPoint(body, frames[bottom], "grip_R").y - HEAD_RADIUS) * 100;
          return { pass: clear >= 2, measured: `dumbbell ${clear.toFixed(0)} cm above the floor at the bottom` };
        },
      },
      {
        id: "arms-held",
        label: "Top arm held in place",
        cue: SIDE_BEND_CUES.arms,
        evaluate: ({ angles }) => {
          const moved = Math.max(...["shoulder_L.elev", "shoulder_L.plane", "elbow_L.flex"].map((k) => Math.max(...angles.map((q) => deg(q[k]))) - Math.min(...angles.map((q) => deg(q[k])))));
          return { pass: moved <= 10, measured: `top arm's joints move at most ${moved.toFixed(1)}°` };
        },
      },
    ] as FormCheck[],
    plan: {
      props: [dumbbell],
      propState: (frame: Frame) => [carryProp(body, frame, dumbbell, [dumbbellGrasp])],
      grasps: [dumbbellGrasp],
      loads: [{ anchor: "grip_R", share: 1, grip: "hang" as const }],
      waivers: [
        {
          rule: "asymmetric-path" as const,
          reason: `The dumbbell hangs in the lower hand while the top arm stays at the side: "${SIDE_BEND_CUES.hang}"`,
        },
      ],
    },
  };
}

export interface RcSideBendOptions {
  id: string;
  catalogId: string;
  name: string;
  /** A dumbbell of this many kilograms in the lower hand; empty-handed with the arms crossed when omitted. */
  kg?: number;
}

/**
 * The Roman chair side bend: sideways on the 45° bench, the right hip and upper thigh on the pad, the feet in tandem on
 * the plate with the lower legs against the roller, the spine bending to the right toward the floor and back.
 */
export function rcSideBend(o: RcSideBendOptions) {
  const chair = romanChair(TRAVEL);
  const feet = chair.machine.surfaces!.feet;
  return composeExercise({
    id: o.id,
    catalogId: o.catalogId,
    name: o.name,
    defaultLoadKg: o.kg ?? 0,
    loadUnit: "total",
    machines: chair.machine,
    setup(body) {
      const crossed = armHold(body, "crossed");
      const weighted = o.kg ? hangingDumbbell(body) : null;
      const arms = weighted
        ? { goals: weighted.goals, braces: weighted.braces, hints: weighted.hints, plan: weighted.plan, checks: weighted.checks }
        : { goals: crossed.goals, braces: crossed.braces, hints: crossed.hints, plan: { ...crossed.plan, grips: crossed.grips }, checks: [crossed.held(SIDE_BEND_CUES.arms)] };
      const checks: FormCheck[] = [
        {
          id: "pad-under-crest",
          label: "Pad's top just under the hip bone, the hip on it",
          cue: SIDE_BEND_CUES.pad,
          evaluate: (context) => {
            const below = anchorPoint(body, context.frames[context.top], "iliac_R").sub(chair.padTop).dot(chair.face.up) * 100;
            const touch = everyFrame(context, (frame: Frame) => Math.abs(faceGap(body, frame, "pelvis", chair.face)) * 100, 1.5, " cm between hip and pad");
            return { pass: below >= 0 && below <= 5 && touch.pass, measured: `hip bone ${below.toFixed(1)} cm above the pad's top; ${touch.measured}` };
          },
        },
        {
          id: "tandem",
          label: "Feet in tandem",
          cue: SIDE_BEND_CUES.tandem,
          evaluate: ({ frames, top }) => {
            const heel = anchorPoint(body, frames[top], "heelBack_L");
            const toe = anchorPoint(body, frames[top], "toe_R");
            const gap = Math.abs(heel.x - toe.x) * 100;
            return { pass: gap <= 6, measured: `front heel ${gap.toFixed(1)} cm from the rear toes` };
          },
        },
        {
          id: "square",
          label: "Spine bends sideways only",
          cue: SIDE_BEND_CUES.square,
          evaluate: (context) =>
            everyFrame(
              context,
              (_f, a) =>
                Math.max(deg(Math.abs(a["lumbar.twist"] + a["thoracic.twist"])), Math.abs(deg(a["lumbar.flex"]))),
              8,
              "° of twist or forward bend",
            ),
        },
        {
          id: "range",
          label: "Bends well toward the floor",
          cue: SIDE_BEND_CUES.range,
          evaluate: ({ angles, bottom }) => {
            const bend = sideBend(angles[bottom]);
            return { pass: bend >= 25, measured: `spine bent ${bend.toFixed(0)}° to the side at the bottom` };
          },
        },
        {
          id: "start-neutral",
          label: "Spine neutral at the start",
          cue: SIDE_BEND_CUES.start,
          evaluate: ({ angles, top }) => {
            const a = angles[top];
            const worst = Math.max(...["lumbar.flex", "lumbar.bend", "thoracic.bend", "lumbar.twist", "thoracic.twist"].map((k) => Math.abs(deg(a[k]))));
            return { pass: worst <= 6, measured: `spine within ${worst.toFixed(1)}° of neutral at the start` };
          },
        },
        {
          id: "hips-still",
          label: "Legs and hips still",
          cue: SIDE_BEND_CUES.still,
          evaluate: ({ angles }) => {
            const keys = SIDES.flatMap((s) => [`hip_${s}.flex`, `hip_${s}.abd`, `hip_${s}.rot`]);
            const moved = Math.max(...keys.map((k) => Math.max(...angles.map((a) => deg(a[k]))) - Math.min(...angles.map((a) => deg(a[k])))));
            return { pass: moved <= 6, measured: `hips move ${moved.toFixed(1)}° over the rep` };
          },
        },
        {
          id: "knees-straight",
          label: "Knees straight",
          cue: SIDE_BEND_CUES.knees,
          evaluate: (context) => everyFrame(context, (_f, q) => Math.max(deg(q["knee_L.flex"]), deg(q["knee_R.flex"])), 8, "° of knee bend"),
        },
        ...arms.checks,
      ];
      const plantGoals: Goal[] = SIDES.flatMap((side) =>
        plantFootFlat(body, side, feet, pointOnPad(feet, FEET_ACROSS[side], 0, HEEL_X[side]), side === "L" ? -Math.PI / 2 : Math.PI / 2 - 0.28, 500),
      );
      const across = new Vector3(...feet.up);
      const normal = new Vector3(...feet.normal);
      const hip = new Vector3(...feet.origin).addScaledVector(normal, 0.947).addScaledVector(across, 0.17).add(new Vector3(-0.05, 0, 0));
      const side = {
        "root.x": hip.x,
        "root.y": hip.y,
        "root.z": hip.z,
        "root.yaw": 90,
        "root.roll": 45,
        "hip_L.flex": HIP_FLEX.L,
        "hip_R.flex": HIP_FLEX.R,
        "hip.abd": 0,
        "knee.flex": 3,
        "ankle.dorsi": 0,
        "lumbar.flex": 0,
        "thoracic.flex": 0,
        "neck.flex": 0,
        ...arms.hints,
      };
      const required: RequiredContact[] = [
        ...SIDES.flatMap((s): RequiredContact[] =>
          (["heel", "ballIn"] as const).map((part) => ({ label: `${sideName(s)} ${part} on the plate`, anchor: `${part}_${s}`, part: "back-extension-bench.footplate" })),
        ),
        { label: "Right hip on the pad", anchor: "hipOuter_R", part: "back-extension-bench.hip_pad" },
        { label: "Left ankle against the roller", anchor: "ankleOuter_L", part: "back-extension-bench.ankle_roller" },
      ];
      return {
        hints: { start: side, end: { ...side, "lumbar.bend": -20, "thoracic.bend": -17, "neck.bend": -6, ...weighted?.endHints } },
        goals: [
          ...plantGoals,
          // The right hip and upper thigh on the pad; the left ankle's outer side against the roller.
          ({ frame, push }) => push(300 * (faceGap(body, frame, "pelvis", chair.face) + 0.008)),
          ({ frame, push }) => push(200 * Math.min(0.02, faceGap(body, frame, "thigh_R", chair.face) + 0.006)),
          ({ frame, push }) => push(150 * (padGap(body, frame, "shank_L", chair.roller) + 0.004)),
          ...SIDES.flatMap((s) => [
            lockAngle(body, `knee_${s}.flex`, 3, 60),
            angleWithin(body, `hip_${s}.flex`, HIP_FLEX[s] - 4, HIP_FLEX[s] + 4, 200),
            angleWithin(body, `hip_${s}.abd`, s === "L" ? 3 : -8, s === "L" ? 15 : 6, 100),
            angleWithin(body, `hip_${s}.rot`, -6, 6, 60),
          ]),
          lockAngle(body, "neck.twist", 0, 60),
          lockAngle(body, "lumbar.flex", 0, 120),
          lockAngle(body, "thoracic.flex", 2, 120),
          lockAngle(body, "lumbar.twist", 0, 120),
          lockAngle(body, "thoracic.twist", 0, 120),
          lockAngle(body, "neck.flex", 0, 30),
          ({ angles, push }) => push(60 * (angles["thoracic.bend"] - 0.85 * angles["lumbar.bend"])),
          ({ angles, push }) => push(60 * (angles["neck.bend"] - 0.3 * angles["lumbar.bend"])),
          ...arms.goals,
        ],
        effort: true,
        steady: [
          (frame: Frame) => frame.pos[body.index.pelvis].x,
          (frame: Frame) => frame.pos[body.index.pelvis].y,
          (frame: Frame) => frame.pos[body.index.pelvis].z,
          (frame: Frame) => pelvisAxis(body, frame, 0),
          (frame: Frame) => pelvisAxis(body, frame, 1),
        ],
        keyGoals: {
          start: [angleWithin(body, "lumbar.bend", -2, 2, 200), angleWithin(body, "thoracic.bend", -2, 2, 200), angleWithin(body, "neck.bend", -3, 3, 60)],
          end: [angleWithin(body, "lumbar.bend", -19, -15, 200), angleWithin(body, "thoracic.bend", -18, -14, 200), angleWithin(body, "neck.bend", -9, 0, 60)],
        },
        stiffness: { default: 0.3, root: 0.3 },
        progress: (frame) => -anchorPoint(body, frame, "headTop").y,
        ground: "heel_L",
        loads: [],
        ...arms.plan,
        waivers: [
          ...(arms.plan.waivers ?? []),
          {
            rule: "drift" as const,
            reason: `Lateral flexion of the spine moves the head sideways toward the floor (trunkWorked checks lumbar.flex/root.pitch only): "${SIDE_BEND_CUES.range}"`,
          },
        ],
        support: {
          kind: "planted",
          passive: ["knee", "ankle", "hip"],
          stance: "staggered",
          contacts: [
            chair.padContact(["hipOuter_R", "thighOuterMid_R"]),
            { kind: "rest", anchors: ["ankleOuter_L"], normal: chair.machine.surfaces!.ankle_roller_L.normal as [number, number, number] },
            chair.soleContact(SIDES),
          ],
          braces: arms.braces,
        },
        required,
        checks,
        tempo: SIDE_BEND_TEMPO,
        phaseLabels: ["Bend down", "Bottom", "Lift", "Top"],
        cameraHint: { view: "Front", azimuthDeg: 0, elevationDeg: 8 },
      };
    },
  });
}
