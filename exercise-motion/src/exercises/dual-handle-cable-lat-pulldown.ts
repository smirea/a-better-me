import { Vector3 } from "three";
import { anchorPoint, clavicleRhythm, SIDES, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import type { FormCheck } from "../exercise";
import { carryProp, graspProp } from "../grasp";
import { deg, rad, type Vec3 } from "../math";
import { cableAttachment, cableEyeAt, cableTether, dualCableLatPulldownMachine, propHandles } from "../machines";
import { plantBothFeet, sitOnSeat } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, limbAlongForce, lockAngle, mirrored, restOnPlane, within, type Goal } from "../solver";
import { controlledReturn, PULL_PHASES, PULL_TEMPO } from "./_rows";

const LOAD_KG = 50;
/** Cable from each pulley to its handle's eye with the stack on its pin: the handles hang above a seated reach. */
const REST_CABLE = 0.2;
const THIGH_PAD = -0.033;
const SEAT_Z = 0.18;

const handle = propHandles("prop-d-handle").grip;
const handles = { L: cableAttachment("handleL", "prop-d-handle"), R: cableAttachment("handleR", "prop-d-handle") };
const props = [handles.L, handles.R];
const grasps = SIDES.map((side) => graspProp(side, `handle${side}`, handle));

const torsoUp = new Vector3();
/** How far the torso leans back from upright, in degrees. */
function lean(body: Body, frame: Frame) {
  torsoUp.set(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(Math.atan2(-torsoUp.z, torsoUp.y));
}

const forearm = new Vector3();
const cable = new Vector3();
/** How far a forearm points off its cable's line, in degrees: the catalog's straight line from elbow through wrist to cable. */
function forearmOffCable(body: Body, frame: Frame, side: Side, pulley: Vec3) {
  const wrist = frame.pos[body.index[`wrist_${side}`]];
  forearm.subVectors(wrist, frame.pos[body.index[`elbow_${side}`]]);
  cable.set(pulley[0], pulley[1], pulley[2]).sub(wrist);
  return deg(forearm.angleTo(cable));
}

const elbowBelow = (body: Body, frame: Frame, side: Side) =>
  frame.pos[body.index[`shoulder_${side}`]].y - frame.pos[body.index[`elbow_${side}`]].y;
const elbowOut = (body: Body, frame: Frame, side: Side) =>
  (side === "L" ? 1 : -1) * (frame.pos[body.index[`elbow_${side}`]].x - frame.pos[body.index[`shoulder_${side}`]].x);

export const spec = composeExercise({
  id: "dual-handle-cable-lat-pulldown",
  catalogId: "30d5c6f170d880e7a00ee1e7319b720d",
  name: "Dual Handle Cable Lat Pulldown",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  machines: () =>
    dualCableLatPulldownMachine({
      thighPadOffset: THIGH_PAD,
      restCable: REST_CABLE,
      handles: (_frame, _extras, propStates) => ({ L: cableEyeAt(handles.L, propStates[0]), R: cableEyeAt(handles.R, propStates[1]) }),
    }),
  setup(body, ctx) {
    const machine = ctx.machine!;
    const seat = machine.surfaces!.seat;
    const pads = SIDES.map((side) => machine.surfaces![`thigh_pad_${side}`]);
    const pulleys = { L: machine.pulleys!.pulley_L.pos as Vec3, R: machine.pulleys!.pulley_R.pos as Vec3 };
    const cables = SIDES.map((side) =>
      cableTether(`cable_${side}`, machine as unknown as Parameters<typeof cableTether>[1], `pulley_${side}`, handles[side], props),
    );
    const pullOf = (side: Side) => (at: Vector3) => new Vector3(...pulleys[side]).sub(at).normalize();
    const checks: FormCheck[] = [
      {
        id: "lean",
        label: "Slight backward lean, held",
        cue: "Maintain the slight backward lean of your torso you adopted while setting up, rather than leaning further backward.",
        evaluate: (context) => everyFrame(context, (frame) => Math.max(0, 5 - lean(body, frame), lean(body, frame) - 18), 0, "° outside a slight backward lean"),
      },
      {
        id: "arms-up",
        label: "Arms overhead, elbows straight",
        cue: "Finish with your arms overhead and your elbows fully straightened.",
        evaluate: ({ angles, top }) => {
          const elbow = Math.max(deg(angles[top]["elbow_L.flex"]), deg(angles[top]["elbow_R.flex"]));
          return { pass: elbow <= 15, measured: `elbows ${elbow.toFixed(0)}° at the top` };
        },
      },
      {
        id: "forearms-along-cables",
        label: "Forearms in line with the cables",
        cue: "Bend your elbows to the extent that your forearms remain aligned with the cables, allowing you to draw straight lines from your elbows through your wrists to the cables.",
        evaluate: (context) =>
          everyFrame(
            context,
            (frame, angles) =>
              Math.max(...SIDES.map((s) => (deg(angles[`elbow_${s}.flex`]) < 25 ? 0 : forearmOffCable(body, frame, s, pulleys[s])))),
            20,
            "° of forearm off its cable",
          ),
      },
      {
        id: "elbows-to-sides",
        label: "Elbows finish close to the sides",
        cue: "When pulling through your full range of motion, you should finish with your elbows close to the sides of your torso.",
        evaluate: ({ frames, bottom }) => {
          const below = Math.min(...SIDES.map((s) => elbowBelow(body, frames[bottom], s))) * 100;
          const out = Math.max(...SIDES.map((s) => elbowOut(body, frames[bottom], s))) * 100;
          return { pass: below >= 8 && out <= 14, measured: `elbows ${below.toFixed(0)} cm below and ${out.toFixed(0)} cm outside the shoulders` };
        },
      },
      {
        id: "scapulae-down",
        label: "Shoulder blades pull down",
        cue: "Pull your shoulder blades down away from your ears.",
        evaluate: ({ angles, top, bottom }) => {
          const start = Math.max(deg(angles[top]["clavicle_L.elev"]), deg(angles[top]["clavicle_R.elev"]));
          const end = Math.max(deg(angles[bottom]["clavicle_L.elev"]), deg(angles[bottom]["clavicle_R.elev"]));
          return { pass: end <= start - 8, measured: `shoulder blades finish ${(start - end).toFixed(0)}° lower than at the top` };
        },
      },
      controlledReturn("There is no need to perform this step extremely slowly, but you should avoid letting the machine’s resistance yank your arms up in an uncontrolled fashion."),
    ];
    const up = {
      "root.pitch": -10,
      "hip.flex": 100,
      "hip.abd": 6,
      "knee.flex": 78,
      "lumbar.flex": -3,
      "thoracic.flex": -2,
      "clavicle.prot": -4,
      "shoulder.elev": 150,
      "shoulder.plane": 60,
      "shoulder.twist": 0,
      "elbow.flex": 6,
      "forearm.pron": 30,
      "root.y": seat.origin[1] + 0.09,
      "root.z": seat.origin[2] + SEAT_Z,
    };
    const goals: Goal[] = [
      ...plantBothFeet(body, 0.16, 0.04, 0.1, 0, 80),
      ...sitOnSeat(body, seat.origin[1], seat.origin[2] + SEAT_Z, 0.006, 400),
      ...pads.map((p, i) => restOnPlane(body, `thighFront_${SIDES[i]}`, new Vector3(...p.origin), new Vector3(...p.normal), 50, 0.004)),
      ({ frame, push }) => push(300 * rad(Math.max(0, 7 - lean(body, frame)) + Math.max(0, lean(body, frame) - 15))),
      mirrored(body, 40),
      ({ angles: a, push }) => {
        for (const side of SIDES) push(36 * (a[`clavicle_${side}.elev`] - rad(clavicleRhythm(deg(a[`shoulder_${side}.elev`])))));
      },
      ...SIDES.flatMap((side) => [
        limbAlongForce(body, `elbow_${side}`, `grip_${side}`, pullOf(side), 30),
        angleWithin(body, `wrist_${side}.flex`, -15, 15, 60),
        angleWithin(body, `wrist_${side}.dev`, -15, 15, 60),
        angleWithin(body, `forearm_${side}.pron`, 0, 70, 40),
      ]),
      lockAngle(body, "lumbar.flex", -3, 20),
      lockAngle(body, "thoracic.flex", -3, 20),
      lockAngle(body, "neck.flex", 0, 6),
      ...SIDES.map((s) => lockAngle(body, `knee_${s}.flex`, 78, 10)),
    ];
    return {
      hints: {
        start: up,
        end: { ...up, "clavicle.elev": 2, "shoulder.elev": 30, "shoulder.plane": 20, "elbow.flex": 120, "forearm.pron": 10 },
      },
      goals,
      effort: true,
      steady: [(frame) => lean(body, frame)],
      keyGoals: {
        start: SIDES.map((s) => lockAngle(body, `elbow_${s}.flex`, 5, 40)),
        end: SIDES.flatMap((s) => [
          within(({ frame }) => elbowBelow(body, frame, s), 0.1, 0.2, 300),
          within(({ frame }) => elbowOut(body, frame, s), -0.02, 0.1, 200),
        ]),
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => -anchorPoint(body, frame, "grip_L").y,
      ground: "pelvisBottom",
      props,
      propState: (frame) => SIDES.map((side, i) => carryProp(body, frame, props[i], [grasps[i]], { toward: pulleys[side] })),
      grasps,
      tethers: cables.map((c) => c.def),
      tetherState: (frame, extras, propStates) => cables.map((c) => c.state(frame, extras, propStates)),
      loads: SIDES.map((side) => ({ anchor: `grip_${side}`, share: 0.5, grip: "hang" as const, pulley: pulleys[side], rest: REST_CABLE })),
      support: { kind: "seated", passive: ["hip", "knee", "ankle"] },
      required: [
        { label: "Seat", anchor: "pelvisBottom", part: "dual-cable-lat-pulldown.seat_pad" },
        { label: "Left thigh", anchor: "thighFront_L", prop: "dual-cable-lat-pulldown.thigh_pad" },
        { label: "Right thigh", anchor: "thighFront_R", prop: "dual-cable-lat-pulldown.thigh_pad" },
        ...SIDES.flatMap((side) =>
          (["heel", "ballIn"] as const).map((part) => ({ label: `${side === "L" ? "Left" : "Right"} ${part}`, anchor: `${part}_${side}`, surfaceY: 0 })),
        ),
      ],
      checks,
      tempo: PULL_TEMPO,
      phaseLabels: PULL_PHASES,
      cameraHint: { view: "Back", azimuthDeg: -145, elevationDeg: 12 },
    };
  },
});
