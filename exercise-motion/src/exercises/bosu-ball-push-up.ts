import { Vector3 } from "three";
import { anchorPoint, SIDES, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import { footContact, palmContact, type FormCheck } from "../exercise";
import { deg } from "../math";
import { checkFlatBack, checkNeutralNeck, plantBothToes, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { checkControlledLowering } from "./_tempo";
import { angleWithin, braceHandOnSurface, keepAbove, lockAngle, mirrored, within } from "../solver";
import { bosuBalanceTrainerMachine, machineSpec, specParam } from "../machines";

/** The BOSU turned dome down: its flat platform's top is the height the hands press on. */
const PLATFORM_Y = specParam(machineSpec("bosu-balance-trainer"), "height");
/**
 * Where the BOSU sits: its back rim under the lower chest at the bottom. The body slopes down to the feet, so with the
 * platform's middle under the chest the belly would come down on its back rim first.
 */
const BOSU_Z = 0.37;
/** Hands on the platform's rim, about shoulder width: it is 65 cm across. */
const HAND_X = 0.24;
const HAND_Z = 0.25;
const FOOT_X = 0.12;
const FOOT_Z = -0.98;
const FINGERS = new Vector3(0.18, 0, 0.984).normalize();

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
  cue: "Press back up until your elbows are straight.",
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

const chestToPlatform: FormCheck = {
  id: "chest-to-platform",
  label: "Chest comes down to the platform",
  cue: "Bend your elbows to lower your chest until it nearly touches the platform.",
  evaluate: ({ body, frames, bottom }) => {
    const gap = anchorPoint(body, frames[bottom], "chestFront").y - PLATFORM_Y;
    return { pass: gap <= 0.04 && gap >= -0.008, measured: `chest surface is ${(gap * 100).toFixed(1)} cm above the platform at the bottom` };
  },
};

const elbowFlare: FormCheck = {
  id: "elbow-flare",
  label: "Elbows flare moderately",
  cue: "Keep your elbows at about 45 degrees from your body as you lower.",
  evaluate: ({ body, frames, bottom }) => {
    const left = elbowFlareDeg(body, frames[bottom], "L");
    const right = elbowFlareDeg(body, frames[bottom], "R");
    return {
      pass: left >= 30 && left <= 65 && right >= 30 && right <= 65,
      measured: `upper arm to torso ${left.toFixed(0)}° and ${right.toFixed(0)}° at the bottom`,
    };
  },
};

const legsStraight: FormCheck = {
  id: "legs-straight",
  label: "Legs stay straight",
  cue: "Keep your legs straight and your body rigid from head to heels.",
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
  cue: "Keep your body in a straight line from your head to your heels throughout.",
  evaluate: (context) =>
    everyFrame(context, (frame) => hipOffLine(context.body, frame) * 100, 5, " cm off the shoulder-knee line"),
};

const shouldersDown: FormCheck = {
  id: "shoulders-down",
  label: "Shoulders stay down",
  cue: "Keep your shoulders down, away from your ears.",
  evaluate: (context) => {
    const left = everyFrame(context, (_, a) => deg(a["clavicle_L.elev"]), 16, "° of left shrug");
    const right = everyFrame(context, (_, a) => deg(a["clavicle_R.elev"]), 16, "° of right shrug");
    return { pass: left.pass && right.pass, measured: `${left.measured}; ${right.measured}` };
  },
};

const bladesTogether: FormCheck = {
  id: "blades-together",
  label: "Shoulder blades retract at the bottom",
  cue: "Let your shoulder blades draw together as you lower.",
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
  id: "bosu-ball-push-up",
  catalogId: "3015c6f170d88085bd3eccbedfea3dc3",
  name: "Bosu Ball Push-Up",
  defaultLoadKg: 0,
  loadUnit: "total",
  machines: () => bosuBalanceTrainerMachine({ up: "platform", pos: [0, 0, BOSU_Z] }),
  setup(body) {
    const plank = POSTURE_HINTS.pronePlank;
    const fingers = (side: Side) => new Vector3(side === "L" ? FINGERS.x : -FINGERS.x, 0, FINGERS.z);
    // The chest sits well below the shoulder line, so a floor touch needs the torso horizontal and the elbows
    // folded out beside it. A shallower bend leaves the chest hanging.
    const tall = {
      ...plank,
      "root.y": 0.66,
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
    return {
      hints: {
        start: tall,
        end: {
          ...tall,
          "root.y": 0.38,
          "root.z": -0.15,
          "root.pitch": 90,
          "toes.ext": 70,
          "clavicle.prot": -12,
          "shoulder.elev": 45,
          "shoulder.plane": 10,
          "shoulder.twist": 0,
          "elbow.flex": 145,
          "wrist.flex": -45,
          "wrist.dev": -12,
        },
      },
      goals: [
        ...plantBothToes(body, FOOT_X, FOOT_Z, 0, 70),
        // The heel of the hand sits lower than the palm's centre with the wrist bent back: the palm rides 1 cm up.
        ...braceHandOnSurface(body, "L", PLATFORM_Y + 0.01, new Vector3(HAND_X, PLATFORM_Y + 0.01, HAND_Z), fingers("L"), 100),
        ...braceHandOnSurface(body, "R", PLATFORM_Y + 0.01, new Vector3(-HAND_X, PLATFORM_Y + 0.01, HAND_Z), fingers("R"), 100),
        lockAngle(body, "knee_L.flex", 3, 20),
        lockAngle(body, "knee_R.flex", 3, 20),
        lockAngle(body, "hip_L.flex", 0, 16),
        lockAngle(body, "hip_R.flex", 0, 16),
        lockAngle(body, "lumbar.flex", 0, 12),
        lockAngle(body, "thoracic.flex", 0, 8),
        lockAngle(body, "neck.flex", 2, 6),
        angleWithin(body, "clavicle_L.elev", -5, 12, 40),
        angleWithin(body, "clavicle_R.elev", -5, 12, 40),
        keepAbove(body, "chestFront", PLATFORM_Y, 180),
        mirrored(body, 40),
      ],
      effort: true,
      keyGoals: {
        start: [lockAngle(body, "elbow_L.flex", 5, 60), lockAngle(body, "elbow_R.flex", 5, 60)],
        end: [
          ...SIDES.map((side) => within(({ frame }) => elbowFlareDeg(body, frame, side), 35, 60, 10)),
          angleWithin(body, "clavicle_L.prot", -28, -10, 40),
          angleWithin(body, "clavicle_R.prot", -28, -10, 40),
          within(({ frame }) => anchorPoint(body, frame, "chestFront").y - PLATFORM_Y, 0.02, 0.035, 300),
        ],
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => -anchorPoint(body, frame, "chestFront").y,
      ground: "toe_L",
      grips: "flat-floor",
      // Added load is a plate across the upper back.
      loads: [{ anchor: "upperBack", share: 1, grip: "rest" }],
      support: {
        kind: "planted",
        contacts: SIDES.flatMap((side) => [palmContact(side), footContact(side)]),
      },
      required: [
        { label: "Left palm", anchor: "palm_L", surfaceY: PLATFORM_Y + 0.01 },
        { label: "Right palm", anchor: "palm_R", surfaceY: PLATFORM_Y + 0.01 },
        { label: "Left toes", anchor: "toe_L", surfaceY: 0 },
        { label: "Right toes", anchor: "toe_R", surfaceY: 0 },
      ],
      checks: [
        elbowsStraight,
        checkControlledLowering("Lower yourself under control.", "toStart"),
        chestToPlatform,
        elbowFlare,
        legsStraight,
        straightLine,
        shouldersDown,
        bladesTogether,
        checkNeutralNeck("Keep your head in line with your spine."),
        checkFlatBack("Brace your abs and glutes so your hips neither sag nor pike.", 8),
      ],
      // Three-quarter, a little above: the body line and the depth, and the elbows' flare the side view hid.
      cameraHint: { view: "Angle", azimuthDeg: -60, elevationDeg: 22, zoom: 1.1 },
    };
  },
});
