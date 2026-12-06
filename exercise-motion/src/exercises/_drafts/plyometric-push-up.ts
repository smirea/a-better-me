import { Vector3 } from "three";
import { anchorPoint, SIDES, type Body, type Frame, type Side } from "../../body";
import { everyFrame } from "../../checks";
import { footContact, palmContact, type FormCheck, type RequiredContact, type Touch, type WaypointSpec } from "../../exercise";
import { checkFlatBack, checkNeutralNeck, plantBothToes, POSTURE_HINTS } from "../../postures";
import { composeExercise } from "../../scene";
import { angleWithin, keepAbove, lockAngle, mirrored, palmOnFloor, within } from "../../solver";

/** Hands "mildly outside shoulder width", as in the push-up. */
const HAND_X = 0.31;
const HAND_Z = 0.25;
const FOOT_X = 0.12;
const FOOT_Z = -1.12;
const FINGERS = new Vector3(0.18, 0, 0.984).normalize();
/**
 * The time the hands are off the floor. Pivoting on the toes, the body falls back at about 0.8 g, so this throws the
 * centre of mass about 6 cm up and the hands about 8 cm.
 */
const AIR_TIME = 0.24;

/** Angle between the upper arm and the torso, viewed from above. 0° is tucked along the body, 90° is a T. */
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
  const cos = Math.min(1, Math.max(-1, (ax * tx + az * tz) / (arm * torso)));
  return (Math.acos(cos) * 180) / Math.PI;
}

/** How far the hip sits off the shoulder-to-knee line, in the side view. */
function hipOffLine(body: Body, frame: Frame): number {
  let worst = 0;
  for (const side of SIDES) {
    const shoulder = frame.pos[body.index[`shoulder_${side}`]];
    const hip = frame.pos[body.index[`hip_${side}`]];
    const knee = frame.pos[body.index[`knee_${side}`]];
    const alongY = knee.y - shoulder.y;
    const alongZ = knee.z - shoulder.z;
    const len = Math.hypot(alongY, alongZ);
    const cross = Math.abs(alongZ * (hip.y - shoulder.y) - alongY * (hip.z - shoulder.z));
    worst = Math.max(worst, cross / len);
  }
  return worst;
}

const palmHeight = (body: Body, frame: Frame) => Math.min(...SIDES.map((side) => anchorPoint(body, frame, `palm_${side}`).y));

const checks: FormCheck[] = [
  {
    id: "chest-low",
    label: "Chest lowers to just above the floor",
    cue: "bend your elbows to lower your chest in a quick but controlled manner until it is just (i.e., about one inch (2.5cm)) above the ground.",
    evaluate: ({ body, frames }) => {
      const gap = Math.min(...frames.map((frame) => anchorPoint(body, frame, "chestFront").y));
      return { pass: gap >= 0.005 && gap <= 0.04, measured: `chest ${(gap * 100).toFixed(1)} cm above the floor at the bottom` };
    },
  },
  {
    id: "hands-leave",
    label: "Hands leave the floor",
    cue: "forcefully push the ground away with a maximally explosive intent to launch yourself up as high as you can with your hands off the ground while keeping your feet on the ground.",
    evaluate: ({ body, frames }) => {
      const high = Math.max(...frames.map((frame) => palmHeight(body, frame)));
      return { pass: high >= 0.04, measured: `hands ${(high * 100).toFixed(0)} cm off the floor at the top` };
    },
  },
  {
    id: "elbow-flare",
    label: "Elbows flare moderately",
    cue: "This commonly results in the upper arms forming approximately 45-75-degree angles with the torso (when viewed from above) at the bottom of the push-up.",
    evaluate: ({ body, frames }) => {
      const bottom = frames.reduce((low, frame, f) => (anchorPoint(body, frame, "chestFront").y < anchorPoint(body, frames[low], "chestFront").y ? f : low), 0);
      const left = elbowFlareDeg(body, frames[bottom], "L");
      const right = elbowFlareDeg(body, frames[bottom], "R");
      return { pass: [left, right].every((a) => a >= 45 && a <= 75), measured: `upper arm to torso ${left.toFixed(0)}° and ${right.toFixed(0)}° at the bottom` };
    },
  },
  {
    id: "straight-line",
    label: "Body stays in a straight line",
    cue: "Continue keeping your legs aligned with your torso as your hips and chest lift up in unison, which will still let you draw a straight line from your knees through your hips to your shoulders.",
    evaluate: (context) => everyFrame(context, (frame) => hipOffLine(context.body, frame) * 100, 5, " cm off the shoulder-knee line"),
  },
  checkNeutralNeck("Keep your neck near a neutral position, as you would normally do when standing upright, which should direct your gaze to the ground slightly out in front of you."),
  checkFlatBack("Contracting your abs and glutes will help you keep your back in a mostly flat position with your hips held up (but not excessively hiked up) rather than letting your hips sag", 8),
];

export const spec = composeExercise({
  id: "plyometric-push-up",
  catalogId: "2325c6f170d880689d2ad83e247c26c5",
  name: "Plyometric Push-Up",
  defaultLoadKg: 0,
  loadUnit: "total",
  setup(body) {
    const plank = POSTURE_HINTS.pronePlank;
    const fingers = (side: Side) => new Vector3(side === "L" ? FINGERS.x : -FINGERS.x, 0, FINGERS.z);
    const tall = {
      ...plank,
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
      "clavicle.elev": 8,
      "clavicle.prot": 0,
      "shoulder.elev": 70,
      "shoulder.plane": 80,
      "shoulder.twist": 5,
      "elbow.flex": 5,
      "forearm.pron": 50,
      "wrist.flex": -78,
      "wrist.dev": -10,
    };
    const low = {
      ...tall,
      "root.y": 0.17,
      "root.z": -0.15,
      "root.pitch": 88,
      "toes.ext": 70,
      "clavicle.prot": -12,
      "shoulder.elev": 45,
      "shoulder.plane": 10,
      "shoulder.twist": 0,
      "elbow.flex": 140,
      "wrist.flex": -45,
      "wrist.dev": -12,
    };
    const sides = (side: Side) => (side === "L" ? "Left" : "Right");
    const touches: Touch[] = SIDES.map((side) => ({
      name: `${side === "L" ? "left" : "right"} hand`,
      goals: palmOnFloor(body, side, new Vector3(side === "L" ? HAND_X : -HAND_X, 0, HAND_Z), fingers(side), 100),
      contacts: [palmContact(side)],
      required: [{ label: `${sides(side)} palm`, anchor: `palm_${side}`, surfaceY: 0 } satisfies RequiredContact],
      // In the air the hands go with the body turning about the toes; an arc of their own would pull the body down
      // faster than it falls.
      free: true,
    }));
    const elbows = (lo: number, hi: number) => SIDES.map((side) => angleWithin(body, `elbow_${side}.flex`, lo, hi, 60));
    const waypoints: WaypointSpec[] = [
      // The hands leave as the push straightens the elbows and land on them slightly bent: one fall about the toes.
      { hints: tall, goals: elbows(10, 20), flight: true, duration: AIR_TIME, hold: 0, label: "Launch and land" },
      {
        hints: low,
        goals: [
          ...SIDES.map((side) => within(({ frame }) => elbowFlareDeg(body, frame, side), 45, 75, 2)),
          angleWithin(body, "clavicle_L.prot", -28, -10, 40),
          angleWithin(body, "clavicle_R.prot", -28, -10, 40),
          within(({ frame }) => anchorPoint(body, frame, "chestFront").y, 0.02, 0.03, 300),
        ],
        duration: 0.7,
        hold: 0,
        ease: "out",
        label: "Lower",
      },
      { hints: tall, goals: elbows(2, 6), duration: 0.28, hold: 0, ease: "in", label: "Push" },
    ];
    return {
      hints: { start: tall, end: low },
      waypoints,
      touches,
      goals: [
        ...plantBothToes(body, FOOT_X, FOOT_Z, 0, 70),
        lockAngle(body, "knee_L.flex", 3, 20),
        lockAngle(body, "knee_R.flex", 3, 20),
        lockAngle(body, "hip_L.flex", 0, 16),
        lockAngle(body, "hip_R.flex", 0, 16),
        lockAngle(body, "lumbar.flex", 0, 12),
        lockAngle(body, "thoracic.flex", 0, 8),
        lockAngle(body, "neck.flex", 2, 6),
        angleWithin(body, "clavicle_L.elev", -5, 12, 40),
        angleWithin(body, "clavicle_R.elev", -5, 12, 40),
        keepAbove(body, "chestFront", 0.01, 180),
        keepAbove(body, "elbowTip_L", 0.07, 28),
        keepAbove(body, "elbowTip_R", 0.07, 28),
        mirrored(body, 40),
      ],
      effort: true,
      keyGoals: { start: [], end: [] },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => -anchorPoint(body, frame, "chestFront").y,
      ground: "forefoot_L",
      grips: "flat-floor",
      loads: [{ anchor: "upperBack", share: 1, grip: "rest" }],
      support: { kind: "planted", contacts: SIDES.map((side) => footContact(side)) },
      required: SIDES.flatMap((side) => [
        { label: `${sides(side)} forefoot`, anchor: `forefoot_${side}`, surfaceY: 0 },
        { label: `${sides(side)} toes`, anchor: `toe_${side}`, surfaceY: 0 },
      ]),
      checks,
      cameraHint: { view: "Side", azimuthDeg: -75, elevationDeg: 12, zoom: 1.1 },
    };
  },
});
