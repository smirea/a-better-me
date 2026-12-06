import { Vector3 } from "three";
import { anchorPoint, SIDES, sideSign, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import { footContact, palmContact, type FormCheck } from "../exercise";
import { deg } from "../math";
import { checkNeutralNeck, plantBothToes, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, braceHandOnSurface, keepAbove, mirrored, within } from "../solver";
import { bothWithinAt, girdleRhythm, hipOffLine, straightLineCheck } from "./_g01-p3";

/** "mildly outside shoulder width", the push-up's hands (`push-up.ts`). */
const HAND_X = 0.31;
const HAND_Z = 0.25;
const FOOT_X = 0.1;
const FOOT_Z = -1.12;

/** Upper arm to torso seen from above: 0° tucked along the body, 90° a T. */
function elbowFlareDeg(body: Body, frame: Frame, side: Side): number {
  const shoulder = frame.pos[body.index[`shoulder_${side}`]];
  const elbow = frame.pos[body.index[`elbow_${side}`]];
  const hip = frame.pos[body.index[`hip_${side}`]];
  const ax = elbow.x - shoulder.x;
  const az = elbow.z - shoulder.z;
  const tx = hip.x - shoulder.x;
  const tz = hip.z - shoulder.z;
  const arm = Math.hypot(ax, az);
  const torso = Math.hypot(tx, tz);
  if (arm < 0.06 || torso < 0.05) return 0;
  return deg(Math.acos(Math.min(1, Math.max(-1, (ax * tx + az * tz) / (arm * torso)))));
}

const LINE = "While motion occurs at your elbows and shoulder girdles, the rest of your body should remain stationary throughout the set, so you should still be able to draw a straight line from your legs through your hips to your torso at the bottom of the rep.";

const checks: FormCheck[] = [
  {
    id: "chest-touches",
    label: "Chest touches the floor",
    cue: "lower your chest toward the ground in a controlled manner as you bend your elbows until you are able to contact the ground with your chest.",
    evaluate: ({ body, frames, bottom }) => {
      const gap = anchorPoint(body, frames[bottom], "chestFront").y;
      return { pass: gap <= 0.03 && gap >= -0.008, measured: `chest surface is ${(gap * 100).toFixed(1)} cm above the floor at the bottom` };
    },
  },
  {
    id: "elbow-flare",
    label: "Elbows flare moderately",
    cue: "This can result in the upper arms forming approximately 30-60-degree angles with the torso for many people at the bottom of the push-up",
    evaluate: ({ body, frames, bottom }) => {
      const values = SIDES.map((side) => elbowFlareDeg(body, frames[bottom], side));
      return { pass: values.every((v) => v >= 30 && v <= 60), measured: `upper arm to torso ${values.map((v) => v.toFixed(0)).join("° and ")}° at the bottom` };
    },
  },
  bothWithinAt(
    "proud-chest",
    "Shoulder blades pulled back at the bottom",
    "allow your shoulder blades to pull back together as you lower yourself, which will result in you having a “proud chest posture” by the time you contact the ground",
    "clavicle.prot",
    "peak",
    -30,
    -8,
  ),
  {
    id: "plus",
    label: "Shoulder blades spread as far as they go at the top",
    cue: "continue pushing the ground away from you as you further spread your shoulder blades apart as far as you can while keeping your elbows straight.",
    evaluate: ({ angles }) => {
      const most = Math.min(...SIDES.map((side) => Math.max(...angles.map((a) => deg(a[`clavicle_${side}.prot`])))));
      const elbows = Math.max(...angles.filter((a) => deg(a["clavicle_L.prot"]) > 12).map((a) => Math.max(deg(a["elbow_L.flex"]), deg(a["elbow_R.flex"]))));
      return { pass: most >= 15 && elbows <= 8, measured: `protraction peaks at ${most.toFixed(0)}° with the elbows bent at most ${elbows.toFixed(0)}° while protracted` };
    },
  },
  {
    id: "legs-straight",
    label: "Legs stay straight",
    cue: "While keeping your torso in a rigid position and your legs straight, lower your chest toward the ground",
    evaluate: (context) => everyFrame(context, (_, a) => Math.max(deg(a["knee_L.flex"]), deg(a["knee_R.flex"])), 12, "° of knee bend"),
  },
  {
    id: "shoulders-down",
    label: "Shoulders stay down",
    cue: "Without shrugging your shoulders up toward your ears, allow your shoulder blades to pull back together as you lower yourself",
    evaluate: (context) => everyFrame(context, (_, a) => Math.max(deg(a["clavicle_L.elev"]), deg(a["clavicle_R.elev"])), 16, "° of shrug"),
  },
  straightLineCheck(LINE, "ankle", 5),
  checkNeutralNeck(
    "Keep your neck near a neutral position, as you would normally do when standing upright, which should direct your gaze to the ground slightly out in front of you.",
  ),
];

export const spec = composeExercise({
  id: "push-up-plus",
  catalogId: "2335c6f170d8806ca3efcb9b8fa09e94",
  name: "Push-Up Plus",
  defaultLoadKg: 0,
  loadUnit: "total",
  setup(body) {
    const fingers = (side: Side) => new Vector3(sideSign(side) * 0.18, 0, 0.984).normalize();
    const top = {
      ...POSTURE_HINTS.pronePlank,
      "root.y": 0.44,
      "root.z": -0.25,
      "root.pitch": 72,
      "hip.flex": 0,
      "hip.abd": 2,
      "knee.flex": 3,
      "ankle.dorsi": 12,
      "toes.ext": 52,
      "lumbar.flex": 0,
      "thoracic.flex": 0,
      "neck.flex": 2,
      "clavicle.elev": 6,
      "clavicle.prot": 0,
      "shoulder.elev": 70,
      "shoulder.plane": 80,
      "shoulder.twist": 5,
      "elbow.flex": 4,
      "forearm.pron": 50,
      "wrist.flex": -78,
      "wrist.dev": -10,
    };
    const bottom = {
      ...top,
      "root.y": 0.15,
      "root.z": -0.15,
      "root.pitch": 90,
      "toes.ext": 70,
      "clavicle.prot": -14,
      "shoulder.elev": 45,
      "shoulder.plane": 10,
      "shoulder.twist": 0,
      "elbow.flex": 145,
      "wrist.flex": -45,
      "wrist.dev": -12,
    };
    const plus = { ...top, "root.y": 0.47, "clavicle.prot": 22, "thoracic.flex": 6 };
    const straight = SIDES.map((side) => angleWithin(body, `elbow_${side}.flex`, 2, 6, 60));
    const chest = (frame: Frame) => -anchorPoint(body, frame, "chestFront").y;
    /** Elbows locked out with the shoulder blades neutral, between the push and the plus. */
    const lockout = {
      hints: top,
      goals: [...straight, ...SIDES.map((side) => angleWithin(body, `clavicle_${side}.prot`, -4, 4, 60)), angleWithin(body, "thoracic.flex", -2, 2, 30)],
      progress: chest,
    };
    return {
      hints: { start: top, end: bottom },
      waypoints: [
        { ...lockout, duration: 0.8, hold: 0.1, label: "Settle" },
        {
          hints: bottom,
          goals: [
            ...SIDES.map((side) => within(({ frame }) => elbowFlareDeg(body, frame, side), 35, 55, 2)),
            ...SIDES.map((side) => angleWithin(body, `clavicle_${side}.prot`, -22, -12, 60)),
            angleWithin(body, "thoracic.flex", -2, 2, 30),
            ({ frame, push }) => push(300 * (anchorPoint(body, frame, "chestFront").y - 0.008)),
            ...SIDES.map((side) => keepAbove(body, `palm_${side}`, 0.007, 300)),
          ],
          duration: 2,
          hold: 0.2,
          progress: chest,
          label: "Lower",
        },
        { ...lockout, duration: 1.6, hold: 0, progress: (frame: Frame) => anchorPoint(body, frame, "chestFront").y, label: "Push up" },
        {
          hints: plus,
          goals: [...straight, ...SIDES.map((side) => angleWithin(body, `clavicle_${side}.prot`, 18, 25, 60)), angleWithin(body, "thoracic.flex", 4, 9, 30)],
          duration: 1,
          hold: 0.3,
          progress: (frame) => anchorPoint(body, frame, "chestFront").y,
          label: "Plus",
        },
      ],
      loopMode: "cycle",
      goals: [
        ...plantBothToes(body, FOOT_X, FOOT_Z, 0, 70),
        ...SIDES.flatMap((side) => braceHandOnSurface(body, side, 0, new Vector3(sideSign(side) * HAND_X, 0, HAND_Z), fingers(side), 100, -0.006)),
        ...SIDES.map((side) => angleWithin(body, `wrist_${side}.dev`, -15, 5, 30)),
        ...SIDES.map((side) => angleWithin(body, `knee_${side}.flex`, 2, 6, 30)),
        ...SIDES.map((side) => angleWithin(body, `hip_${side}.flex`, -3, 3, 30)),
        ...SIDES.map((side) => girdleRhythm(body, side)),
        angleWithin(body, "lumbar.flex", -2, 3, 30),
        angleWithin(body, "thoracic.flex", -2, 10, 30),
        angleWithin(body, "neck.flex", -2, 10, 25),
        within(({ frame }) => hipOffLine(body, frame), 0, 0.02, 300),
        keepAbove(body, "chestFront", 0, 180),
        keepAbove(body, "nose", 0.03, 100),
        keepAbove(body, "brow", 0.03, 100),
        keepAbove(body, "elbowTip_L", 0.07, 28),
        keepAbove(body, "elbowTip_R", 0.07, 28),
        mirrored(body, 40),
      ],
      effort: true,
      keyGoals: { start: [], end: [] },
      stiffness: { default: 0.3, root: 0.3 },
      progress: chest,
      ground: "forefoot_L",
      grips: "flat-floor",
      loads: [],
      support: { kind: "planted", contacts: SIDES.flatMap((side) => [palmContact(side), footContact(side, { points: ["ballIn", "ballOut", "forefoot", "toe"] })]) },
      required: SIDES.flatMap((side) => [
        { label: `${side} palm`, anchor: `palm_${side}`, surfaceY: 0 },
        { label: `${side} forefoot`, anchor: `forefoot_${side}`, surfaceY: 0 },
        { label: `${side} toes`, anchor: `toe_${side}`, surfaceY: 0 },
      ]),
      checks,
      cameraHint: { view: "Angle", azimuthDeg: -60, elevationDeg: 22, zoom: 1.1 },
    };
  },
});
