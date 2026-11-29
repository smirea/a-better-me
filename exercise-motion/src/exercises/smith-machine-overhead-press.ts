import { Vector3 } from "three";
import { anchorPoint, SIDES, worldPoint, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { holdGrasp } from "../grasp";
import { deg } from "../math";
import { adjustableBenchMachine } from "../machines";
import { checkFeetPlanted, plantBothFeet, POSTURE_HINTS, restBackOnPad } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, restOnPlane, within, type Goal } from "../solver";
import { gripWidthCheck } from "./_form";
import { checkControlledLowering } from "./_tempo";
import { alongBar, barCentre, barGrasp, barNear, smithCarriage } from "./_smith";

const LOAD_KG = 40;
/** The rails' plane, just in front of the face of a lifter sitting back against the upright backrest. */
const RAIL_Z = 0.27;
/** Index fingers just outside the shoulders. */
const GRIP = 0.27;
const STANCE_X = 0.22;
const HEEL_Z = 0.5;
const BAR_R = 0.0145;
const BOTTOM_BAR = 1.08;
/** How far up the backrest the sacrum sits: hips fully back on the seat. */
const SACRUM_ALONG = 0.15;

/** The safety stops sit just under the bar's lowest point, at the upper chest. */
const machine = smithCarriage({ pos: [0, 0, RAIL_Z], safetyY: BOTTOM_BAR - 0.06 });
/**
 * The catalog's 90° backrest. The seat stays flat: tilted up at the front,
 * as the bench sets it by default once the back is raised, it pressed into the thighs of a lifter sitting upright.
 */
const bench = adjustableBenchMachine({ backAngleDeg: 90, seatTiltDeg: 0 });

/** The top of the chest, just under the collarbones, in the thorax's frame. */
const UPPER_CHEST = new Vector3(0, 0.245, 0.13);

/** How far the bar's shaft sits off the upper chest, in metres: zero is touching. */
function offChest(body: Body, frame: Frame, bar: Vector3): number {
  return bar.distanceTo(worldPoint(frame, body.index.thoracic, UPPER_CHEST)) - BAR_R;
}

/** How far each forearm leans off plumb under the bar, front to back, in degrees; positive puts the elbow in front. */
function forearmLean(body: Body, frame: Frame, side: Side): number {
  const elbow = frame.pos[body.index[`elbow_${side}`]];
  const wrist = frame.pos[body.index[`wrist_${side}`]];
  return deg(Math.atan2(elbow.z - wrist.z, wrist.y - elbow.y));
}

/**
 * Where the upper arm points seen from above, in degrees: 0° fully flared straight out to the side, 90° fully tucked
 * straight ahead.
 */
function elbowTuck(body: Body, frame: Frame, side: Side): number {
  const shoulder = frame.pos[body.index[`shoulder_${side}`]];
  const elbow = frame.pos[body.index[`elbow_${side}`]];
  return deg(Math.atan2(Math.max(0, elbow.z - shoulder.z), Math.abs(elbow.x - shoulder.x)));
}

const checks = (body: Body): FormCheck[] => [
  {
    id: "lockout",
    label: "Elbows straighten overhead",
    cue: "Reverse the movement by pressing the bar up overhead until your elbows are fully straightened.",
    evaluate: ({ angles, top }) => {
      const elbow = Math.max(...SIDES.map((side) => deg(angles[top][`elbow_${side}.flex`])));
      return { pass: elbow <= 12, measured: `elbows ${elbow.toFixed(0)}° bent at the top` };
    },
  },
  {
    id: "upper-chest",
    label: "Bar comes down near the upper chest",
    cue: "Lower the bar in a controlled manner until you are able to tap near your upper chest lightly with the bar, or until you have fully moved through your available shoulder range of motion.",
    evaluate: (context) => {
      const gap = offChest(body, context.frames[context.bottom], barCentre(context, context.bottom)) * 100;
      return { pass: gap >= -0.5 && gap <= 5, measured: `bar ${gap.toFixed(1)} cm off the upper chest at the bottom` };
    },
  },
  {
    id: "elbows-under-bar",
    label: "Elbows stay under the bar",
    cue: "Keep your elbows mostly stacked under the bar rather than meaningfully tracking in front of the bar or behind. However, you can allow your elbows to track slightly forward in front of the bar at the bottom of the rep if that feels natural and comfortable to you.",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) => Math.max(...SIDES.map((side) => Math.max(-forearmLean(body, frame, side), forearmLean(body, frame, side) - 10))),
        12,
        "° of forearm lean off the bar",
      ),
  },
  {
    id: "elbow-angle",
    label: "Elbows neither flared nor tucked",
    cue: "Your elbows should neither be fully flared, such that they are pointing completely out to your sides, nor should they be fully tucked, such that they are pointing directly forward.",
    evaluate: ({ frames, bottom }) => {
      const tuck = SIDES.map((side) => elbowTuck(body, frames[bottom], side));
      return {
        pass: tuck.every((t) => t >= 10 && t <= 75),
        measured: `upper arms ${tuck.map((t) => t.toFixed(0)).join("° and ")}° forward of straight out at the bottom`,
      };
    },
  },
  {
    id: "seated-back",
    label: "Buttocks, back and head stay on the bench",
    cue: "After loading the bar with your intended weight, sit down with your buttocks, back, and head in contact with the bench.",
    evaluate: (context) => {
      const back = bench.surfaces!.back;
      const origin = new Vector3(...back.origin);
      const normal = new Vector3(...back.normal);
      return everyFrame(
        context,
        (frame) =>
          Math.max(...["sacrum", "upperBack", "occiput"].map((name) => anchorPoint(body, frame, name).sub(origin).dot(normal))) * 100,
        2,
        " cm off the backrest",
      );
    },
  },
  {
    id: "hips-stay-back",
    label: "Hips stay back on the seat",
    cue: "Keep your buttocks pressed up against the bench as you avoid scooting your hips forward or excessively arching your lower back.",
    evaluate: (context) => {
      let lo = Infinity;
      let hi = -Infinity;
      for (const frame of context.frames) {
        const z = anchorPoint(body, frame, "sacrum").z;
        lo = Math.min(lo, z);
        hi = Math.max(hi, z);
      }
      return { pass: hi - lo <= 0.01, measured: `hips move ${((hi - lo) * 100).toFixed(1)} cm along the seat` };
    },
  },
  {
    id: "wrists-stacked",
    label: "Wrists stacked over the forearms",
    cue: "Reach up and firmly grasp the bar with your hands slightly outside shoulder width as your palms are facing forward.",
    evaluate: (context) =>
      everyFrame(
        context,
        (_frame, angles) => Math.max(...SIDES.map((side) => -deg(angles[`wrist_${side}.flex`]))),
        35,
        "° of wrist extension",
      ),
  },
  gripWidthCheck("Situating your index fingers directly outside the outer aspects of your shoulders is generally an effective approach", 1.15, 1.5),
  checkControlledLowering("You do not have to perform an extremely slow lowering phase, but you should actively control the bar the entire way down.", "toStart"),
  checkFeetPlanted("Firmly place your feet flat on the ground approximately shoulder-width apart with your knees bent."),
];

const seated = POSTURE_HINTS.seated;

/** Keeps the bar's shaft out of the face and chest on its way down. */
function barClearOfBody(body: Body, weight: number): Goal {
  const bar = new Vector3();
  return ({ frame, q, push }) => {
    bar.set(0, q[body.dofCount], RAIL_Z);
    push(weight * Math.min(0, offChest(body, frame, bar)));
    push(weight * Math.min(0, RAIL_Z - BAR_R - 0.015 - anchorPoint(body, frame, "forehead").z));
  };
}

export const spec = composeExercise({
  id: "smith-machine-overhead-press",
  catalogId: "24f5c6f170d88077beffc838033a5eea",
  name: "Smith Machine Overhead Press",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  machines: [machine, bench],
  setup(body, ctx) {
    const back = bench.surfaces!.back;
    const seat = bench.surfaces!.seat;
    const grasps = [barGrasp(machine, "L", "press"), barGrasp(machine, "R", "press")];
    const sit = {
      ...seated,
      "root.y": seat.origin[1] + 0.09,
      "root.z": back.origin[2] + 0.12,
      "root.pitch": -4,
      "hip.flex": 84,
      "knee.flex": 80,
      "lumbar.flex": -6,
      "thoracic.flex": -4,
      "neck.flex": -4,
      "clavicle.prot": 0,
      "forearm.pron": 80,
      "wrist.flex": -15,
      "wrist.dev": 0,
    };
    return {
      hints: {
        start: { ...sit, "clavicle.elev": 20, "shoulder.elev": 160, "shoulder.plane": 45, "shoulder.twist": -40, "elbow.flex": 8 },
        end: { ...sit, "clavicle.elev": 4, "shoulder.elev": 85, "shoulder.plane": 35, "shoulder.twist": -60, "elbow.flex": 115 },
      },
      extras: 1,
      extraStart: [1.6],
      goals: [
        ...restBackOnPad(body, back, { sacrumAlong: SACRUM_ALONG, weight: 200 }),
        restOnPlane(body, "pelvisBottom", new Vector3(...seat.origin), new Vector3(...seat.normal), 120, 0.008),
        ...plantBothFeet(body, STANCE_X, HEEL_Z, 0.25, 0, 80),
        mirrored(body, 40),
        barClearOfBody(body, 300),
        ...SIDES.flatMap((side) => [
          ...holdGrasp(body, grasps[side === "L" ? 0 : 1], ctx.live, {
            at: alongBar(machine, side === "L" ? GRIP : -GRIP),
            style: "overhand",
            weight: 120,
          }),
          // Shoulder blades off the backrest's edge: pulled back, they pressed the upper arms into it at the bottom.
          angleWithin(body, `clavicle_${side}.prot`, -4, 10, 60),
          // Bar in the heels of the hands over the forearms, wrists bent back no more than about 30°: left to least
          // effort they folded back 73° at the bottom, the bar resting in the fingers. Held at one angle, as the dumbbell
          // presses do: free inside the range, the wrist's torque crossed zero and the forearms flickered.
          angleWithin(body, `wrist_${side}.flex`, -30, 0, 60),
          lockAngle(body, `wrist_${side}.flex`, -15, 30),
          // Elbows stacked under the bar, allowed slightly in front of it near the bottom.
          within(({ frame }) => forearmLean(body, frame, side), 0, 10, 3),
        ]),
        lockAngle(body, "lumbar.flex", -6, 40),
        lockAngle(body, "thoracic.flex", -4, 40),
        // Chin tucked back, out of the bar's way.
        lockAngle(body, "neck.flex", -4, 20),
      ],
      effort: true,
      keyGoals: {
        start: SIDES.map((side) => angleWithin(body, `elbow_${side}.flex`, 2, 8, 60)),
        // Down until the bar comes within a light tap of the upper chest, the elbows between flared and tucked.
        end: [
          ...SIDES.map((side) => within(({ frame }) => elbowTuck(body, frame, side), 25, 55, 3)),
          ({ frame, q, push }) => push(300 * (offChest(body, frame, new Vector3(0, q[body.dofCount], RAIL_Z)) - 0.01)),
          barNear(body, BOTTOM_BAR),
        ],
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => -anchorPoint(body, frame, "press_L").y,
      ground: "pelvisBottom",
      grasps,
      loads: [{ anchor: "press_L", with: "press_R", share: 1, grip: "press" }],
      // The seat and the backrest carry the trunk; the rails take any push forward or back the bar's balance leaves.
      support: { kind: "seated", rail: true, passive: ["lumbar", "thoracic", "neck", "hip", "knee", "ankle"] },
      required: [
        { label: "Seat", anchor: "pelvisBottom", part: "adjustable-bench.seat_pad" },
        { label: "Back", anchor: "upperBack", part: "adjustable-bench.back_pad" },
        { label: "Head", anchor: "occiput", part: "adjustable-bench.back_pad" },
        ...SIDES.flatMap((side) =>
          (["heel", "ballIn", "ballOut", "toe"] as const).map((part) => ({
            label: `${side === "L" ? "Left" : "Right"} ${part}`,
            anchor: `${part}_${side}`,
            surfaceY: 0,
          })),
        ),
      ],
      checks: checks(body),
      // Three-quarter from the front: side on, the rails and carriage stood in front of the arms and the bar.
      cameraHint: { view: "Angle", azimuthDeg: -30, elevationDeg: 12, zoom: 1.2 },
    };
  },
});
