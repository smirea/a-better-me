import { Vector3 } from "three";
import { anchorPoint, SIDES, worldPoint, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { PivotSpec } from "../contracts";
import type { FormCheck } from "../exercise";
import { gripCenter, holdGrasp, type Grasp } from "../grasp";
import { handOnLever, hornLoad } from "../levers";
import { deg, rad, type Vec3 } from "../math";
import { hornPlates, machineSpec, plateLoadedInclinePressMachine } from "../machines";
import { checkFeetPlanted, checkJointWithinAt, plantBothFeet, restBackOnPad, sitOnSeat } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, lockAngle, mirrored, within } from "../solver";
import { checkControlledLowering, hypertrophyTempo } from "./_tempo";

const KG = 60;
const SEAT = 0;

const still = plateLoadedInclinePressMachine({ seatOffset: SEAT });
const pivots: Record<Side, PivotSpec> = { L: still.pivots!.arm_L, R: still.pivots!.arm_R };
const bindHandles = { L: still.handles!.handle_L.pos, R: still.handles!.handle_R.pos };
const hornPoints = machineSpec("plate-loaded-incline-press").anchors.points!;
const horns = {
  L: still.pointAt(hornPoints.horn_L.pos as Vec3, hornPoints.horn_L.node),
  R: still.pointAt(hornPoints.horn_R.pos as Vec3, hornPoints.horn_R.node),
};

/** The middle and upper chest, in the thorax's frame: from mid-chest up to just under the collarbones. */
const CHEST = [new Vector3(0, 0.13, 0.15), new Vector3(0, 0.25, 0.13)];

/** The arms press by turning negatively about +X, so a pressed handle reads a negative turn. */
const press = (body: Body, grasp: Grasp) => {
  const turn = handOnLever(body, grasp, pivots[grasp.side], bindHandles[grasp.side]);
  return (frame: Frame) => -deg(turn(frame));
};

/** How far the forearm rises above level, elbow to wrist, seen from the side, in degrees. */
function forearmRise(body: Body, frame: Frame, side: Side) {
  const elbow = frame.pos[body.index[`elbow_${side}`]];
  const wrist = frame.pos[body.index[`wrist_${side}`]];
  return deg(Math.atan2(wrist.y - elbow.y, wrist.z - elbow.z));
}

/** Which way the handle travels as it is pressed, seen from the side, in degrees above level. */
function pressRise(body: Body, frame: Frame, grasp: Grasp) {
  const hand = gripCenter(body, frame, grasp.side, grasp.grip, grasp.handle.radius);
  const pivot = pivots[grasp.side].origin;
  // The handle moves square to its radius from the axle, forward and up.
  return deg(Math.atan2(hand.z - pivot[2], pivot[1] - hand.y));
}

export const spec = composeExercise({
  id: "seated-plate-loaded-machine-incline-press",
  catalogId: "1a05c6f170d88007a78cd3f390c3dcdd",
  name: "Seated Plate-Loaded Machine Incline Press",
  defaultLoadKg: KG,
  loadUnit: "total",
  machines: (body) => {
    const left = press(body, still.grasp("L", "handle_L"));
    const right = press(body, still.grasp("R", "handle_R"));
    return plateLoadedInclinePressMachine({ seatOffset: SEAT, drive: (frame) => ({ pressDegL: left(frame), pressDegR: right(frame) }) });
  },
  setup(body, ctx) {
    const machine = ctx.machine!;
    const seat = machine.surfaces!.seat;
    const back = machine.surfaces!.back;
    const backOrigin = new Vector3(...back.origin);
    const backNormal = new Vector3(...back.normal);
    const grasps = SIDES.map((side) => machine.grasp(side, `handle_${side}`));
    const pressed = press(body, grasps[0]);
    const plates = hornPlates(machine as ReturnType<typeof plateLoadedInclinePressMachine>, KG / 2);
    const offPad = (frame: Frame, anchor: string) => anchorPoint(body, frame, anchor).sub(backOrigin).dot(backNormal);
    const offLine = (frame: Frame, g: Grasp) => Math.abs(forearmRise(body, frame, g.side) - pressRise(body, frame, g));
    const checks: FormCheck[] = [
      {
        id: "handles-chest",
        label: "Handles level with the middle-to-upper chest",
        cue: "Adjust the machine’s seat to a height that situates the handles level with your middle-to-upper chest once you are seated.",
        evaluate: ({ frames, top }) => {
          const lo = worldPoint(frames[top], body.index.thoracic, CHEST[0]).y;
          const hi = worldPoint(frames[top], body.index.thoracic, CHEST[1]).y;
          const y = gripCenter(body, frames[top], grasps[0].side, grasps[0].grip, grasps[0].handle.radius).y;
          return { pass: y >= lo && y <= hi, measured: `handles at ${(y * 100).toFixed(0)} cm, middle-to-upper chest from ${(lo * 100).toFixed(0)} to ${(hi * 100).toFixed(0)} cm` };
        },
      },
      {
        id: "forearm-angle",
        label: "Forearms start at 30–45° to the floor",
        cue: "Consequently, you can initially position your elbows so that your forearms form approximately 30-45 degree angles with the ground.",
        evaluate: ({ frames, top }) => {
          const rise = Math.min(...SIDES.map((s) => forearmRise(body, frames[top], s)));
          return { pass: rise >= 25 && rise <= 50, measured: `forearms ${rise.toFixed(0)}° above level at the start` };
        },
      },
      {
        id: "forearms-on-line",
        label: "Forearms stay in line with the press",
        cue: "While keeping your forearms aligned with the angle at which you are pressing, press the handles forward and upward until you have straightened your elbows.",
        evaluate: (context) =>
          everyFrame(context, (frame) => Math.max(...grasps.map((g) => offLine(frame, g))), 20, "° between forearm and press path"),
      },
      ...SIDES.map((side) =>
        checkJointWithinAt(
          `lockout-${side}`,
          `${side === "L" ? "Left" : "Right"} elbow straightens`,
          "While keeping your forearms aligned with the angle at which you are pressing, press the handles forward and upward until you have straightened your elbows.",
          `elbow_${side}.flex`,
          "peak",
          0,
          12,
        ),
      ),
      {
        id: "blades-back",
        label: "Shoulder blades stay pulled back",
        cue: "Pull your shoulder blades back together to assume a “proud chest” posture that puffs your chest slightly up toward the ceiling. Maintain this posture throughout your set.",
        evaluate: (context) =>
          everyFrame(context, (_, a) => Math.max(...SIDES.map((s) => deg(a[`clavicle_${s}.prot`]))), -6, "° of protraction"),
      },
      {
        id: "back-on-pad",
        label: "Back stays on the pad",
        cue: "Throughout your set, continue keeping your shoulder blades pulled back together, back snugly against the back pad, and feet planted on the ground.",
        evaluate: (context) =>
          everyFrame(context, (frame) => Math.max(offPad(frame, "upperBack"), offPad(frame, "sacrum")) * 100, 1.5, " cm off the back pad"),
      },
      {
        id: "wrists-straight",
        label: "Wrists mostly straight",
        cue: "Hold the handles on top of the bases of your palms (AKA heels of your hands) with mostly straight wrists that allow for a comfortable and stable grip that you will maintain throughout your set.",
        evaluate: (context) =>
          everyFrame(context, (_, a) => Math.max(...SIDES.map((s) => Math.abs(deg(a[`wrist_${s}.flex`])))), 25, "° of wrist bend"),
      },
      checkFeetPlanted("Your feet should be flat on the ground under your bent knees."),
    ];
    const sitting = {
      "root.y": seat.origin[1] + 0.085,
      "root.z": back.origin[2] + 0.12,
      "root.pitch": -14,
      "hip.flex": 80,
      "hip.abd": 10,
      "knee.flex": 82,
      "clavicle.prot": -14,
      "forearm.pron": 75,
    };
    return {
      hints: {
        start: { ...sitting, "shoulder.elev": 60, "shoulder.plane": 0, "shoulder.twist": 30, "elbow.flex": 110 },
        end: { ...sitting, "shoulder.elev": 120, "shoulder.plane": 75, "shoulder.twist": 10, "elbow.flex": 6 },
      },
      goals: [
        ...plantBothFeet(body, 0.17, seat.origin[2] + 0.33, 0.12, 0, 80),
        ...sitOnSeat(body, seat.origin[1], back.origin[2] + 0.1, 0.008, 300),
        // The pad is tall enough to rest the head on, as the catalog asks.
        ...restBackOnPad(body, back, { sacrumAlong: null, weight: 200 }),
        ...grasps.flatMap((g) => holdGrasp(body, g, ctx.live, { style: "overhand", weight: 250, align: 16 })),
        mirrored(body, 40),
        ...SIDES.map((s) => angleWithin(body, `clavicle_${s}.prot`, -28, -8, 40)),
        ...SIDES.map((s) => angleWithin(body, `clavicle_${s}.elev`, -5, 12, 40)),
        ...SIDES.map((s) => angleWithin(body, `wrist_${s}.flex`, -22, 22, 30)),
        ...grasps.map((g) => within(({ frame }) => rad(offLine(frame, g)), 0, rad(15), 100)),
        lockAngle(body, "lumbar.flex", -4, 20),
        lockAngle(body, "thoracic.flex", -4, 20),
        lockAngle(body, "neck.flex", 0, 6),
      ],
      effort: true,
      steady: [(frame) => anchorPoint(body, frame, "upperBack").y],
      keyGoals: {
        start: SIDES.map((s) => within(({ frame }) => forearmRise(body, frame, s), 30, 45, 2)),
        end: SIDES.map((s) => lockAngle(body, `elbow_${s}.flex`, 4, 40)),
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => pressed(frame) / 57.3,
      ground: "pelvisBottom",
      grasps,
      props: plates.props,
      propState: plates.states,
      // Each arm carries half the plates on its own horn.
      loads: grasps.map((g) => hornLoad(g, 0.5, pivots[g.side], horns[g.side], bindHandles[g.side], "press")),
      support: { kind: "seated", passive: ["hip", "knee", "ankle"], contacts: [{ kind: "rest", anchors: ["upperBack"], normal: back.normal }] },
      required: [
        { label: "Seat", anchor: "pelvisBottom", part: "plate-loaded-incline-press.seat_pad" },
        { label: "Back pad", anchor: "upperBack", part: "plate-loaded-incline-press.back_pad" },
        { label: "Hips on the back pad", anchor: "sacrum", part: "plate-loaded-incline-press.back_pad" },
        { label: "Head on the back pad", anchor: "occiput", part: "plate-loaded-incline-press.back_pad" },
        ...SIDES.flatMap((side) =>
          (["heel", "ballIn"] as const).map((part) => ({ label: `${side === "L" ? "Left" : "Right"} ${part}`, anchor: `${part}_${side}`, surfaceY: 0 })),
        ),
      ],
      checks: [...checks, checkControlledLowering(
        "There is no need to perform this step extremely slowly, but you should avoid letting the machine’s weight swing your arms abruptly back in an uncontrolled fashion.",
        "toEnd",
      )],
      tempo: hypertrophyTempo("toEnd"),
      phaseLabels: ["Press", "Lockout", "Return", "Stretch"],
      cameraHint: { view: "Angle", azimuthDeg: -30, elevationDeg: 15, zoom: 0.8 },
    };
  },
});
