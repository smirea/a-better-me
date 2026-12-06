import { Vector3 } from "three";
import { anchorPoint, SIDES, sideSign, type Body, type Frame, type Side } from "../body";
import { everyFrame } from "../checks";
import { pointOnPad } from "../equipment";
import type { FormCheck } from "../exercise";
import { carryProp, graspProp } from "../grasp";
import { deg, rad, type Vec3 } from "../math";
import { cableAttachment, cableEyeAt, cableTether, dualCableSeatedRowMachine, propHandles } from "../machines";
import { POSTURE_HINTS, sitOnSeat } from "../postures";
import { composeExercise } from "../scene";
import { angleWithin, keepApart, limbAlongForce, lockAngle, mirrored, plantFootFlat, within } from "../solver";
import { controlledReturn, PULL_PHASES, PULL_TEMPO } from "./_rows";

const LOAD_KG = 50;
const REST_CABLE = 0.3;
const HEEL_ALONG = 0.04;
const SEAT_Z = -0.6;

const handle = propHandles("prop-d-handle").grip;
const handles = { L: cableAttachment("handleL", "prop-d-handle"), R: cableAttachment("handleR", "prop-d-handle") };
const props = [handles.L, handles.R];
const grasps = SIDES.map((side) => graspProp(side, `handle${side}`, handle));

const up = new Vector3();
function torsoLean(body: Body, frame: Frame) {
  up.set(0, 1, 0).applyQuaternion(frame.rot[body.index.thoracic]);
  return deg(Math.atan2(-up.z, up.y));
}
/** How far an elbow sits in front of the shoulders' plane, in metres; negative is behind the torso. */
const elbowAhead = (body: Body, frame: Frame, side: Side) =>
  frame.pos[body.index[`elbow_${side}`]].z - frame.pos[body.index[`shoulder_${side}`]].z;
/** How far an elbow sits out from its shoulder, in metres, seen from above. */
const elbowOut = (body: Body, frame: Frame, side: Side) =>
  sideSign(side) * (frame.pos[body.index[`elbow_${side}`]].x - frame.pos[body.index[`shoulder_${side}`]].x);

const forearm = new Vector3();
const cable = new Vector3();
function forearmOffCable(body: Body, frame: Frame, side: Side, pulley: Vec3) {
  const wrist = frame.pos[body.index[`wrist_${side}`]];
  forearm.subVectors(wrist, frame.pos[body.index[`elbow_${side}`]]);
  cable.set(pulley[0], pulley[1], pulley[2]).sub(wrist);
  return deg(forearm.angleTo(cable));
}

export const spec = composeExercise({
  id: "seated-dual-handle-cable-row-elbows-in",
  catalogId: "33c5c6f170d88097a179d6e74e09af7b",
  name: "Seated Dual Handle Cable Row (Elbows In)",
  defaultLoadKg: LOAD_KG,
  loadUnit: "total",
  machines: () =>
    dualCableSeatedRowMachine({
      restCable: REST_CABLE,
      handles: (_frame, _extras, propStates) => ({ L: cableEyeAt(handles.L, propStates[0]), R: cableEyeAt(handles.R, propStates[1]) }),
    }),
  setup(body, ctx) {
    const m = ctx.machine!;
    const seat = m.surfaces!.seat;
    const pulleys = { L: m.pulleys!.pulley_L.pos as Vec3, R: m.pulleys!.pulley_R.pos as Vec3 };
    const cables = SIDES.map((side) => cableTether(`cable_${side}`, m as unknown as Parameters<typeof cableTether>[1], `pulley_${side}`, handles[side], props));
    const pullOf = (side: Side) => (at: Vector3) => new Vector3(...pulleys[side]).sub(at).normalize();
    const checks: FormCheck[] = [
      {
        id: "upright",
        label: "Torso upright and still",
        cue: "Movement should occur at your shoulders, shoulder blades, and elbows, but your knees, hips, and lower back should remain nearly stationary in a stable position throughout the set as you keep your torso upright.",
        evaluate: (context) => everyFrame(context, (frame) => Math.abs(torsoLean(body, frame)), 8, "° of torso lean"),
      },
      {
        id: "arms-out",
        label: "Arms fully outstretched",
        cue: "Finish with your arms fully outstretched in front of you.",
        evaluate: ({ angles, top }) => {
          const elbow = Math.max(deg(angles[top]["elbow_L.flex"]), deg(angles[top]["elbow_R.flex"]));
          return { pass: elbow <= 15, measured: `elbows bent ${elbow.toFixed(0)}° at full reach` };
        },
      },
      {
        id: "elbows-tucked",
        label: "Elbows tucked by the sides",
        cue: "Keep your elbows tucked close to your sides, rather than flaring them out away from your sides.",
        evaluate: (context) => everyFrame(context, (frame) => Math.max(...SIDES.map((s) => elbowOut(body, frame, s))) * 100, 10, " cm of elbow out from the shoulder"),
      },
      {
        id: "forearms-along-cables",
        label: "Forearms in line with the cables",
        cue: "Keep your forearms aligned with the cables, which naturally promotes the appropriate degree of elbow bend. This will let you draw a straight line from your elbows through your wrists to the cables’ pulleys.",
        evaluate: (context) =>
          everyFrame(
            context,
            (frame, angles) => Math.max(...SIDES.map((s) => (deg(angles[`elbow_${s}.flex`]) < 25 ? 0 : forearmOffCable(body, frame, s, pulleys[s])))),
            20,
            "° of forearm off its cable",
          ),
      },
      {
        id: "elbows-behind",
        label: "Elbows finish slightly behind the torso",
        cue: "Pull through your full range of motion, which will typically result in your elbows finishing slightly behind your torso.",
        evaluate: ({ frames, bottom }) => {
          const ahead = Math.max(...SIDES.map((s) => elbowAhead(body, frames[bottom], s))) * 100;
          return { pass: ahead <= 0, measured: `elbows ${(-ahead).toFixed(1)} cm behind the shoulders` };
        },
      },
      controlledReturn("While you do not have to perform this step extremely slowly, you should avoid letting the weight abruptly yank your arms forward in an uncontrolled fashion."),
    ];
    const sit = {
      ...POSTURE_HINTS.seated,
      "root.y": seat.origin[1] + 0.09,
      "root.z": SEAT_Z,
      "root.pitch": 0,
      "hip.flex": 80,
      "hip.abd": 6,
      "knee.flex": 30,
      "ankle.dorsi": -5,
      "lumbar.flex": 0,
      "thoracic.flex": 0,
      "neck.flex": 0,
    };
    const reach = { ...sit, "clavicle.prot": 15, "shoulder.elev": 80, "shoulder.plane": 90, "elbow.flex": 5, "forearm.pron": 0 };
    const pulled = { ...sit, "clavicle.prot": -18, "shoulder.elev": 35, "shoulder.plane": -70, "elbow.flex": 100, "forearm.pron": 0 };
    return {
      hints: { start: reach, end: pulled },
      goals: [
        ...SIDES.flatMap((side) => plantFootFlat(body, side, m.surfaces![`foot_${side}`], pointOnPad(m.surfaces![`foot_${side}`], HEEL_ALONG, 0), 0, 80)),
        ...sitOnSeat(body, seat.origin[1], SEAT_Z, 0.006, 400),
        within(({ frame }) => rad(torsoLean(body, frame)), rad(-5), rad(5), 300),
        mirrored(body, 40),
        ...SIDES.flatMap((side) => [
          angleWithin(body, `knee_${side}.flex`, 15, 40, 60),
          limbAlongForce(body, `elbow_${side}`, `grip_${side}`, pullOf(side), 30),
          within(({ frame }) => elbowOut(body, frame, side), -0.02, 0.07, 300),
          angleWithin(body, `wrist_${side}.flex`, -15, 15, 60),
          angleWithin(body, `forearm_${side}.pron`, -15, 25, 60),
        ]),
        lockAngle(body, "lumbar.flex", -3, 30),
        lockAngle(body, "thoracic.flex", 0, 30),
        lockAngle(body, "neck.flex", 0, 8),
        keepApart(body, SIDES.flatMap((side): [string, string][] => [[`forearm_${side}`, "abdomen"], [`forearm_${side}`, "chest"]])),
        keepApart(body, SIDES.map((side): [string, string] => [`upperarm_${side}`, "chest"]), 130),
      ],
      effort: true,
      steady: [
        (frame) => rad(torsoLean(body, frame)),
        (frame) => 2 * frame.pos[body.index.pelvis].z,
        (frame) => 2 * frame.pos[body.index.knee_L].y,
        (frame) => 2 * frame.pos[body.index.knee_R].y,
      ],
      keyGoals: {
        start: [
          ...SIDES.map((side) => angleWithin(body, `elbow_${side}.flex`, 0, 8, 60)),
          ...SIDES.map((side) => angleWithin(body, `clavicle_${side}.prot`, 10, 25, 60)),
        ],
        end: [
          ...SIDES.map((side) => within(({ frame }) => elbowAhead(body, frame, side), -0.1, -0.02, 300)),
          ...SIDES.map((side) => angleWithin(body, `clavicle_${side}.prot`, -25, -10, 60)),
        ],
      },
      stiffness: { default: 0.3, root: 0.3 },
      progress: (frame) => -anchorPoint(body, frame, "grip_L").z,
      ground: "pelvisBottom",
      props,
      propState: (frame) => SIDES.map((side, i) => carryProp(body, frame, props[i], [grasps[i]], { toward: pulleys[side] })),
      grasps,
      tethers: cables.map((c) => c.def),
      tetherState: (frame, extras, propStates) => cables.map((c) => c.state(frame, extras, propStates)),
      loads: SIDES.map((side) => ({ anchor: `grip_${side}`, share: 0.5, grip: "hang" as const, pulley: pulleys[side], rest: REST_CABLE })),
      support: { kind: "seated", passive: ["hip", "knee", "ankle"] },
      required: [
        { label: "Seat", anchor: "pelvisBottom", part: "dual-cable-seated-row.seat_pad" },
        ...SIDES.flatMap((side) =>
          (["heel", "ballIn", "ballOut", "toe"] as const).map((part) => ({
            label: `${side === "L" ? "Left" : "Right"} ${part}`,
            anchor: `${part}_${side}`,
            part: `dual-cable-seated-row.footplate_${side}`,
          })),
        ),
      ],
      tempo: PULL_TEMPO,
      phaseLabels: PULL_PHASES,
      checks,
      cameraHint: { view: "Back", azimuthDeg: -130, elevationDeg: 18, zoom: 1.08 },
    };
  },
});
