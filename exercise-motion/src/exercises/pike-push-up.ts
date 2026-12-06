import { anchorPoint, SIDES, type Body, type Frame } from "../body";
import { everyFrame } from "../checks";
import { footContact, TOES_ONLY, type FormCheck } from "../exercise";
import { deg } from "../math";
import { checkFlatBack, plantBothToes, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, keepAbove, lockAngle, mirrored, within } from "../solver";
import { checkControlledLowering } from "./_tempo";
import { elbowsLocked, headTaps, mildFlare, neckNeutral, overheadFlareDeg, palmsContacts, palmsOnFloor, palmsRequired } from "./_g02-inverted-press";

/** Hands "slightly outside shoulder width apart"; the feet walked in to about 1.02 m behind them, hip-width. */
const HAND_X = 0.24;
const FOOT_X = 0.12;
const FOOT_Z = -1.02;

/** The angle between the trunk (hip to shoulder) and the thigh (hip to knee), averaged over both sides: 180° is straight. */
function pikeAngle(body: Body, frame: Frame): number {
  let sum = 0;
  for (const side of SIDES) {
    const hip = frame.pos[body.index[`hip_${side}`]];
    const a = frame.pos[body.index[`shoulder_${side}`]].clone().sub(hip);
    const b = frame.pos[body.index[`knee_${side}`]].clone().sub(hip);
    sum += a.angleTo(b);
  }
  return sum / 2;
}

/** How high the hips sit above the top of the head. */
const hipsOverHead = (body: Body, frame: Frame) => frame.pos[0].y - anchorPoint(body, frame, "headTop").y;

const checks: FormCheck[] = [
  {
    id: "pike-shape",
    label: "Inverted V with straight knees",
    cue: "Finish with your knees straight and your body as close to forming an inverted “V” shape (when viewed from the side) as your flexibility permits.",
    evaluate: ({ angles, top }) => {
      const hip = Math.min(deg(angles[top]["hip_L.flex"]), deg(angles[top]["hip_R.flex"]));
      const knee = Math.max(deg(angles[top]["knee_L.flex"]), deg(angles[top]["knee_R.flex"]));
      return { pass: hip >= 75 && knee <= 8, measured: `hips flexed ${hip.toFixed(0)}°, knees ${knee.toFixed(0)}° at the top` };
    },
  },
  {
    id: "heels-up",
    label: "Heels stay raised",
    cue: "lift your heels off the ground in a calf raise-like motion.",
    evaluate: ({ body, frames }) => {
      const lowest = Math.min(...frames.flatMap((frame) => SIDES.map((side) => anchorPoint(body, frame, `heel_${side}`).y)));
      return { pass: lowest >= 0.03, measured: `heels at least ${(lowest * 100).toFixed(1)} cm off the floor` };
    },
  },
  {
    id: "hips-height",
    label: "Hips stay as high above the head",
    cue: "This should result in your hips finishing at about the same height above your head at the bottom of the rep as at the top of the rep.",
    evaluate: ({ body, frames, top, bottom }) => {
      const change = hipsOverHead(body, frames[bottom]) - hipsOverHead(body, frames[top]);
      return { pass: Math.abs(change) <= 0.1, measured: `hips ${(change * 100).toFixed(1)} cm higher over the head at the bottom than at the top` };
    },
  },
  {
    id: "hip-angle",
    label: "Hip bend stays the same",
    cue: "Continue maintaining the same degree of bend in your hips with your knees still straightened.",
    evaluate: (context) => {
      const values = context.frames.map((frame) => deg(pikeAngle(context.body, frame)));
      const range = Math.max(...values) - Math.min(...values);
      const knees = everyFrame(context, (_, a) => Math.max(deg(a["knee_L.flex"]), deg(a["knee_R.flex"])), 8, "° of knee bend");
      return { pass: range <= 10 && knees.pass, measured: `trunk-to-thigh angle changes ${range.toFixed(1)}°; knees ${knees.measured}` };
    },
  },
  headTaps("You can finish the lowering phase once your head lightly taps the ground or just before this point."),
  mildFlare("allow your elbows to flare out mildly away from your sides to a degree that feels comfortable and natural to you."),
  neckNeutral("Continue keeping your neck near a neutral position rather than meaningfully tilting your head up or down."),
  checkFlatBack("Continue bracing your core throughout your set to help you keep your back flat.", 8),
];

export const spec = composeExercise({
  id: "pike-push-up",
  catalogId: "1a15c6f170d880dfacd1c620c1010d79",
  name: "Pike Push-Up",
  defaultLoadKg: 0,
  loadUnit: "total",
  setup(body) {
    const top = {
      ...POSTURE_HINTS.pronePlank,
      "root.y": 0.84,
      "root.z": -0.44,
      "root.pitch": 132,
      "hip.flex": 78,
      "hip.abd": 3,
      "knee.flex": 6.5,
      "ankle.dorsi": -15,
      "toes.ext": 45,
      "lumbar.flex": 4,
      "thoracic.flex": 2,
      "neck.flex": 0,
      "clavicle.elev": 10,
      "clavicle.prot": 4,
      "shoulder.elev": 155,
      "shoulder.plane": 85,
      "shoulder.twist": 10,
      "elbow.flex": 5,
      "forearm.pron": 60,
      "wrist.flex": -80,
      "wrist.dev": -5,
    };
    return {
      hints: {
        start: top,
        end: {
          ...top,
          "root.y": 0.56,
          "root.z": -0.34,
          "root.pitch": 135,
          // The body tips forward over the balls of the feet as the head goes down ahead of the hands.
          "ankle.dorsi": 2,
          "toes.ext": 35,
          "shoulder.elev": 142,
          "shoulder.plane": 70,
          "elbow.flex": 105,
          "wrist.flex": -70,
        },
      },
      goals: [
        ...plantBothToes(body, FOOT_X, FOOT_Z, 0, 120),
        ...SIDES.flatMap((side) => [
          keepAbove(body, `heel_${side}`, 0.045, 60),
          keepAbove(body, `forefoot_${side}`, 0, 80),
          keepAbove(body, `toe_${side}`, 0, 80),
          lockAngle(body, `knee_${side}.flex`, 6.5, 60),
        ]),
        ...palmsOnFloor(body, HAND_X, 0, 1, 20),
        angleWithin(body, "lumbar.flex", 0, 3, 80),
        angleWithin(body, "thoracic.flex", 0, 3, 80),
        angleWithin(body, "neck.flex", 4, 12, 60),
        ...SIDES.map((side) => angleWithin(body, `hip_${side}.rot`, -3, 3, 40)),
        ...["lumbar", "thoracic"].flatMap((j) => [angleWithin(body, `${j}.bend`, -2, 2, 40), angleWithin(body, `${j}.twist`, -2, 2, 40)]),
        keepAbove(body, "headTop", 0.016, 150),
        keepAbove(body, "headBack", 0.025, 150),
        keepAbove(body, "forehead", 0.025, 150),
        keepAbove(body, "nose", 0.025, 120),
        keepAbove(body, "brow", 0.025, 120),
        mirrored(body, 40),
      ],
      steady: [(frame) => pikeAngle(body, frame)],
      effort: true,
      keyGoals: {
        start: [
          lockAngle(body, "elbow_L.flex", 4, 60),
          lockAngle(body, "elbow_R.flex", 4, 60),
          ...SIDES.map((side) => angleWithin(body, `hip_${side}.flex`, 78, 82, 60)),
          ...SIDES.map((side) => keepAbove(body, `heel_${side}`, 0.09, 60)),
          within(({ frame }) => hipsOverHead(body, frame), 0.42, 0.5, 130),
        ],
        end: [
          within(({ frame }) => anchorPoint(body, frame, "headTop").y, 0.016, 0.028, 300),
          // The head comes down ahead of the hands, a tripod with them.
          within(({ frame }) => anchorPoint(body, frame, "headTop").z, 0.24, 0.4, 100),
          within(({ frame }) => hipsOverHead(body, frame), 0.4, 0.48, 150),
          ...SIDES.map((side) => within(({ frame }) => overheadFlareDeg(body, frame, side), 25, 50, 2)),
        ],
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => -anchorPoint(body, frame, "headTop").y,
      ground: "forefoot_L",
      grips: "flat-floor",
      loads: [],
      support: { kind: "planted", contacts: [...palmsContacts, ...SIDES.map((side) => footContact(side, { points: TOES_ONLY }))] },
      required: [
        ...palmsRequired,
        ...SIDES.flatMap((side) => [
          { label: `${side === "L" ? "Left" : "Right"} forefoot`, anchor: `forefoot_${side}`, surfaceY: 0 },
          { label: `${side === "L" ? "Left" : "Right"} toes`, anchor: `toe_${side}`, surfaceY: 0 },
        ]),
      ],
      checks: [
        elbowsLocked,
        checkControlledLowering("There is no need to perform this step extremely slowly, but you should avoid dropping down in an uncontrolled fashion.", "toStart"),
        ...checks,
      ],
      // From the side and a little in front: the inverted V, the head's path to the floor and the elbows.
      cameraHint: { view: "Side", azimuthDeg: -70, elevationDeg: 15, zoom: 1.1 },
      // The rule reads the pelvis's heading off a yaw-pitch-roll split, which flips 180° once the trunk tips past
      // about 120° head-down, as it does through the whole rep.
      waivers: [
        {
          rule: "trunk-twist",
          reason:
            "The trunk is tipped head-down past the horizontal: \"Walk your feet forward while lifting your hips and angling your torso downward. Finish with your knees straight and your body as close to forming an inverted “V” shape (when viewed from the side) as your flexibility permits.\"",
        },
      ],
    };
  },
});
