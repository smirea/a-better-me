import { Vector3 } from "three";
import { anchorPoint, SIDES, type Body, type Frame } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { holdGrasp } from "../grasp";
import { deg } from "../math";
import { dipPullupStationMachine } from "../machines";
import { POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, restOnPlane, within } from "../solver";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

const machine = dipPullupStationMachine();
const back = machine.surfaces!.back;
const BACK_ORIGIN = new Vector3(...back.origin);
const BACK_NORMAL = new Vector3(...back.normal);
const pads = SIDES.map((side) => machine.surfaces![`arm_pad_${side}`]);
const PAD_TOP = pads[0].origin[1];

/** How far each thigh points off straight down, in degrees, the worse of the two. */
function thighOffVertical(body: Body, frame: Frame): number {
  return Math.max(
    ...SIDES.map((side) => {
      const d = new Vector3().subVectors(frame.pos[body.index[`knee_${side}`]], frame.pos[body.index[`hip_${side}`]]).normalize();
      return deg(Math.acos(Math.min(1, -d.y)));
    }),
  );
}

const torsoUp = new Vector3();
/** How far the torso pitches forward off vertical, in radians. */
function torsoPitch(body: Body, frame: Frame) {
  torsoUp.set(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  return Math.atan2(torsoUp.z, torsoUp.y);
}

const offBack = (body: Body, frame: Frame) => anchorPoint(body, frame, "upperBack").sub(BACK_ORIGIN).dot(BACK_NORMAL);
/** Half the arm pad's width: a forearm further out than this from the pad's centre line is off it to the side. */
const PAD_HALF_WIDTH = 0.05;
/** How far each forearm is off its pad, the worse of above it and out to the side of it, in metres. */
const offPads = (body: Body, frame: Frame) =>
  Math.max(
    ...SIDES.map((side, i) => {
      const p = anchorPoint(body, frame, `forearmMid_${side}`);
      return Math.max(p.y - PAD_TOP, Math.abs(p.x - pads[i].origin[0]) - PAD_HALF_WIDTH);
    }),
  );
/** Where along the pad (z) the elbow sits: a forearm's length behind the upright grips, just ahead of the shoulder. */
const ELBOW_Z: [number, number] = [pads[0].origin[2] - 0.07, pads[0].origin[2] + 0.05];

const checks: FormCheck[] = [
  {
    id: "back-on-pad",
    label: "Back on the backrest",
    cue: "Your back should be contacting the backrest while your torso is in an upright position.",
    evaluate: (context) => everyFrame(context, (frame) => offBack(context.body, frame) * 100, 2, " cm off the backrest"),
  },
  {
    id: "forearms-on-pads",
    label: "Forearms on the arm pads",
    cue: "Bend your elbows and place the bottom of your forearms onto the arm pads while firmly grasping the handles with your palms facing in toward each other.",
    evaluate: (context) => everyFrame(context, (frame) => Math.abs(offPads(context.body, frame)) * 100, 2.5, " cm of forearm off the pads"),
  },
  {
    id: "no-shrug",
    label: "Shoulders not shrugged",
    cue: "Keep your shoulder blades and shoulders near the natural position in which they are when normally standing upright, rather than letting your shoulder blades and shoulders shrug up from gravity pulling your torso down.",
    evaluate: (context) => everyFrame(context, (_f, a) => Math.max(deg(a["clavicle_L.elev"]), deg(a["clavicle_R.elev"])), 12, "° of shrug"),
  },
  {
    id: "legs-hang",
    label: "Legs hang straight down at the start",
    cue: "You should be able to draw a straight line vertically down from your torso through your legs.",
    evaluate: ({ body, frames, top }) => {
      const off = thighOffVertical(body, frames[top]);
      return { pass: off <= 12, measured: `thighs ${off.toFixed(0)}° off straight down at the start` };
    },
  },
  {
    id: "legs-up",
    label: "Legs lift with the knees nearly straight",
    cue: "Ideally keep your knees as close to straight as you can without your hamstring flexibility restricting your range of motion, which should result in your feet clearly being in front of your knees.",
    evaluate: ({ angles, bottom }) => {
      const hip = Math.min(deg(angles[bottom]["hip_L.flex"]), deg(angles[bottom]["hip_R.flex"]));
      const knee = Math.max(deg(angles[bottom]["knee_L.flex"]), deg(angles[bottom]["knee_R.flex"]));
      return { pass: hip >= 80 && knee <= 30, measured: `hips flex ${hip.toFixed(0)}°, knees bent ${knee.toFixed(0)}° at the top` };
    },
  },
  {
    id: "hips-curl",
    label: "Hips curl forward",
    cue: "Curling your hips forward will round your lower back and result in your buttocks facing forward at the end of the lifting phase.",
    evaluate: ({ angles, top, bottom }) => {
      const curl = deg(angles[bottom]["lumbar.flex"] - angles[top]["lumbar.flex"]);
      return { pass: curl >= 12, measured: `lower back rounds ${curl.toFixed(0)}° from the hang to the top` };
    },
  },
  {
    id: "feet-off-floor",
    label: "Feet stay off the ground",
    cue: "While bearing the force from your bodyweight through your elbows into the arm pads, pick your feet up off the foot plates and allow them to hang straight down toward the ground.",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) => -Math.min(...SIDES.flatMap((side) => ["heel", "toe"].map((p) => anchorPoint(context.body, frame, `${p}_${side}`).y))) * 100,
        -3,
        " cm (negative is clear of the floor)",
      ),
  },
];

export const spec = composeExercise({
  id: "captains-chair-straight-leg-raise",
  catalogId: "1a45c6f170d88024a964c29f6c9b4853",
  name: "Captain’s Chair Straight Leg Raise",
  defaultLoadKg: 0,
  loadUnit: "total",
  machines: machine,
  setup(body, ctx) {
    const grasps = SIDES.map((side) => machine.grasp(side, `captain_${side}`));
    const hang = {
      ...POSTURE_HINTS.hanging,
      "root.y": PAD_TOP - 0.17,
      "root.z": back.origin[2] + 0.09,
      "hip.flex": 2,
      "hip.abd": 2,
      "knee.flex": 4,
      "ankle.dorsi": -20,
      "lumbar.flex": 0,
      "thoracic.flex": 2,
      "neck.flex": 0,
      "clavicle.elev": 4,
      "shoulder.elev": 15,
      "shoulder.plane": 85,
      "elbow.flex": 90,
      "forearm.pron": 0,
    };
    return {
      hints: {
        start: hang,
        end: { ...hang, "root.z": back.origin[2] + 0.13, "root.pitch": -10, "hip.flex": 95, "knee.flex": 15, "lumbar.flex": 28 },
      },
      goals: [
        ...SIDES.flatMap((side, i) => [
          ...holdGrasp(body, grasps[i], ctx.live, { style: "neutral", weight: 200, align: 12, wrist: 1 }),
          restOnPlane(body, `forearmMid_${side}`, new Vector3(...pads[i].origin), new Vector3(...pads[i].normal), 200, 0.006),
          restOnPlane(body, `elbowTip_${side}`, new Vector3(...pads[i].origin), new Vector3(...pads[i].normal), 100, 0.006),
          within(({ frame }) => anchorPoint(body, frame, `forearmMid_${side}`).x - pads[i].origin[0], -0.03, 0.03, 300),
          within(({ frame }) => anchorPoint(body, frame, `elbowTip_${side}`).x - pads[i].origin[0], -0.04, 0.03, 300),
          within(({ frame }) => anchorPoint(body, frame, `elbowTip_${side}`).z, ELBOW_Z[0], ELBOW_Z[1], 300),
          angleWithin(body, `elbow_${side}.flex`, 75, 105, 60),
          angleWithin(body, `clavicle_${side}.elev`, -2, 8, 60),
          angleWithin(body, `hip_${side}.abd`, 2, 8, 40),
          angleWithin(body, `hip_${side}.rot`, -8, 10, 40),
        ]),
        restOnPlane(body, "upperBack", BACK_ORIGIN, BACK_NORMAL, 200, 0.006),
        // The legs rise in front of an upright torso; left free, the solver folds the torso over the arm pads instead.
        within(({ frame }) => torsoPitch(body, frame), -0.17, 0.17, 300),
        within(({ frame }) => frame.pos[body.index.pelvis].z - BACK_ORIGIN.z, 0.08, 0.3, 300),
        mirrored(body, 40),
        lockAngle(body, "thoracic.flex", 2, 15),
        lockAngle(body, "neck.flex", 0, 8),
      ],
      effort: true,
      steady: [(frame) => anchorPoint(body, frame, "upperBack").y, (frame) => frame.pos[body.index.shoulder_L].z],
      keyGoals: {
        start: [
          within(({ frame }) => thighOffVertical(body, frame), 0, 8, 3),
          angleWithin(body, "lumbar.flex", -5, 5, 40),
          ...SIDES.map((side) => angleWithin(body, `knee_${side}.flex`, 0, 8, 40)),
        ],
        end: [
          ...SIDES.map((side) => angleWithin(body, `hip_${side}.flex`, 85, 92, 40)),
          angleWithin(body, "lumbar.flex", 20, 35, 40),
          ...SIDES.map((side) => angleWithin(body, `knee_${side}.flex`, 10, 25, 40)),
        ],
      },
      tempo: hypertrophyTempo("toEnd"),
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => frame.pos[body.index.knee_L].y,
      ground: "forearmMid_L",
      grasps,
      loads: [],
      support: {
        kind: "planted",
        contacts: [
          { kind: "rest", anchors: ["elbowTip_L", "forearmMid_L"], normal: [0, 1, 0] },
          { kind: "rest", anchors: ["elbowTip_R", "forearmMid_R"], normal: [0, 1, 0] },
          { kind: "rest", anchors: ["upperBack"], normal: [back.normal[0], back.normal[1], back.normal[2]] },
        ],
      },
      required: [
        { label: "Left forearm on the pad", anchor: "forearmMid_L", part: "dip-pullup-station.arm_pad_L" },
        { label: "Right forearm on the pad", anchor: "forearmMid_R", part: "dip-pullup-station.arm_pad_R" },
        { label: "Back on the backrest", anchor: "upperBack", part: "dip-pullup-station.back_pad" },
      ],
      phaseLabels: ["Raise", "Top", "Lower", "Hang"],
      checks: [
        ...checks,
        checkControlledLowering(
          "Actively lower your legs throughout the descent rather than letting gravity rapidly pull you back down, which could result in your legs swinging back behind the starting position as momentum takes over.",
          "toEnd",
        ),
      ],
      cameraHint: { view: "Angle", azimuthDeg: -40, elevationDeg: 5 },
    };
  },
});
