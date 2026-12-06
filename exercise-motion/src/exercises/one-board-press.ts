import { Vector3 } from "three";
import { anchorPoint, SIDES, worldPoint, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import { footContact, type FormCheck } from "../exercise";
import { carryProp, graspProp, holdGrasp } from "../grasp";
import { clamp, deg } from "../math";
import { adjustableBenchMachine, benchBoardProp, loadedBarbell, powerRackMachine, propHandles, rackHeightsFor, smallPropPoint } from "../machines";
import { PAD_RESTING, plantBothFeet, POSTURE_HINTS, restBackOnPad } from "../postures";
import { composeExercise } from "../scene";
import { gripWidthCheck } from "./_form";
import { checkControlledLowering } from "./_tempo";
import { angleWithin, lockAngle, mirrored, restOnPlane, within, type Goal } from "../solver";

const LOAD_KG = 60;
/**
 * Half the grip, between the middles of the hands: 1.52 shoulder widths, the medium grip of the studies, for
 * the instructions' "moderately outside shoulder width". It was 1.6, past the 1.5 that Green & Comfort (2007) and
 * Noteboom et al. (2024) set as where the strain on the collarbone's joint starts to climb. At exactly 1.5, least effort
 * lifted the buttocks off the seat mid-rep.
 */
const GRIP = 0.31;
const STANCE_X = 0.2;
const HEEL_Z = 0.5;
/**
 * Where the rack stands along the bench, turned so its J-hook uprights are at the head end: the hooks over the
 * lifter's mouth, and the bar's whole path toward the feet from there inside the rack, over the safeties. Facing
 * the other way, the bar would lock out over the shoulders right where the uprights stand.
 */
const RACK_Z = -0.2575;
/**
 * Underside of the shaft once the rep is solved: at lockout, then touching the chest. The J-hooks sit about 5 cm
 * under the locked-out bar, as the instructions ask, and the safeties just under its lowest point.
 */
const RACK = { hookY: rackHeightsFor(1.14, 0.685, 0.05).hookY, safetyY: rackHeightsFor(1.14, 0.725).safetyY };
/** How far the strapped-on board's chest face sits below the bar's axis: a one-board, 1.5 in (3.8 cm) thick. */
const BOARD_FACE = -smallPropPoint("prop-bench-board-1", "touch")[1];

/**
 * The lower chest: a band on the front of the ribcage from the bottom of the pecs up to the middle of the
 * breastbone, in the thorax's frame. Where in it the bar touches is the lifter's choice.
 */
const LOWER_CHEST = [new Vector3(0, 0.06, 0.142), new Vector3(0, 0.13, 0.145)];

const bar = new Vector3();
const lo = new Vector3();
const hi = new Vector3();
const out = new Vector3();

function barCentre(body: Body, frame: Frame, at = new Vector3()) {
  return anchorPoint(body, frame, "press_L", at).add(anchorPoint(body, frame, "press_R")).multiplyScalar(0.5);
}

/** The point of the lower chest under the bar, and how far the board's face sits off it along the chest's normal. */
function barOffChest(body: Body, frame: Frame): { gap: number; along: number } {
  barCentre(body, frame, bar);
  worldPoint(frame, body.index.thoracic, LOWER_CHEST[0], lo);
  worldPoint(frame, body.index.thoracic, LOWER_CHEST[1], hi);
  const span = hi.clone().sub(lo);
  const t = span.dot(bar.clone().sub(lo)) / span.lengthSq();
  out.lerpVectors(lo, hi, clamp(t, 0, 1));
  const normal = new Vector3(0, 0, 1).applyQuaternion(frame.rot[body.index.thoracic]);
  return { gap: bar.clone().sub(out).dot(normal) - BOARD_FACE, along: t };
}

/** Angle between the upper arm and the torso, seen from above the bench. 0° is tucked along the body, 90° is a T. */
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
  return deg(Math.acos(clamp((ax * tx + az * tz) / (arm * torso), -1, 1)));
}

/** How far the forearm leans off vertical seen from the side, toward the head or the feet, in degrees. */
function forearmLean(body: Body, frame: Frame, side: Side): number {
  const elbow = frame.pos[body.index[`elbow_${side}`]];
  const wrist = frame.pos[body.index[`wrist_${side}`]];
  return deg(Math.atan2(Math.abs(wrist.z - elbow.z), wrist.y - elbow.y));
}

/** How far the bar sits toward the feet from the shoulder joints, in metres. */
function barPastShoulders(body: Body, frame: Frame): number {
  const shoulders = (frame.pos[body.index.shoulder_L].z + frame.pos[body.index.shoulder_R].z) / 2;
  return barCentre(body, frame).z - shoulders;
}

/** Holds the bar's surface on the lower chest. End key only. */
function barOnLowerChest(body: Body, weight: number): Goal {
  return ({ frame, push }) => {
    const { gap, along } = barOffChest(body, frame);
    push(weight * gap);
    push(weight * (Math.max(0, -along) + Math.max(0, along - 1)) * 0.07);
  };
}

const checks: FormCheck[] = [
  gripWidthCheck("Firmly grasp the bar with your palms facing forward (resulting in an overhand grip) with your hands moderately outside shoulder width.", 1.4, 1.6),
  checkControlledLowering("Lower the bar toward your lower-to-middle chest in a controlled manner", "toStart"),
  {
    id: "lockout",
    label: "Elbows straight, bar over the shoulders",
    cue: "You should finish with your elbows fully straightened and the bar situated above your shoulders.",
    evaluate: ({ body, frames, angles, top }) => {
      const elbow = Math.max(deg(angles[top]["elbow_L.flex"]), deg(angles[top]["elbow_R.flex"]));
      const past = barPastShoulders(body, frames[top]) * 100;
      return {
        pass: elbow <= 10 && Math.abs(past) <= 6,
        measured: `elbows ${elbow.toFixed(0)}° bent, bar ${past.toFixed(1)} cm from over the shoulders at the top`,
      };
    },
  },
  {
    id: "board-taps-chest",
    label: "Board taps the lower-to-middle chest",
    cue: "Continue lowering the bar until you are able to tap the board with the bar (if you are using a wooden board) or able to tap the board attachment to your chest.",
    evaluate: ({ body, frames, bottom }) => {
      const { gap, along } = barOffChest(body, frames[bottom]);
      return {
        pass: gap <= 0.015 && gap >= -0.01 && along >= -0.15 && along <= 1.15,
        measured: `board ${(gap * 100).toFixed(1)} cm off the chest, ${(along * 100).toFixed(0)}% up the band`,
      };
    },
  },
  {
    id: "forearms-vertical",
    label: "Forearms stay near vertical",
    cue: "strive to keep your elbows stacked underneath your mostly straight wrists (when viewed from the side). This will keep your forearms close to vertical (when viewed from the side) throughout the set",
    evaluate: (context) =>
      everyFrame(
        context,
        (frame) => Math.max(...SIDES.map((side) => forearmLean(context.body, frame, side))),
        15,
        "° of forearm lean",
      ),
  },
  {
    id: "elbow-flare",
    label: "Elbows flare moderately",
    cue: "Near the bottom of the rep, the proper balance should result in your upper arms forming approximately 45-75-degree angles with your torso",
    evaluate: ({ body, frames, bottom }) => {
      const [left, right] = SIDES.map((side) => elbowFlareDeg(body, frames[bottom], side));
      return {
        pass: Math.min(left, right) >= 45 && Math.max(left, right) <= 75,
        measured: `upper arm to torso ${left.toFixed(0)}° and ${right.toFixed(0)}° at the bottom`,
      };
    },
  },
  {
    id: "bar-arcs",
    label: "Bar arcs from chest to shoulders",
    cue: "The bar will arc slightly back toward your face as you press it, so that you finish the rep with the bar over your shoulders instead of your chest.",
    evaluate: ({ body, frames, top, bottom }) => {
      const shift = (barCentre(body, frames[bottom]).z - barCentre(body, frames[top]).z) * 100;
      return { pass: shift >= 4, measured: `bar touches ${shift.toFixed(1)} cm toward the feet from where it locks out` };
    },
  },
  {
    id: "blades-back",
    label: "Shoulder blades stay pulled back",
    cue: "Continue driving your feet into the ground while keeping your buttocks firmly planted on the bench, and your shoulder blades pulled back together.",
    evaluate: (context) =>
      everyFrame(
        context,
        (_, a) => Math.max(deg(a["clavicle_L.prot"]), deg(a["clavicle_R.prot"])),
        -8,
        "° of protraction (negative is pulled back)",
      ),
  },
  {
    id: "straight-wrists",
    label: "Wrists reasonably straight",
    cue: "Let the bar sit on top of the bases of your palms (AKA heels of your hands) with reasonably straight wrists.",
    evaluate: (context) =>
      everyFrame(
        context,
        (_, a) => Math.max(-deg(a["wrist_L.flex"]), -deg(a["wrist_R.flex"])),
        30,
        "° of wrist extension",
      ),
  },
  {
    id: "feet-planted",
    label: "Feet stay planted",
    cue: "From this starting position, your feet should be firmly dug into the ground, while your buttocks, upper back, and head are firmly planted on the bench.",
    evaluate: (context) =>
      everyFrame(context, (frame) => {
        let worst = 0;
        for (const side of SIDES) {
          for (const part of ["heel", "ballIn", "ballOut", "toe"]) {
            worst = Math.max(worst, Math.abs(anchorPoint(context.body, frame, `${part}_${side}`).y));
          }
        }
        return worst * 1000;
      }, 12, " mm off the floor"),
  },
];

export const spec = composeExercise({
  id: "one-board-press",
  catalogId: "24b5c6f170d88089aa60dc0fdfa4478a",
  name: "One-Board Press",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  machines: () => [adjustableBenchMachine({ backAngleDeg: 0 }), powerRackMachine({ ...RACK, pos: [0, 0, RACK_Z], yawDeg: 180 })],
  setup(body, ctx) {
    const bench = ctx.machines[0];
    const back = bench.surfaces!.back;
    const seat = bench.surfaces!.seat;
    const handle = propHandles("prop-barbell").grip;
    const loaded = loadedBarbell("bar", LOAD_KG);
    // The board press attachment, strapped under the middle of the bar, hangs from it toward the chest.
    const board = benchBoardProp("board", 1);
    const grasps = [graspProp("L", "bar", handle, "press"), graspProp("R", "bar", handle, "press")];
    const lying = POSTURE_HINTS.supineFlat;
    const top = {
      ...lying,
      "root.y": 0.555,
      "root.z": 0.08,
      "root.pitch": -84,
      "hip.flex": 12,
      "hip.abd": 14,
      "knee.flex": 80,
      "ankle.dorsi": 6,
      "lumbar.flex": -12,
      "thoracic.flex": -6,
      "neck.flex": 6,
      "clavicle.prot": -18,
      "clavicle.elev": 0,
      "shoulder.elev": 88,
      "shoulder.plane": 80,
      "shoulder.twist": 20,
      "elbow.flex": 4,
      "forearm.pron": 80,
      "wrist.flex": -15,
      "wrist.dev": 0,
    };
    return {
      hints: {
        start: top,
        end: {
          ...top,
          "shoulder.elev": 60,
          "shoulder.plane": 30,
          "shoulder.twist": 30,
          "elbow.flex": 85,
          "wrist.flex": -20,
        },
      },
      goals: [
        // Upper back and head rest on the pad; the buttocks stay on it while the lower back arches off it.
        ...restBackOnPad(body, back, { sacrumAlong: null, occiputAlong: null, upperBackAlong: 0.55 }),
        restOnPlane(body, "occiput", new Vector3(...back.origin), new Vector3(...back.normal), 120, 0.008),
        restOnPlane(body, "pelvisBottom", new Vector3(...seat.origin), new Vector3(...seat.normal), 40, 0.006),
        ...plantBothFeet(body, STANCE_X, HEEL_Z, 0.3, 0, 120),
        ...SIDES.flatMap((side) =>
          holdGrasp(body, grasps[side === "L" ? 0 : 1], ctx.live, {
            at: side === "L" ? GRIP : -GRIP,
            style: "overhand",
            weight: 80,
            align: 6,
            wrist: 1,
          }),
        ),
        ...SIDES.flatMap((side) => [
          angleWithin(body, `clavicle_${side}.prot`, -28, -10, 40),
          angleWithin(body, `wrist_${side}.flex`, -30, 10, 40),
          within(({ frame }) => forearmLean(body, frame, side), 0, 12, 4),
        ]),
        mirrored(body, 40),
        lockAngle(body, "neck.flex", 4, 8),
      ],
      effort: true,
      keyGoals: {
        start: [
          lockAngle(body, "elbow_L.flex", 4, 60),
          lockAngle(body, "elbow_R.flex", 4, 60),
          within(({ frame }) => barPastShoulders(body, frame), -0.03, 0.03, 300),
        ],
        end: [
          barOnLowerChest(body, 300),
          // The board is 10 cm deep: touching the top of the band would put its far edge under the chin.
          within(({ frame }) => barOffChest(body, frame).along, 0, 0.35, 60),
          ...SIDES.map((side) => within(({ frame }) => elbowFlareDeg(body, frame, side), 45, 75, 2)),
        ],
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => -barCentre(body, frame).y,
      ground: "pelvisBottom",
      props: [...loaded.props, board],
      propState: (frame) => {
        const bar = carryProp(body, frame, loaded.props[0], grasps);
        return [...loaded.states(bar), { pos: bar.pos, quat: [0, 0, 0, 1] }];
      },
      grasps,
      // The backs of the shoulders rest on the pad's edges as the elbows drop beside the bench, and the board's face
      // taps the chest.
      contacts: {
        "adjustable-bench.back_pad": { upperarm_L: PAD_RESTING.upperarm_L, upperarm_R: PAD_RESTING.upperarm_R },
        "board.board": { chest: 0.01 },
      },
      loads: [{ anchor: "press_L", with: "press_R", share: 1, grip: "press" }],
      support: {
        kind: "lying",
        // The shoulder blades are pulled back and pinned between the bar's push and the pad, which carries them.
        passive: ["lumbar", "thoracic", "neck", "clavicle"],
        bars: [["press_L", "press_R"]],
        contacts: SIDES.map((side) => footContact(side)),
      },
      required: [
        { label: "Buttocks", anchor: "pelvisBottom", part: "adjustable-bench.seat_pad" },
        { label: "Upper back", anchor: "upperBack", part: "adjustable-bench.back_pad" },
        { label: "Head", anchor: "occiput", part: "adjustable-bench.back_pad" },
        ...SIDES.flatMap((side) =>
          (["heel", "ballIn", "ballOut", "toe"] as const).map((part) => ({
            label: `${side === "L" ? "Left" : "Right"} ${part}`,
            anchor: `${part}_${side}`,
            surfaceY: 0,
          })),
        ),
      ],
      checks,
      // From past the feet and above: both arms, the bar and the chest between the rack's uprights, clear of the plates.
      cameraHint: { view: "Angle", azimuthDeg: -22, elevationDeg: 45, zoom: 1.15 },
    };
  },
});
