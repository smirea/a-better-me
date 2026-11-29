import { Vector3 } from "three";
import { anchorPoint, SIDES, worldPoint, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { gripCenter, holdGrasp, type Grasp } from "../grasp";
import { handOnLever, leverLoad } from "../levers";
import { deg } from "../math";
import { chestPressMachine } from "../machines";
import { checkFeetPlanted, checkJointWithinAt, checkNeutralNeck, plantBothFeet, restBackOnPad } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, restOnPlane, within } from "../solver";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

const LOAD_KG = 70;
/** The seat raised so the handles meet the lower half of the chest. */
const SEAT = 0.04;
/**
 * What each handle carries of the selected stack: the stack rises 0.42 m for every radian the two arms turn
 * together (`chest-press-machine.ts`), and each handle sits 0.88 m from its axle.
 */
const SHARE = 0.42 / 0.88 / 2;

const still = chestPressMachine({ seatOffset: SEAT });
const pivots = { L: still.pivots!.arm_L, R: still.pivots!.arm_R };
const bindHandles = { L: still.handles!.handle_L.pos, R: still.handles!.handle_R.pos };

/** The lower half of the chest, in the thorax's frame: from the bottom of the breastbone up to mid-chest. */
const LOWER_CHEST = [new Vector3(0, 0.06, 0.15), new Vector3(0, 0.17, 0.15)];

function chestBand(body: Body, frame: Frame) {
  const lo = worldPoint(frame, body.index.thoracic, LOWER_CHEST[0]).y;
  const hi = worldPoint(frame, body.index.thoracic, LOWER_CHEST[1]).y;
  return [lo, hi];
}

/** How far the elbow sits above (+) or below the handle it holds, in metres. */
function elbowOverHandle(body: Body, frame: Frame, grasp: Grasp) {
  const handle = gripCenter(body, frame, grasp.side, grasp.grip, grasp.handle.radius);
  return frame.pos[body.index[`elbow_${grasp.side}`]].y - handle.y;
}

export const spec = composeExercise({
  id: "pin-loaded-machine-chest-press",
  catalogId: "1a05c6f170d8807cbae8c6f25fc1a3be",
  name: "Pin-Loaded Machine Chest Press",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  machines: (body) => {
    const grasps = { L: still.grasp("L", "handle_L"), R: still.grasp("R", "handle_R") };
    const turn = (side: Side) => handOnLever(body, grasps[side], pivots[side], bindHandles[side]);
    const left = turn("L");
    const right = turn("R");
    // The arms turn negatively about +X to press, so a hand that has carried its handle forward reads a negative turn.
    return chestPressMachine({ seatOffset: SEAT, drive: (frame) => ({ pressDegL: -deg(left(frame)), pressDegR: -deg(right(frame)) }) });
  },
  setup(body, ctx) {
    const machine = ctx.machine!;
    const seat = machine.surfaces!.seat;
    const back = machine.surfaces!.back;
    const grasps = SIDES.map((side) => machine.grasp(side, `handle_${side}`));
    const checks: FormCheck[] = [
      {
        id: "handles-lower-chest",
        label: "Handles level with the lower half of the chest",
        cue: "Adjust the machine’s seat to a height that situates the handles level with the lower half of your chest once you are seated.",
        evaluate: ({ frames, top }) => {
          const [lo, hi] = chestBand(body, frames[top]);
          const y = grasps.map((g) => gripCenter(body, frames[top], g.side, g.grip, g.handle.radius).y);
          const worst = Math.max(...y.map((v) => Math.max(lo - v, v - hi, 0)));
          return {
            pass: worst === 0,
            measured: `handles at ${(y[0] * 100).toFixed(0)} cm, lower chest from ${(lo * 100).toFixed(0)} to ${(hi * 100).toFixed(0)} cm`,
          };
        },
      },
      {
        id: "elbows-level",
        label: "Elbows stay level with the handles",
        cue: "While motion simultaneously occurs at your shoulders and elbows, your elbows should remain level with your wrists and the handles when viewed from the side.",
        evaluate: (context) =>
          everyFrame(context, (frame) => Math.max(...grasps.map((g) => Math.abs(elbowOverHandle(body, frame, g)))) * 100, 7, " cm between elbow and handle height"),
      },
      {
        id: "wrists-straight",
        label: "Wrists mostly straight",
        cue: "Hold the handles on top of the bases of your palms (AKA heels of your hands) with mostly straight wrists that allow for a comfortable and stable grip that you will maintain throughout your set.",
        evaluate: (context) =>
          everyFrame(context, (_, a) => Math.max(...SIDES.map((s) => Math.abs(deg(a[`wrist_${s}.flex`])))), 25, "° of wrist bend"),
      },
      {
        id: "blades-back",
        label: "Shoulder blades stay pulled back",
        cue: "Pull your shoulder blades back together to assume a “proud chest” posture that puffs your chest slightly up toward the ceiling. Maintain this posture throughout your set.",
        evaluate: (context) =>
          everyFrame(context, (_, a) => Math.max(...SIDES.map((s) => deg(a[`clavicle_${s}.prot`]))), -6, "° of protraction"),
      },
      ...SIDES.map((side) =>
        checkJointWithinAt(
          `lockout-${side}`,
          `${side === "L" ? "Left" : "Right"} elbow straightens`,
          "Press the handles forward until you have straightened your elbows.",
          `elbow_${side}.flex`,
          "peak",
          0,
          12,
        ),
      ),
      {
        id: "elbows-back",
        label: "Elbows start behind the torso",
        cue: "The ideal setting should allow your elbows to start as far behind your torso as is comfortable for your shoulders while keeping your elbows level with the handles.",
        evaluate: ({ angles, top }) => {
          const plane = Math.max(...SIDES.map((s) => deg(angles[top][`shoulder_${s}.plane`])));
          return { pass: plane <= 0, measured: `upper arms ${(-plane).toFixed(0)}° behind the chest at the start` };
        },
      },
      checkFeetPlanted("Your feet should be flat on the ground."),
      checkNeutralNeck(
        "You can optionally rest your head against the back pad if it is tall enough, or you can simply keep your neck near a neutral position, like when you are normally looking straight ahead.",
      ),
    ];
    return {
      hints: {
        start: {
          "root.y": seat.origin[1] + 0.085,
          "root.z": seat.origin[2] - 0.12,
          "root.pitch": -6,
          "hip.flex": 84,
          "hip.abd": 10,
          "knee.flex": 80,
          "ankle.dorsi": 4,
          "clavicle.prot": -14,
          "shoulder.elev": 80,
          "shoulder.plane": -8,
          "shoulder.twist": 40,
          "elbow.flex": 100,
          "forearm.pron": 80,
        },
        end: {
          "root.y": seat.origin[1] + 0.085,
          "root.z": seat.origin[2] - 0.12,
          "root.pitch": -6,
          "hip.flex": 84,
          "hip.abd": 10,
          "knee.flex": 80,
          "ankle.dorsi": 4,
          "clavicle.prot": -8,
          "shoulder.elev": 82,
          "shoulder.plane": 75,
          "shoulder.twist": 20,
          "elbow.flex": 6,
          "forearm.pron": 80,
        },
      },
      goals: [
        ...plantBothFeet(body, 0.16, seat.origin[2] + 0.3, 0.1, 0, 80),
        restOnPlane(body, "pelvisBottom", new Vector3(...seat.origin), new Vector3(...seat.normal), 300, 0.008),
        ...restBackOnPad(body, back, { sacrumAlong: null, occiputAlong: null, weight: 200 }),
        // Hands toward the inner end of each grip, clear of the neutral grip that hangs behind its outer end.
        ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { style: "overhand", weight: 150, align: 16, at: g.side === "L" ? -0.04 : 0.04 })),
        mirrored(body, 40),
        ...SIDES.map((s) => angleWithin(body, `clavicle_${s}.prot`, -28, -8, 40)),
        ...SIDES.map((s) => angleWithin(body, `clavicle_${s}.elev`, -5, 12, 40)),
        ...SIDES.map((s) => within(({ frame }) => elbowOverHandle(body, frame, grasps[s === "L" ? 0 : 1]), -0.05, 0.05, 200)),
        ...SIDES.map((s) => angleWithin(body, `wrist_${s}.flex`, -22, 22, 30)),
        lockAngle(body, "lumbar.flex", -4, 20),
        lockAngle(body, "thoracic.flex", -4, 20),
        lockAngle(body, "neck.flex", 0, 6),
      ],
      effort: true,
      keyGoals: {
        start: SIDES.map((s) => angleWithin(body, `shoulder_${s}.plane`, -8, -1, 40)),
        end: SIDES.map((s) => lockAngle(body, `elbow_${s}.flex`, 4, 40)),
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => anchorPoint(body, frame, "press_L").z,
      ground: "pelvisBottom",
      grasps,
      loads: grasps.map((g) => leverLoad(g, SHARE, pivots[g.side], 1, "press")),
      // The backrest takes the push the handles put back through the arms, as a seat takes the pelvis.
      support: { kind: "seated", passive: ["hip", "knee", "ankle"], contacts: [{ kind: "rest", anchors: ["upperBack"], normal: back.normal }] },
      required: [
        { label: "Seat", anchor: "pelvisBottom", part: "chest-press-machine.seat_pad" },
        { label: "Back pad", anchor: "upperBack", part: "chest-press-machine.back_pad" },
        ...SIDES.flatMap((side) =>
          (["heel", "ballIn"] as const).map((part) => ({
            label: `${side === "L" ? "Left" : "Right"} ${part}`,
            anchor: `${part}_${side}`,
            surfaceY: 0,
          })),
        ),
      ],
      checks: [...checks, checkControlledLowering(
        "Reverse the movement by allowing the handles to move backward in a controlled manner toward the starting position.",
        "toEnd",
      )],
      tempo: hypertrophyTempo("toEnd"),
      phaseLabels: ["Press", "Lockout", "Return", "Stretch"],
      cameraHint: { view: "Angle", azimuthDeg: -25, elevationDeg: 28 },
    };
  },
});
