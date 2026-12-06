import { anchorPoint, SIDES, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import { footContact, type FormCheck } from "../exercise";
import { graspProp, holdGrasp } from "../grasp";
import { propHandles, smallProp } from "../machines";
import { deg } from "../math";
import { checkFlatBack, checkNeutralNeck, plantBothToes, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { checkControlledLowering } from "./_tempo";
import { angleWithin, keepAbove, lockAngle, mirrored, within } from "../solver";

/**
 * Handles "mildly outside shoulder-width apart", parallel and running fore and aft: each fist sits just outside the
 * shoulder joint (±0.19 m).
 */
const HANDLE_X = 0.27;
const HANDLE_Z = 0.25;
const FOOT_X = 0.1;
const FOOT_Z = -1.03;
const HANDLE_Y = 0.111;
/** Turned a quarter about Y so each handle runs fore and aft. */
const ALONG_Z: [number, number, number, number] = [0, Math.SQRT1_2, 0, Math.SQRT1_2];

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

const elbowsStraight: FormCheck = {
  id: "elbows-straight",
  label: "Elbows finish straight",
  cue: "Finish with your elbows fully straightened.",
  evaluate: ({ angles, top }) => {
    const left = deg(angles[top]["elbow_L.flex"]);
    const right = deg(angles[top]["elbow_R.flex"]);
    const worst = Math.max(left, right);
    return {
      pass: worst <= 10,
      measured: `elbows ${left.toFixed(0)}° and ${right.toFixed(0)}° bent at the top`,
    };
  },
};

const chestBelowHands: FormCheck = {
  id: "chest-below-hands",
  label: "Chest sinks below the hands",
  cue: "you should be able to reach the point where your chest is at least slightly lower than your hands if you have normal mobility.",
  evaluate: ({ body, frames, bottom }) => {
    const drop = HANDLE_Y - anchorPoint(body, frames[bottom], "chestFront").y;
    return { pass: drop >= 0.01, measured: `chest surface ${(drop * 100).toFixed(1)} cm below the handles at the bottom` };
  },
};

const elbowFlare: FormCheck = {
  id: "elbow-flare",
  label: "Elbows flare moderately",
  cue: "This commonly results in the upper arms forming approximately 30-60-degree angles with the torso (when viewed from above) at the bottom of the push-up.",
  evaluate: ({ body, frames, bottom }) => {
    const left = elbowFlareDeg(body, frames[bottom], "L");
    const right = elbowFlareDeg(body, frames[bottom], "R");
    return {
      pass: left >= 30 && left <= 60 && right >= 30 && right <= 60,
      measured: `upper arm to torso ${left.toFixed(0)}° and ${right.toFixed(0)}° at the bottom`,
    };
  },
};

const legsStraight: FormCheck = {
  id: "legs-straight",
  label: "Legs stay straight",
  cue: "While keeping your torso rigid and your legs straight, bend your elbows to lower your chest",
  evaluate: (context) => {
    const left = everyFrame(context, (_, a) => deg(a["knee_L.flex"]), 12, "° of left knee bend");
    const right = everyFrame(context, (_, a) => deg(a["knee_R.flex"]), 12, "° of right knee bend");
    return {
      pass: left.pass && right.pass,
      measured: `${left.measured}; ${right.measured}`,
    };
  },
};

const straightLine: FormCheck = {
  id: "straight-line",
  label: "Body stays in a straight line",
  cue: "you should still be able to draw a straight line from your thighs through your torso at the bottom of the rep.",
  evaluate: (context) =>
    everyFrame(context, (frame) => hipOffLine(context.body, frame) * 100, 5, " cm off the shoulder-knee line"),
};

const shouldersDown: FormCheck = {
  id: "shoulders-down",
  label: "Shoulders stay down",
  cue: "Without shrugging your shoulders up toward your ears, allow your shoulder blades to pull back together as you lower yourself",
  evaluate: (context) => {
    const left = everyFrame(context, (_, a) => deg(a["clavicle_L.elev"]), 16, "° of left shrug");
    const right = everyFrame(context, (_, a) => deg(a["clavicle_R.elev"]), 16, "° of right shrug");
    return { pass: left.pass && right.pass, measured: `${left.measured}; ${right.measured}` };
  },
};

const bladesTogether: FormCheck = {
  id: "blades-together",
  label: "Shoulder blades retract at the bottom",
  cue: "allow your shoulder blades to pull back together as you lower yourself, which will result in you having a “proud chest posture” at the bottom instead of having your shoulders rounded forward.",
  evaluate: ({ angles, top, bottom }) => {
    const change = (side: Side) => deg(angles[top][`clavicle_${side}.prot`] - angles[bottom][`clavicle_${side}.prot`]);
    const left = change("L");
    const right = change("R");
    return {
      pass: left >= 8 && right >= 8,
      measured: `retraction increases ${left.toFixed(0)}° and ${right.toFixed(0)}° from the top to the bottom`,
    };
  },
};

export const spec = composeExercise({
  id: "neutral-grip-deficit-push-up",
  catalogId: "2325c6f170d880b5893cf7a975a53389",
  name: "Neutral Grip Deficit Push-Up",
  defaultLoadKg: 0,
  loadUnit: "total",
  setup(body, ctx) {
    const plank = POSTURE_HINTS.pronePlank;
    const handle = propHandles("prop-push-up-handle").grip;
    const props = SIDES.map((side) => smallProp(`handle_${side}`, "prop-push-up-handle"));
    const grasps = SIDES.map((side) => graspProp(side, `handle_${side}`, handle, "neutral"));
    const states = SIDES.map((side) => ({ pos: [(side === "L" ? 1 : -1) * HANDLE_X, HANDLE_Y, HANDLE_Z] as [number, number, number], quat: ALONG_Z }));
    // The chest sits well below the shoulder line, so a floor touch needs the torso horizontal and the elbows
    // folded out beside it. A shallower bend leaves the chest hanging.
    const tall = {
      ...plank,
      "root.y": 0.53,
      "root.z": -0.3,
      "root.pitch": 72,
      "hip.flex": 0,
      "hip.abd": 2,
      "knee.flex": 3,
      "ankle.dorsi": 12,
      "toes.ext": 66,
      "lumbar.flex": 0,
      "thoracic.flex": 0,
      "neck.flex": 2,
      "clavicle.elev": 8,
      "clavicle.prot": 0,
      "shoulder.elev": 70,
      "shoulder.plane": 80,
      "shoulder.twist": 5,
      "elbow.flex": 5,
      "forearm.pron": 0,
      "wrist.flex": 0,
      "wrist.dev": 0,
    };
    return {
      hints: {
        start: tall,
        end: {
          ...tall,
          "root.y": 0.27,
          "root.z": -0.12,
          "root.pitch": 90,
          "toes.ext": 70,
          "clavicle.prot": -12,
          "shoulder.elev": 40,
          "shoulder.plane": 25,
          "shoulder.twist": 0,
          "elbow.flex": 118,
        },
      },
      goals: [
        ...plantBothToes(body, FOOT_X, FOOT_Z, 0, 70),
        ...grasps.flatMap((grasp) => holdGrasp(body, grasp, ctx.live, { style: "neutral", weight: 250, wrist: 1 })),
        // Between the keys the arms stay off the chest: the elbows never tuck flat to the sides.
        ...SIDES.map((side) => within(({ frame }) => elbowFlareDeg(body, frame, side), 20, 70, 10)),
        // "holding the handles with mostly straight wrists".
        ...SIDES.flatMap((side) => [angleWithin(body, `wrist_${side}.flex`, -20, 20, 30), angleWithin(body, `wrist_${side}.dev`, -15, 15, 30)]),
        lockAngle(body, "knee_L.flex", 3, 20),
        lockAngle(body, "knee_R.flex", 3, 20),
        lockAngle(body, "hip_L.flex", 0, 16),
        lockAngle(body, "hip_R.flex", 0, 16),
        lockAngle(body, "lumbar.flex", 0, 12),
        lockAngle(body, "thoracic.flex", 0, 8),
        lockAngle(body, "neck.flex", 2, 6),
        angleWithin(body, "clavicle_L.elev", -5, 12, 40),
        angleWithin(body, "clavicle_R.elev", -5, 12, 40),
        keepAbove(body, "chestFront", 0.02, 180),
        keepAbove(body, "elbowTip_L", 0.06, 28),
        keepAbove(body, "elbowTip_R", 0.06, 28),
        mirrored(body, 40),
      ],
      effort: true,
      keyGoals: {
        start: [
          lockAngle(body, "elbow_L.flex", 5, 60),
          lockAngle(body, "elbow_R.flex", 5, 60),
          // "such that they are near their neutral position (like when you are normally relaxed) by the time you have finished the lifting phase".
          angleWithin(body, "clavicle_L.prot", -4, 6, 40),
          angleWithin(body, "clavicle_R.prot", -4, 6, 40),
          // "your elbows should be underneath the outer aspect of your shoulders rather than being in front of your shoulders".
          ...SIDES.map((side) =>
            within(({ frame }) => frame.pos[body.index[`shoulder_${side}`]].z - frame.pos[body.index[`elbow_${side}`]].z, -0.04, 0.04, 100),
          ),
        ],
        end: [
          ...SIDES.map((side) => within(({ frame }) => elbowFlareDeg(body, frame, side), 32, 55, 30)),
          angleWithin(body, "clavicle_L.prot", -28, -10, 40),
          angleWithin(body, "clavicle_R.prot", -28, -10, 40),
          within(({ frame }) => anchorPoint(body, frame, "chestFront").y, 0.04, HANDLE_Y - 0.015, 300),
        ],
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => -anchorPoint(body, frame, "chestFront").y,
      ground: "toe_L",
      props,
      propState: () => states,
      grasps,
      // Added load is a plate across the upper back.
      loads: [{ anchor: "upperBack", share: 1, grip: "rest" }],
      support: {
        kind: "planted",
        contacts: SIDES.flatMap((side) => [{ kind: "rest" as const, anchors: [`grip_${side}`] }, footContact(side)]),
      },
      required: [
        { label: "Left toes", anchor: "toe_L", surfaceY: 0 },
        { label: "Right toes", anchor: "toe_R", surfaceY: 0 },
      ],
      checks: [
        elbowsStraight,
        checkControlledLowering("There is no need to lower yourself extremely slowly, but you should actively control the entire descent, rather than dropping in an uncontrolled fashion.", "toStart"),
        chestBelowHands,
        elbowFlare,
        legsStraight,
        straightLine,
        shouldersDown,
        bladesTogether,
        checkNeutralNeck(
          "Keep your neck near a neutral position, as you would normally do when standing upright, which should direct your gaze to the ground slightly out in front of you.",
        ),
        checkFlatBack(
          "Contracting your abs and glutes will help you keep your back in a mostly flat position with your hips held up (but not excessively hiked up) rather than letting your hips sag",
          8,
        ),
      ],
      // Three-quarter, a little above: the body line and the depth, and the elbows' flare the side view hid.
      cameraHint: { view: "Angle", azimuthDeg: -60, elevationDeg: 22, zoom: 1.1 },
    };
  },
});
