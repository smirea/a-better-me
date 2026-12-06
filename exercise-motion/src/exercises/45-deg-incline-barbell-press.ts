import { Vector3 } from "three";
import { anchorPoint, SIDES, worldPoint, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import { footContact, type FormCheck } from "../exercise";
import { BAR_RADIUS } from "../equipment";
import { carryProp, graspProp, holdGrasp } from "../grasp";
import { clamp, deg } from "../math";
import { loadedBarbell, propHandles } from "../machines";
import { olympicInclineBenchMachine } from "../machines/olympic-incline-bench";
import { PAD_RESTING, POSTURE_HINTS } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, within, type Goal } from "../solver";
import { lieOnBench, type BenchSeat } from "./_bench";
import { gripWidthCheck } from "./_form";
import { checkControlledLowering } from "./_tempo";

const LOAD_KG = 50;
/** Half the grip between the middles of the hands: about 1.5 shoulder widths, "moderately outside shoulder width". */
const GRIP = 0.31;
const BENCH = "olympic-incline-bench";
/**
 * The cradles' height: "after fully straightening your elbows to lift the bar off the J-hooks, the bar should ideally
 * be close to 2in (5cm) above the top of the J-hooks". The locked-out bar's underside sits near 1.48 m here.
 */
const HOOK_Y = 1.43;

/** The upper chest's drawn surface: from the top of the pecs up to just under the collarbones, in the thorax's frame. */
const UPPER_CHEST = [new Vector3(0, 0.17, 0.16), new Vector3(0, 0.24, 0.145)];
/** "Tap your upper chest lightly": the bar comes to rest this far off the skin, which the soft tissue takes up. */
const TAP_GAP = 0.005;

const bar = new Vector3();
const lo = new Vector3();
const hi = new Vector3();
const out = new Vector3();

function barCentre(body: Body, frame: Frame, at = new Vector3()) {
  return anchorPoint(body, frame, "press_L", at).add(anchorPoint(body, frame, "press_R")).multiplyScalar(0.5);
}

/** The point of the upper chest nearest the bar, and how far the bar's surface sits off it along the chest's normal. */
function barOffChest(body: Body, frame: Frame): { gap: number; along: number } {
  barCentre(body, frame, bar);
  worldPoint(frame, body.index.thoracic, UPPER_CHEST[0], lo);
  worldPoint(frame, body.index.thoracic, UPPER_CHEST[1], hi);
  const span = hi.clone().sub(lo);
  const t = span.dot(bar.clone().sub(lo)) / span.lengthSq();
  out.lerpVectors(lo, hi, clamp(t, 0, 1));
  const normal = new Vector3(0, 0, 1).applyQuaternion(frame.rot[body.index.thoracic]);
  return { gap: bar.clone().sub(out).dot(normal) - BAR_RADIUS, along: t };
}

/** Angle between the upper arm and the torso seen square onto the chest: 0 tucked at the side, 90 a "T". */
function elbowFlareDeg(body: Body, frame: Frame, side: Side): number {
  const q = frame.rot[body.index.thoracic];
  const up = new Vector3(0, 1, 0).applyQuaternion(q);
  const left = new Vector3(1, 0, 0).applyQuaternion(q);
  const arm = frame.pos[body.index[`elbow_${side}`]].clone().sub(frame.pos[body.index[`shoulder_${side}`]]);
  return deg(Math.atan2((side === "L" ? 1 : -1) * arm.dot(left), -arm.dot(up)));
}

/** How far the forearm leans off vertical seen from the side, in degrees. */
function forearmLean(body: Body, frame: Frame, side: Side): number {
  const elbow = frame.pos[body.index[`elbow_${side}`]];
  const wrist = frame.pos[body.index[`wrist_${side}`]];
  return deg(Math.atan2(Math.abs(wrist.z - elbow.z), wrist.y - elbow.y));
}

/** How far the bar sits forward (toward the feet) of plumb over the shoulder joints, in metres. */
function barPastShoulders(body: Body, frame: Frame): number {
  const shoulders = (frame.pos[body.index.shoulder_L].z + frame.pos[body.index.shoulder_R].z) / 2;
  return barCentre(body, frame).z - shoulders;
}

function barOnUpperChest(body: Body, weight: number): Goal {
  return ({ frame, push }) => {
    const { gap, along } = barOffChest(body, frame);
    push(weight * (gap - TAP_GAP));
    push(weight * (Math.max(0, -along) + Math.max(0, along - 1)) * 0.07);
  };
}

const checks: FormCheck[] = [
  gripWidthCheck("Firmly grasp the bar with your palms facing forward (resulting in an overhand grip) with your hands moderately outside shoulder width.", 1.4, 1.6),
  checkControlledLowering("Lower the bar toward your upper chest in a controlled manner by progressively bending your elbows and allowing them to flare out moderately away from each other.", "toStart"),
  {
    id: "lockout",
    label: "Elbows straight, bar over the shoulders",
    cue: "Press the bar off the J-hooks by straightening your elbows, and move the bar forward away from the J-hooks until it is approximately above your shoulders.",
    evaluate: ({ body, frames, angles, top }) => {
      const elbow = Math.max(deg(angles[top]["elbow_L.flex"]), deg(angles[top]["elbow_R.flex"]));
      const past = barPastShoulders(body, frames[top]) * 100;
      return { pass: elbow <= 10 && Math.abs(past) <= 6, measured: `elbows ${elbow.toFixed(0)}° bent, bar ${past.toFixed(1)} cm from over the shoulders at the top` };
    },
  },
  {
    id: "touch-upper-chest",
    label: "Bar taps the upper chest",
    cue: "Descend until you are able to tap your upper chest lightly with the bar or until you have fully moved through your available shoulder range of motion.",
    evaluate: ({ body, frames, bottom }) => {
      const { gap, along } = barOffChest(body, frames[bottom]);
      return {
        pass: gap <= 0.015 && gap >= -0.01 && along >= -0.15 && along <= 1.15,
        measured: `bar ${(gap * 100).toFixed(1)} cm off the upper chest, ${(along * 100).toFixed(0)}% up the band`,
      };
    },
  },
  {
    id: "bar-clears-cradles",
    label: "Locked-out bar about 5 cm over the cradles",
    cue: "After fully straightening your elbows to lift the bar off the J-hooks, the bar should ideally be close to 2in (5cm) above the top of the J-hooks while keeping your shoulder blades tucked back together.",
    evaluate: ({ body, frames, top }) => {
      const above = barCentre(body, frames[top]).y - BAR_RADIUS - HOOK_Y;
      return { pass: above >= 0.02 && above <= 0.1, measured: `bar's underside ${(above * 100).toFixed(1)} cm above the cradles at lockout` };
    },
  },
  {
    id: "forearms-vertical",
    label: "Forearms stay near vertical",
    cue: "Strive to keep your elbows stacked underneath (when viewed from the side) your mostly straight wrists as your forearms remain close to vertical throughout the set.",
    evaluate: (context) => everyFrame(context, (frame) => Math.max(...SIDES.map((side) => forearmLean(context.body, frame, side))), 15, "° of forearm lean"),
  },
  {
    id: "blades-back",
    label: "Shoulder blades stay pulled back",
    cue: "Assume a “proud chest” posture that puffs your chest slightly up toward the ceiling by tightly pulling your shoulder blades back together. Maintain this chest position throughout your set.",
    evaluate: (context) => everyFrame(context, (_, a) => Math.max(deg(a["clavicle_L.prot"]), deg(a["clavicle_R.prot"])), -8, "° of protraction (negative is pulled back)"),
  },
  {
    id: "straight-wrists",
    label: "Wrists reasonably straight",
    cue: "Let the bar sit on top of the bases of your palms (AKA heels of your hands) with reasonably straight wrists.",
    evaluate: (context) => everyFrame(context, (_, a) => Math.max(-deg(a["wrist_L.flex"]), -deg(a["wrist_R.flex"])), 30, "° of wrist extension"),
  },
  {
    id: "feet-planted",
    label: "Feet stay planted",
    cue: "From this starting position, your feet should be firmly dug into the ground, while your buttocks, upper back, and head are firmly planted on the bench.",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) => Math.max(...SIDES.flatMap((side) => ["heel", "ballIn", "ballOut", "toe"].map((part) => Math.abs(anchorPoint(context.body, frame, `${part}_${side}`).y)))) * 1000,
        12,
        " mm off the floor",
      ),
  },
];

export const spec = composeExercise({
  id: "45-deg-incline-barbell-press",
  catalogId: "1a05c6f170d880198e1aceac084f30eb",
  name: "45° Incline Barbell Press",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  machines: () => olympicInclineBenchMachine({ hookY: HOOK_Y }),
  setup(body, ctx) {
    const bench = ctx.machine!;
    const seat: BenchSeat = {
      seat: bench.surfaces!.seat,
      back: bench.surfaces!.back,
      seatAlong: 0.1,
      stanceX: 0.22,
      heelZ: 0.4,
      head: true,
    };
    const handle = propHandles("prop-barbell").grip;
    const loaded = loadedBarbell("bar", LOAD_KG);
    const grasps = [graspProp("L", "bar", handle, "press"), graspProp("R", "bar", handle, "press")];
    const top = {
      ...POSTURE_HINTS.incline45,
      "root.y": seat.seat.origin[1] + 0.1,
      "root.z": seat.seat.origin[2] + 0.1,
      "root.pitch": -45,
      "hip.flex": 45,
      "hip.abd": 12,
      "knee.flex": 85,
      "lumbar.flex": -8,
      "thoracic.flex": -4,
      "neck.flex": 4,
      "clavicle.prot": -18,
      "shoulder.elev": 130,
      "shoulder.plane": 80,
      "shoulder.twist": 20,
      "elbow.flex": 4,
      "forearm.pron": 80,
      "wrist.flex": -15,
    };
    return {
      hints: {
        start: top,
        end: { ...top, "shoulder.elev": 85, "shoulder.plane": 30, "shoulder.twist": 30, "elbow.flex": 100, "wrist.flex": -20 },
      },
      goals: [
        ...lieOnBench(body, seat),
        ...SIDES.flatMap((side) =>
          holdGrasp(body, grasps[side === "L" ? 0 : 1], ctx.live, { at: side === "L" ? GRIP : -GRIP, style: "overhand", weight: 80, align: 6, wrist: 1 }),
        ),
        ...SIDES.flatMap((side) => [
          angleWithin(body, `clavicle_${side}.prot`, -28, -10, 40),
          angleWithin(body, `wrist_${side}.flex`, -24, 10, 40),
          within(({ frame }) => forearmLean(body, frame, side), 0, 12, 4),
          angleWithin(body, `ankle_${side}.inv`, -3, 3, 60),
        ]),
        mirrored(body, 40),
        lockAngle(body, "neck.flex", 4, 8),
        angleWithin(body, "lumbar.flex", -12, 0, 40),
      ],
      effort: true,
      keyGoals: {
        start: [
          lockAngle(body, "elbow_L.flex", 5, 60),
          lockAngle(body, "elbow_R.flex", 5, 60),
          within(({ frame }) => barPastShoulders(body, frame), -0.03, 0.03, 300),
        ],
        end: [barOnUpperChest(body, 300), ...SIDES.map((side) => within(({ frame }) => elbowFlareDeg(body, frame, side), 45, 75, 2))],
      },
      stiffness: { default: 0.3, root: 0.3 },
      tempo: { lower: 2.2, bottom: 0.3, raise: 2, top: 0.4 },
      progress: (frame) => -barCentre(body, frame).y,
      ground: "pelvisBottom",
      props: loaded.props,
      propState: (frame) => loaded.states(carryProp(body, frame, loaded.props[0], grasps)),
      grasps,
      contacts: { [`${BENCH}.back_pad`]: { upperarm_L: PAD_RESTING.upperarm_L, upperarm_R: PAD_RESTING.upperarm_R } },
      loads: [{ anchor: "press_L", with: "press_R", share: 1, grip: "press" }],
      support: {
        kind: "seated",
        passive: ["lumbar", "thoracic", "neck", "clavicle"],
        bars: [["press_L", "press_R"]],
        contacts: SIDES.map((side) => footContact(side)),
      },
      required: [
        { label: "Buttocks", anchor: "pelvisBottom", part: `${BENCH}.seat_pad` },
        { label: "Upper back", anchor: "upperBack", part: `${BENCH}.back_pad` },
        { label: "Head", anchor: "occiput", part: `${BENCH}.back_pad` },
        ...SIDES.flatMap((side) =>
          (["heel", "ballIn", "ballOut", "toe"] as const).map((part) => ({ label: `${side === "L" ? "Left" : "Right"} ${part}`, anchor: `${part}_${side}`, surfaceY: 0 })),
        ),
      ],
      checks,
      cameraHint: { view: "Angle", azimuthDeg: -40, elevationDeg: 25, zoom: 1.1 },
    };
  },
});
