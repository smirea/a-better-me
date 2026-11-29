import { Vector3 } from "three";
import { anchorPoint, SIDES, worldPoint, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { CheckContext, FormCheck } from "../exercise";
import { holdGrasp } from "../grasp";
import { deg } from "../math";
import { adjustableBenchMachine } from "../machines";
import { checkFeetPlanted, plantBothFeet, POSTURE_HINTS, restBackOnPad } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, within, type Goal } from "../solver";
import { gripWidthCheck } from "./_form";
import { checkControlledLowering } from "./_tempo";
import { alongBar, barCentre, barGrasp, barNear, smithCarriage } from "./_smith";

const LOAD_KG = 60;
/** The rails' plane, over the lower chest of a lifter lying with his hips just onto the backrest. */
const RAIL_Z = -0.33;
/** About one and a half times shoulder width. */
const GRIP = 0.3;
const STANCE_X = 0.27;
const HEEL_Z = 0.38;
const BOTTOM_BAR = 0.7;
const BAR_R = 0.0145;
/** Where the sacrum rests along the bench from the seat's edge: the lower chest then lies under the bar. */
const SACRUM_ALONG = 0.075;

/**
 * Turned round so the floor beam across the machine's back runs under the middle of the bench, clear of the bench's
 * feet; with vertical rails the press is the same either way. The safeties sit just under the bar's lowest point.
 */
const machine = smithCarriage({ pos: [0, 0, RAIL_Z], yawDeg: 180, safetyY: BOTTOM_BAR - 0.06 });
const bench = adjustableBenchMachine({ backAngleDeg: 0 });

/** The front of the lower ribcage, at the bottom of the breastbone, in the thorax's frame. */
const LOWER_CHEST = new Vector3(0, 0.06, 0.14);

/** How far the bar's shaft sits off the lower chest, in metres: zero is touching. */
function offChest(body: Body, frame: Frame, bar: Vector3): number {
  return bar.distanceTo(worldPoint(frame, body.index.thoracic, LOWER_CHEST)) - BAR_R;
}

/** Angle between the upper arm and the torso, viewed from above. 0° is tucked along the body, 90° is a T. */
function elbowFlareDeg(body: Body, frame: Frame, side: Side): number {
  const shoulder = frame.pos[body.index[`shoulder_${side}`]];
  const elbow = frame.pos[body.index[`elbow_${side}`]];
  const hip = frame.pos[body.index[`hip_${side}`]];
  const ax = elbow.x - shoulder.x;
  const az = elbow.z - shoulder.z;
  const tx = hip.x - shoulder.x;
  const tz = hip.z - shoulder.z;
  const cos = (ax * tx + az * tz) / (Math.hypot(ax, az) * Math.hypot(tx, tz));
  return deg(Math.acos(Math.min(1, Math.max(-1, cos))));
}

/** How far the elbow sits off plumb under the wrist, seen from the side, in degrees of forearm lean. */
function forearmLean(body: Body, frame: Frame, side: Side): number {
  const elbow = frame.pos[body.index[`elbow_${side}`]];
  const wrist = frame.pos[body.index[`wrist_${side}`]];
  return deg(Math.atan2(Math.abs(wrist.z - elbow.z), wrist.y - elbow.y));
}

const barAt = (context: CheckContext, index: number) => barCentre(context, index);

const checks = (body: Body): FormCheck[] => [
  gripWidthCheck("Firmly grasp the bar with your palms facing forward (resulting in an overhand grip) with your hands moderately outside shoulder width.", 1.4, 1.6),
  checkControlledLowering("Lower the bar toward your lower chest in a controlled manner", "toStart"),
  {
    id: "touch-lower-chest",
    label: "Bar taps the lower chest",
    cue: "Lower the bar toward your lower chest in a controlled manner by progressively bending your elbows and allowing them to flare out moderately away from each other while descending until you are able to tap your lower chest lightly with the bar.",
    evaluate: (context) => {
      const gap = offChest(body, context.frames[context.bottom], barAt(context, context.bottom)) * 100;
      return { pass: gap >= -0.5 && gap <= 2, measured: `bar ${gap.toFixed(1)} cm off the lower chest at the bottom` };
    },
  },
  {
    id: "elbow-flare",
    label: "Elbows flare moderately",
    cue: "Near the bottom of the rep, the proper balance should result in your upper arms forming approximately 45-75-degree angles with your torso",
    evaluate: ({ frames, bottom }) => {
      const flare = SIDES.map((side) => elbowFlareDeg(body, frames[bottom], side));
      return {
        pass: flare.every((f) => f >= 45 && f <= 75),
        measured: `upper arms ${flare.map((f) => f.toFixed(0)).join("° and ")}° from the torso at the bottom`,
      };
    },
  },
  {
    id: "forearms-vertical",
    label: "Forearms stay near vertical",
    cue: "While motion simultaneously occurs at your shoulders and elbows, strive to keep your elbows stacked underneath your mostly straight wrists as your forearms remain close to vertical throughout the set.",
    evaluate: (context) =>
      everyFrame(context, (frame) => Math.max(...SIDES.map((side) => forearmLean(body, frame, side))), 20, "° of forearm lean"),
  },
  {
    id: "lockout",
    label: "Elbows straighten at the top",
    cue: "Reverse the movement by pressing the bar up until you have fully straightened your elbows.",
    evaluate: ({ angles, top }) => {
      const elbow = Math.max(...SIDES.map((side) => deg(angles[top][`elbow_${side}.flex`])));
      return { pass: elbow <= 12, measured: `elbows ${elbow.toFixed(0)}° bent at the top` };
    },
  },
  {
    id: "straight-wrists",
    label: "Wrists stay reasonably straight",
    cue: "Let the bar sit on top of the bases of your palms (AKA heels of your hands) with reasonably straight wrists.",
    evaluate: (context) =>
      everyFrame(
        context,
        (_frame, angles) => Math.max(...SIDES.map((side) => Math.abs(deg(angles[`wrist_${side}.flex`])))),
        30,
        "° of wrist bend",
      ),
  },
  {
    id: "shoulder-blades-back",
    label: "Shoulder blades stay pulled back",
    cue: "assume a “proud chest” posture that puffs your chest slightly up toward the ceiling by tightly pulling your shoulder blades back together. Maintain this chest position throughout your set.",
    evaluate: (context) =>
      everyFrame(
        context,
        (_frame, angles) => Math.max(...SIDES.map((side) => deg(angles[`clavicle_${side}.prot`]))),
        -8,
        "° of shoulder-blade protraction",
      ),
  },
  {
    id: "five-points",
    label: "Head, upper back and buttocks stay on the bench",
    cue: "From this starting position, your feet should be firmly dug into the ground, while your buttocks, upper back, and head are firmly planted on the bench. Maintain these five points of contact throughout your whole set to maximize your stability and performance.",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) => Math.max(...["occiput", "upperBack", "sacrum"].map((name) => anchorPoint(body, frame, name).y - 0.445)) * 100,
        2,
        " cm off the bench",
      ),
  },
  checkFeetPlanted("Drive your feet into the ground and squeeze your glutes."),
];

const supine = POSTURE_HINTS.supineFlat;

/** Keeps the bar's shaft out of the chest: it can touch it and never pass into it. */
function barClearOfChest(body: Body, weight: number): Goal {
  const bar = new Vector3();
  return ({ frame, q, push }) => {
    bar.set(0, q[body.dofCount], RAIL_Z);
    push(weight * Math.min(0, offChest(body, frame, bar)));
  };
}

export const spec = composeExercise({
  id: "smith-machine-bench-press",
  catalogId: "1a05c6f170d88058a3a0c07e098a9605",
  name: "Smith Machine Bench Press",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  machines: [machine, bench],
  setup(body, ctx) {
    const back = bench.surfaces!.back;
    const grasps = [barGrasp(machine, "L", "press"), barGrasp(machine, "R", "press")];
    const arms = {
      "clavicle.prot": -14,
      "clavicle.elev": 0,
      "shoulder.elev": 78,
      "shoulder.plane": 30,
      "shoulder.twist": -10,
      "forearm.pron": 80,
      "wrist.flex": -15,
      "wrist.dev": 0,
    };
    const lying = { ...supine, "root.y": 0.545, "root.z": -0.02, "knee.flex": 85, "hip.flex": 6, ...arms };
    return {
      hints: {
        start: { ...lying, "elbow.flex": 8 },
        end: { ...lying, "shoulder.elev": 60, "shoulder.plane": 0, "shoulder.twist": 40, "elbow.flex": 95 },
      },
      extras: 1,
      extraStart: [1.1],
      goals: [
        ...restBackOnPad(body, back, { sacrumAlong: SACRUM_ALONG, weight: 200 }),
        ...plantBothFeet(body, STANCE_X, HEEL_Z, 0.35, 0, 80),
        mirrored(body, 40),
        barClearOfChest(body, 300),
        ...SIDES.flatMap((side) => [
          ...holdGrasp(body, grasps[side === "L" ? 0 : 1], ctx.live, {
            at: alongBar(machine, side === "L" ? GRIP : -GRIP),
            style: "overhand",
            weight: 120,
          }),
          // Shoulder blades pulled back together and held there ("maintain this chest position throughout your set"),
          // set low rather than shrugged toward the head. Free to move, they pulled further back mid-rep and sank the
          // shoulders into the pad.
          angleWithin(body, `clavicle_${side}.prot`, -14, -11, 60),
          angleWithin(body, `clavicle_${side}.elev`, -8, 0, 60),
          angleWithin(body, `wrist_${side}.flex`, -25, 5, 30),
          // Elbows stacked under the wrists, the forearms close to vertical.
          within(({ frame }) => forearmLean(body, frame, side), 0, 12, 3),

        ]),
        // A mild arch under a proud chest, held still through the rep so the back doesn't shuffle on the pad.
        lockAngle(body, "lumbar.flex", -10, 40),
        lockAngle(body, "thoracic.flex", -6, 40),
        lockAngle(body, "neck.flex", 8, 20),
      ],
      effort: true,
      keyGoals: {
        start: SIDES.map((side) => angleWithin(body, `elbow_${side}.flex`, 2, 8, 60)),
        // Down until the bar taps the lower chest.
        end: [
          // A light tap: the shaft just reaches the skin.
          ({ frame, q, push }) => push(300 * (offChest(body, frame, new Vector3(0, q[body.dofCount], RAIL_Z)) - 0.004)),
          barNear(body, BOTTOM_BAR),
        ],
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => -anchorPoint(body, frame, "press_L").y,
      ground: "sacrum",
      grasps,
      loads: [{ anchor: "press_L", with: "press_R", share: 1, grip: "press" }],
      // The bench carries the trunk, and the shoulder blades pulled back against it; the rails take any push along the
      // bench that the bar's own balance leaves.
      support: { kind: "lying", rail: true, passive: ["lumbar", "thoracic", "neck", "clavicle"] },
      required: [
        { label: "Upper back", anchor: "upperBack", part: "adjustable-bench.back_pad" },
        { label: "Head", anchor: "occiput", part: "adjustable-bench.back_pad" },
        { label: "Buttocks", anchor: "sacrum", part: "adjustable-bench.back_pad" },
        ...SIDES.flatMap((side) =>
          (["heel", "ballIn", "ballOut", "toe"] as const).map((part) => ({
            label: `${side === "L" ? "Left" : "Right"} ${part}`,
            anchor: `${part}_${side}`,
            surfaceY: 0,
          })),
        ),
      ],
      checks: checks(body),
      // From past the feet and above: side on, the rails and plates hid the arms and the bar's touch.
      cameraHint: { view: "Angle", azimuthDeg: -22, elevationDeg: 45, zoom: 1.2 },
    };
  },
});

